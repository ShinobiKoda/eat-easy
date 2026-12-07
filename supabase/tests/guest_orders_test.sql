-- Run in CI / local Supabase: npx supabase test db
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

select plan(8);

create temp table fx_gst on commit drop as
select r.id as restaurant_id, mi.id as item_id, mi.price_kobo
from public.restaurants r
join public.menu_items mi on mi.restaurant_id = r.id
where r.is_active and mi.is_available
order by mi.name
limit 1;
grant select on fx_gst to anon, service_role;

insert into public.coupons (code, kind, description, percent_off, expires_at)
values ('GUESTPROMO', 'promo', '10% promo for guests', 10, now() + interval '1 day')
on conflict (code) do nothing;

-- ── 1. Anon cannot execute service-only guest RPCs or read orders ────────────
set local role anon;

select throws_ok(
  $$ select public.place_guest_order(
       (select restaurant_id from fx_gst),
       jsonb_build_array(jsonb_build_object('menu_item_id', (select item_id from fx_gst), 'quantity', 1)),
       'visitor@example.com'
     ) $$,
  '42501',
  null,
  'anon cannot call place_guest_order directly'
);

-- ── 2. Service role places guest order, rejects invalid email ────────────────
reset role;
set local role service_role;

select throws_ok(
  $$ select public.place_guest_order(
       (select restaurant_id from fx_gst),
       jsonb_build_array(jsonb_build_object('menu_item_id', (select item_id from fx_gst), 'quantity', 1)),
       'not-an-email'
     ) $$,
  'P0001',
  'Enter a valid email address for your receipt and tracking link',
  'place_guest_order rejects invalid email'
);

create temp table gst_order on commit drop as
select * from public.place_guest_order(
  (select restaurant_id from fx_gst),
  jsonb_build_array(jsonb_build_object('menu_item_id', (select item_id from fx_gst), 'quantity', 1)),
  'Visitor@Example.com',
  'Ada Guest',
  '12 Admiralty Way, Lekki',
  'GUESTPROMO'
);
grant select on gst_order to anon;

select is(
  (select user_id is null and guest_email = 'visitor@example.com' and length(guest_token) >= 24 from gst_order),
  true,
  'place_guest_order stores normalized email, private guest_token, and null user_id'
);

select is(
  (select status::text from public.mark_order_paid(
     (select reference from gst_order),
     (select total_kobo from gst_order),
     (select currency from gst_order)
   )),
  'paid',
  'mark_order_paid confirms guest order cleanly with null user_id'
);

select is(
  public.award_order_points((select id from gst_order)),
  0,
  'award_order_points returns 0 for guest orders without error'
);

-- ── 3. Anon cannot read guest orders directly ────────────────────────────────
reset role;
set local role anon;

select is(
  (select count(*)::int from public.orders where id = (select id from gst_order)),
  0,
  'anon cannot query guest orders directly under RLS'
);

-- ── 4. Cancel guest order enforces matching token ────────────────────────────
reset role;
set local role service_role;

create temp table gst_pending on commit drop as
select * from public.place_guest_order(
  (select restaurant_id from fx_gst),
  jsonb_build_array(jsonb_build_object('menu_item_id', (select item_id from fx_gst), 'quantity', 1)),
  'cancel@example.com'
);

select throws_ok(
  $$ select public.cancel_guest_order((select id from gst_pending), 'wrong-token') $$,
  'P0001',
  'This order can no longer be cancelled',
  'cancel_guest_order rejects mismatched guest token'
);

select is(
  (select status::text from public.cancel_guest_order((select id from gst_pending), (select guest_token from gst_pending))),
  'cancelled',
  'cancel_guest_order succeeds with matching guest token'
);

select * from finish();
rollback;

