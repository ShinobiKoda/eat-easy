-- Run in CI / local Supabase: npx supabase test db
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

select plan(4);

insert into auth.users (id, email, raw_user_meta_data, aud, role)
values ('99999999-9999-9999-9999-999999999999', 'alice-sched@test.dev', '{"full_name":"Alice Sched"}', 'authenticated', 'authenticated');

create temp table fx_sched on commit drop as
select r.id as restaurant_id, mi.id as item_id
from public.restaurants r
join public.menu_items mi on mi.restaurant_id = r.id
where r.is_active and mi.is_available
order by mi.name
limit 1;
grant select on fx_sched to authenticated;

set local role authenticated;
set local request.jwt.claims = '{"sub":"99999999-9999-9999-9999-999999999999","role":"authenticated"}';

create temp table asap_order on commit drop as
select * from public.place_order(
  (select restaurant_id from fx_sched),
  jsonb_build_array(jsonb_build_object('menu_item_id', (select item_id from fx_sched), 'quantity', 1)),
  null, 0, null, null, null
);

select is(
  (select scheduled_for from asap_order),
  null::timestamptz,
  'asap order saves null scheduled_for'
);

create temp table sched_order on commit drop as
select * from public.place_order(
  (select restaurant_id from fx_sched),
  jsonb_build_array(jsonb_build_object('menu_item_id', (select item_id from fx_sched), 'quantity', 1)),
  null, 0, null, null, now() + interval '2 hours'
);

select ok(
  (select scheduled_for is not null from sched_order),
  'valid future timestamp saves onto scheduled_for'
);

select throws_ok(
  $$ select public.place_order(
       (select restaurant_id from fx_sched),
       jsonb_build_array(jsonb_build_object('menu_item_id', (select item_id from fx_sched), 'quantity', 1)),
       null, 0, null, null, now() + interval '5 minutes'
     ) $$,
  'P0001',
  'Scheduled orders must be at least 20 minutes ahead',
  'rejects schedule closer than 20 minutes'
);

select throws_ok(
  $$ select public.place_order(
       (select restaurant_id from fx_sched),
       jsonb_build_array(jsonb_build_object('menu_item_id', (select item_id from fx_sched), 'quantity', 1)),
       null, 0, null, null, now() + interval '9 days'
     ) $$,
  'P0001',
  'You can schedule orders up to 7 days in advance',
  'rejects schedule more than 7 days ahead'
);

select * from finish();
rollback;

