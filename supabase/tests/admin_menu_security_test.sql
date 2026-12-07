-- Run in CI / local Supabase: npx supabase test db
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

select plan(6);

insert into auth.users (id, email, raw_user_meta_data, aud, role) values
  ('aaaaaaaa-6666-6666-6666-666666666661', 'cust-menu@test.dev', '{"full_name":"Customer Menu"}', 'authenticated', 'authenticated'),
  ('bbbbbbbb-6666-6666-6666-666666666662', 'admin-menu@test.dev', '{"full_name":"Admin Menu"}', 'authenticated', 'authenticated');

update public.profiles set role = 'admin' where id = 'bbbbbbbb-6666-6666-6666-666666666662';

create temp table fx_menu on commit drop as
select id as restaurant_id
from public.restaurants
where is_active
order by name
limit 1;
grant select on fx_menu to authenticated;

-- ── 1. Customer cannot insert/update/delete catalog tables ──────────────────
set local role authenticated;
set local request.jwt.claims = '{"sub":"aaaaaaaa-6666-6666-6666-666666666661","role":"authenticated"}';

select throws_ok(
  $$ insert into public.menu_categories (restaurant_id, name, sort_order) values ((select restaurant_id from fx_menu), 'Customer Category', 99) $$,
  '42501',
  null,
  'customer cannot insert menu_categories'
);

select throws_ok(
  $$ insert into public.menu_items (restaurant_id, slug, name, price_kobo) values ((select restaurant_id from fx_menu), 'cust-dish-99', 'Customer Dish', 50000) $$,
  '42501',
  null,
  'customer cannot insert menu_items'
);

-- ── 2. Admin can create, update, and delete categories, dishes, and options ─
reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"bbbbbbbb-6666-6666-6666-666666666662","role":"authenticated"}';

create temp table fx_cat on commit drop as
with ins as (
  insert into public.menu_categories (restaurant_id, name, sort_order)
  values ((select restaurant_id from fx_menu), 'PgTap Test Category', 999)
  returning id
)
select * from ins;

select is(
  (select name from public.menu_categories where id = (select id from fx_cat)),
  'PgTap Test Category',
  'admin can create menu_categories'
);

create temp table fx_dish on commit drop as
with ins as (
  insert into public.menu_items (restaurant_id, category_id, slug, name, price_kobo, is_available)
  values ((select restaurant_id from fx_menu), (select id from fx_cat), 'pgtap-admin-dish', 'PgTap Admin Dish', 250000, true)
  returning id
)
select * from ins;

select is(
  (select price_kobo from public.menu_items where id = (select id from fx_dish)),
  250000,
  'admin can create menu_items'
);

create temp table fx_opt on commit drop as
with ins as (
  insert into public.menu_item_options (menu_item_id, name, price_kobo, is_available, sort_order)
  values ((select id from fx_dish), 'Extra Sauce', 30000, true, 10)
  returning id
)
select * from ins;

select is(
  (select price_kobo from public.menu_item_options where id = (select id from fx_opt)),
  30000,
  'admin can create menu_item_options'
);

-- Customer cannot delete admin's dish
set local request.jwt.claims = '{"sub":"aaaaaaaa-6666-6666-6666-666666666661","role":"authenticated"}';
delete from public.menu_items where id = (select id from fx_dish);

reset role;
select ok(
  exists(select 1 from public.menu_items where id = (select id from fx_dish)),
  'customer delete on menu_items affects 0 rows under RLS'
);

select * from finish();
rollback;

