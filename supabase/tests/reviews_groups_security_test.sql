-- Run in CI / local Supabase: npx supabase test db
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

select plan(8);

insert into auth.users (id, email, raw_user_meta_data, aud, role)
values
  ('aaaaaaaa-1111-1111-1111-111111111111', 'alice-rev@test.dev', '{"full_name":"Alice Rev"}', 'authenticated', 'authenticated'),
  ('bbbbbbbb-2222-2222-2222-222222222222', 'bob-rev@test.dev',   '{"full_name":"Bob Rev"}',   'authenticated', 'authenticated'),
  ('cccccccc-3333-3333-3333-333333333333', 'carol-grp@test.dev', '{"full_name":"Carol Grp"}', 'authenticated', 'authenticated');

create temp table fx_rg on commit drop as
select r.id as restaurant_id, mi.id as item_id, mi.review_count as initial_count
from public.restaurants r
join public.menu_items mi on mi.restaurant_id = r.id
where r.is_active and mi.is_available
order by mi.name
limit 1;
grant select on fx_rg to authenticated;

-- ── 1. Reviews require completed order ─────────────────────────────────────
set local role authenticated;
set local request.jwt.claims = '{"sub":"aaaaaaaa-1111-1111-1111-111111111111","role":"authenticated"}';

select throws_ok(
  $$ select public.upsert_dish_review((select item_id from fx_rg), 5, 'Tasty!') $$,
  'P0001',
  'You can only review dishes from your completed orders',
  'blocks dish review when user has no completed order for that dish'
);

create temp table alice_order on commit drop as
select * from public.place_order(
  (select restaurant_id from fx_rg),
  jsonb_build_array(jsonb_build_object('menu_item_id', (select item_id from fx_rg), 'quantity', 1)),
  null, 0, null, null, null
);

reset role;
update public.orders set status = 'completed' where id = (select id from alice_order);

set local role authenticated;
set local request.jwt.claims = '{"sub":"aaaaaaaa-1111-1111-1111-111111111111","role":"authenticated"}';

create temp table alice_review on commit drop as
select * from public.upsert_dish_review((select item_id from fx_rg), 5, 'Super smoky!');

select is(
  (select reviewer_name from alice_review),
  'Alice',
  'upsert_dish_review succeeds for completed order and snapshots first name'
);

select is(
  (select review_count from public.menu_items where id = (select item_id from fx_rg)),
  (select initial_count + 1 from fx_rg),
  'menu_items.review_count increments when verified review is added'
);

set local request.jwt.claims = '{"sub":"bbbbbbbb-2222-2222-2222-222222222222","role":"authenticated"}';
delete from public.dish_reviews where id = (select id from alice_review);

select is(
  (select count(*)::int from public.dish_reviews where id = (select id from alice_review)),
  1,
  'another user cannot delete alice review'
);

-- ── 2. Group ordering membership & locking ─────────────────────────────────
set local request.jwt.claims = '{"sub":"aaaaaaaa-1111-1111-1111-111111111111","role":"authenticated"}';

create temp table grp on commit drop as
select * from public.create_group_session((select restaurant_id from fx_rg), 'Friday Office Lunch');

set local request.jwt.claims = '{"sub":"cccccccc-3333-3333-3333-333333333333","role":"authenticated"}';

select is(
  (select count(*)::int from public.group_sessions where id = (select id from grp)),
  0,
  'non-members cannot read group sessions'
);

set local request.jwt.claims = '{"sub":"bbbbbbbb-2222-2222-2222-222222222222","role":"authenticated"}';
select public.join_group_session((select code from grp));

insert into public.group_session_items (session_id, user_id, member_name, menu_item_id, quantity)
values ((select id from grp), 'bbbbbbbb-2222-2222-2222-222222222222', 'Bob Rev', (select item_id from fx_rg), 2);

select is(
  (select count(*)::int from public.group_session_items where session_id = (select id from grp)),
  1,
  'joined member can add items to open group session'
);

set local request.jwt.claims = '{"sub":"aaaaaaaa-1111-1111-1111-111111111111","role":"authenticated"}';
update public.group_sessions set status = 'locked' where id = (select id from grp);

set local request.jwt.claims = '{"sub":"bbbbbbbb-2222-2222-2222-222222222222","role":"authenticated"}';

select throws_ok(
  $$ insert into public.group_session_items (session_id, user_id, member_name, menu_item_id, quantity)
     values ((select id from grp), 'bbbbbbbb-2222-2222-2222-222222222222', 'Bob Rev', (select item_id from fx_rg), 1) $$,
  '42501',
  null,
  'locked group session blocks member item inserts via rls'
);

select is(
  (select count(*)::int from public.group_session_items where session_id = (select id from grp)),
  1,
  'locked session still preserves previously added items'
);

select * from finish();
rollback;

