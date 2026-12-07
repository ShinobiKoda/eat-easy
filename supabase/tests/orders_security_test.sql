-- Run with: npx supabase test db
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

select plan(17);

-- ── Fixtures ────────────────────────────────────────────────────────────────
insert into auth.users (id, email, raw_user_meta_data, aud, role)
values
  ('11111111-1111-1111-1111-111111111111', 'alice@test.dev', '{"full_name":"Alice"}', 'authenticated', 'authenticated'),
  ('22222222-2222-2222-2222-222222222222', 'bob@test.dev',   '{"full_name":"Bob"}',   'authenticated', 'authenticated');

select is(
  (select count(*)::int from public.profiles where id in ('11111111-1111-1111-1111-111111111111', '22222222-2222-2222-2222-222222222222')),
  2, 'signup trigger creates profiles');

select is(
  (select count(*)::int from public.coupons where user_id = '11111111-1111-1111-1111-111111111111' and kind = 'welcome'),
  1, 'signup grants exactly one welcome coupon');

-- Pick a menu item with an option from the seed.
create temp table fx as
select r.id as restaurant_id, mi.id as item_id, mi.price_kobo, o.id as option_id, o.price_kobo as option_price, r.tax_rate_bps
from public.restaurants r
join public.menu_items mi on mi.restaurant_id = r.id
join public.menu_item_options o on o.menu_item_id = mi.id
where r.is_active and mi.is_available and o.is_available
order by mi.name, o.sort_order
limit 1;
grant select on fx to authenticated;

-- Seed a temporary promo coupon inside this rolled-back transaction.
insert into public.coupons (code, kind, description, percent_off, max_discount_kobo, expires_at)
values ('EATEASY10', 'promo', '10% off test', 10, 500000, now() + interval '1 day')
on conflict (code) do nothing;

create temp table alice_coupon on commit drop as
select code from public.coupons where user_id = '11111111-1111-1111-1111-111111111111' and kind = 'welcome' limit 1;
grant select on alice_coupon to authenticated;

-- ── Act as Alice ────────────────────────────────────────────────────────────
set local role authenticated;
set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}';

select throws_ok(
  $$ insert into public.orders (reference, user_id, restaurant_id, currency, subtotal_kobo, total_kobo)
     select 'HACK', '11111111-1111-1111-1111-111111111111', restaurant_id, 'NGN', 1, 1 from fx $$,
  '42501', null, 'customers cannot insert orders directly');

select throws_ok(
  $$ insert into public.coupons (user_id, code, kind, description, percent_off, expires_at)
     values ('11111111-1111-1111-1111-111111111111', 'FREEFOOD', 'promo', 'x', 100, now() + interval '1 day') $$,
  '42501', null, 'customers cannot create coupons');

select throws_ok(
  $$ update public.profiles set role = 'admin' where id = '11111111-1111-1111-1111-111111111111' $$,
  '42501', null, 'customers cannot change their role');

select lives_ok(
  $$ update public.profiles set full_name = 'Alice A.' where id = '11111111-1111-1111-1111-111111111111' $$,
  'customers can edit their own name');

-- Place an order: 2 × item with one add-on. Client sends no prices.
create temp table placed on commit drop as
select * from public.place_order(
  (select restaurant_id from fx),
  jsonb_build_array(jsonb_build_object(
    'menu_item_id', (select item_id from fx),
    'quantity', 2,
    'option_ids', jsonb_build_array((select option_id from fx))
  ))
);
grant select on placed to service_role;

select is(
  (select subtotal_kobo from placed),
  (select (price_kobo + option_price) * 2 from fx),
  'subtotal is computed from DB prices × quantity');

select is(
  (select tax_kobo from placed),
  (select (((price_kobo + option_price)::bigint * 2 * tax_rate_bps) / 10000)::int from fx),
  'tax is computed from restaurant tax rate');

select is((select status::text from placed), 'pending_payment', 'new orders wait for payment');

select throws_ok(
  $$ select public.place_order((select restaurant_id from fx),
       jsonb_build_array(jsonb_build_object('menu_item_id', (select item_id from fx), 'quantity', 0))) $$,
  'P0001', null, 'zero quantity is rejected');

select throws_ok(
  $$ select public.place_order((select restaurant_id from fx),
       jsonb_build_array(jsonb_build_object('menu_item_id', gen_random_uuid(), 'quantity', 1))) $$,
  'P0001', 'An item in your cart is not on this menu', 'unknown items are rejected');

select throws_ok(
  $$ select public.mark_order_paid((select reference from placed), 1, 'NGN') $$,
  '42501', null, 'customers cannot mark orders paid');

select is(
  (select ((public.quote_order((select restaurant_id from fx),
     jsonb_build_array(jsonb_build_object('menu_item_id', (select item_id from fx), 'quantity', 1)),
     'eateasy10')) ->> 'discount_kobo')::int),
  (select least((price_kobo * 10) / 100, 500000) from fx),
  'public promo code discount is applied server-side');

-- ── Bob cannot see Alice's order ────────────────────────────────────────────
set local request.jwt.claims = '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}';

select is((select count(*)::int from public.orders), 0, 'users cannot read other users orders');

select throws_ok(
  $$ select public.quote_order((select restaurant_id from fx),
       jsonb_build_array(jsonb_build_object('menu_item_id', (select item_id from fx), 'quantity', 1)),
       (select code from alice_coupon)) $$,
  'P0001', null, 'users cannot use someone else''s coupon');

-- ── Payment confirmation (server / service role) ───────────────────────────
reset role;
set local role service_role;

select is(
  (select status::text from public.mark_order_paid(
     (select reference from placed), (select total_kobo from placed), 'NGN', 'card', '4081', 'visa')),
  'paid', 'service role can mark an order paid when the amount matches');

select is(
  (select status::text from public.mark_order_paid(
     (select reference from placed), (select total_kobo from placed), 'NGN')),
  'paid', 'mark_order_paid is idempotent');

select * from finish();
rollback;
