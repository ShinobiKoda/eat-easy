-- Run with: npx supabase test db --remote
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

select plan(11);

-- ── Fixtures ────────────────────────────────────────────────────────────────
insert into auth.users (id, email, raw_user_meta_data, aud, role)
values
  ('33333333-3333-3333-3333-333333333333', 'alice-addr@test.dev', '{"full_name":"Alice Addr"}', 'authenticated', 'authenticated'),
  ('44444444-4444-4444-4444-444444444444', 'bob-addr@test.dev',   '{"full_name":"Bob Addr"}',   'authenticated', 'authenticated');

create temp table fx_addr on commit drop as
select r.id as restaurant_id, mi.id as item_id
from public.restaurants r
join public.menu_items mi on mi.restaurant_id = r.id
where r.is_active and mi.is_available
order by mi.name
limit 1;
grant select on fx_addr to authenticated;

-- ── Act as Alice ────────────────────────────────────────────────────────────
set local role authenticated;
set local request.jwt.claims = '{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated"}';

create temp table a1 on commit drop as
select * from public.save_address(null, 'Home', '14 Adeola Odeku St, Victoria Island', false);

select is(
  (select is_default from a1),
  true,
  'first saved address automatically becomes default even when p_is_default is false'
);

create temp table a2 on commit drop as
select * from public.save_address(null, 'Work', '42 Bourdillon Rd, Ikoyi', true);

select is(
  (select count(*)::int from public.addresses where user_id = '33333333-3333-3333-3333-333333333333' and is_default),
  1,
  'saving a second address as default switches default atomically'
);

select is(
  (select id from public.set_default_address((select id from a1))),
  (select id from a1),
  'set_default_address switches default back to first address'
);

select public.delete_address((select id from a1));

select is(
  (select is_default from public.addresses where id = (select id from a2)),
  true,
  'deleting the default address promotes the remaining address to default'
);

-- ── Bob cannot access or use Alice's address ────────────────────────────────
set local request.jwt.claims = '{"sub":"44444444-4444-4444-4444-444444444444","role":"authenticated"}';

select is(
  (select count(*)::int from public.addresses),
  0,
  'users cannot read other users addresses'
);

select throws_ok(
  $$ select public.set_default_address((select id from a2)) $$,
  'P0001',
  'Address not found',
  'users cannot set another user address as default'
);

select throws_ok(
  $$ select public.delete_address((select id from a2)) $$,
  'P0001',
  'Address not found',
  'users cannot delete another user address'
);

select throws_ok(
  $$ select public.place_order(
       (select restaurant_id from fx_addr),
       jsonb_build_array(jsonb_build_object('menu_item_id', (select item_id from fx_addr), 'quantity', 1)),
       null, 0, (select id from a2), null
     ) $$,
  'P0001',
  'Delivery address not found',
  'users cannot place an order with another user address'
);

-- ── Order snapshots delivery address & survives address deletion ────────────
set local request.jwt.claims = '{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated"}';

create temp table placed_addr on commit drop as
select * from public.place_order(
  (select restaurant_id from fx_addr),
  jsonb_build_array(jsonb_build_object('menu_item_id', (select item_id from fx_addr), 'quantity', 1)),
  null, 0, (select id from a2), null
);

select is(
  (select delivery_address from placed_addr),
  '42 Bourdillon Rd, Ikoyi',
  'place_order snapshots delivery_address onto orders'
);

select public.delete_address((select id from a2));

select is(
  (select delivery_address from public.orders where id = (select id from placed_addr)),
  '42 Bourdillon Rd, Ikoyi',
  'orders.delivery_address remains intact after saved address is deleted'
);

-- ── 10-address cap ──────────────────────────────────────────────────────────
select count(*)::int from (
  select public.save_address(null, 'Addr ' || g, g || ' Sample Street, Lagos', false)
  from generate_series(1, 10) as g
) s;

select throws_ok(
  $$ select public.save_address(null, 'Addr 11', '11 Sample Street, Lagos', false) $$,
  'P0001',
  'You can save up to 10 addresses',
  'cannot save more than 10 addresses'
);

select * from finish();
rollback;

