-- Run in CI / local Supabase: npx supabase test db
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

select plan(8);

-- ── Fixtures ────────────────────────────────────────────────────────────────
insert into auth.users (id, email, raw_user_meta_data, aud, role)
values
  ('55555555-5555-5555-5555-555555555555', 'alice-fav@test.dev', '{"full_name":"Alice Fav"}', 'authenticated', 'authenticated'),
  ('66666666-6666-6666-6666-666666666666', 'bob-fav@test.dev',   '{"full_name":"Bob Fav"}',   'authenticated', 'authenticated');

create temp table fx_fav on commit drop as
select r.id as restaurant_id, mi.id as item_id
from public.restaurants r
join public.menu_items mi on mi.restaurant_id = r.id
where r.is_active and mi.is_available
order by mi.name
limit 1;
grant select on fx_fav to authenticated;

-- ── Alice saves favorites ───────────────────────────────────────────────────
set local role authenticated;
set local request.jwt.claims = '{"sub":"55555555-5555-5555-5555-555555555555","role":"authenticated"}';

insert into public.favorites (user_id, restaurant_id)
values ('55555555-5555-5555-5555-555555555555', (select restaurant_id from fx_fav));

insert into public.favorites (user_id, menu_item_id)
values ('55555555-5555-5555-5555-555555555555', (select item_id from fx_fav));

select is(
  (select count(*)::int from public.favorites),
  2,
  'alice can favorite a restaurant and a dish'
);

select throws_ok(
  $$ insert into public.favorites (user_id, restaurant_id)
     values ('55555555-5555-5555-5555-555555555555', (select restaurant_id from fx_fav)) $$,
  '23505',
  null,
  'duplicate restaurant favorite violates partial unique index'
);

select throws_ok(
  $$ insert into public.favorites (user_id, restaurant_id, menu_item_id)
     values ('55555555-5555-5555-5555-555555555555', null, null) $$,
  '23514',
  null,
  'check constraint rejects favorite with neither restaurant nor menu item'
);

select throws_ok(
  $$ insert into public.favorites (user_id, restaurant_id, menu_item_id)
     values ('55555555-5555-5555-5555-555555555555', (select restaurant_id from fx_fav), (select item_id from fx_fav)) $$,
  '23514',
  null,
  'check constraint rejects favorite with both restaurant and menu item'
);

-- ── Bob cannot read, spoof, or delete Alice's favorites ─────────────────────
set local request.jwt.claims = '{"sub":"66666666-6666-6666-6666-666666666666","role":"authenticated"}';

select is(
  (select count(*)::int from public.favorites),
  0,
  'users cannot read other users favorites'
);

select throws_ok(
  $$ insert into public.favorites (user_id, menu_item_id)
     values ('55555555-5555-5555-5555-555555555555', (select item_id from fx_fav)) $$,
  '42501',
  null,
  'rls blocks inserting a favorite for another user'
);

delete from public.favorites;

set local request.jwt.claims = '{"sub":"55555555-5555-5555-5555-555555555555","role":"authenticated"}';

select is(
  (select count(*)::int from public.favorites),
  2,
  'another user delete cannot remove alice favorites'
);

delete from public.favorites where restaurant_id is not null;

select is(
  (select count(*)::int from public.favorites),
  1,
  'alice can remove her own favorite'
);

select * from finish();
rollback;

