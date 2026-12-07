-- Run in CI / local Supabase: npx supabase test db
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

select plan(6);

insert into auth.users (id, email, raw_user_meta_data, aud, role)
values ('dddddddd-4444-4444-4444-444444444444', 'alice-stk@test.dev', '{"full_name":"Alice Streak"}', 'authenticated', 'authenticated');

create temp table fx_stk on commit drop as
select r.id as restaurant_id
from public.restaurants r
where r.is_active
order by r.name
limit 1;

create temp table fx_stk_item on commit drop as
with ins as (
  insert into public.menu_items (restaurant_id, slug, name, price_kobo, is_available)
  select restaurant_id, 'pgtap-streak-dish', 'Streak Test Dish', 100000, true
  from fx_stk
  returning id, restaurant_id
)
select * from ins;

grant select on fx_stk, fx_stk_item to authenticated;

-- ── 1. Set Lucky Day & enforce 30-day cooldown ──────────────────────────────
set local role authenticated;
set local request.jwt.claims = '{"sub":"dddddddd-4444-4444-4444-444444444444","role":"authenticated"}';

create temp table cur_wat_day on commit drop as
select extract(dow from now() at time zone 'Africa/Lagos')::smallint as dow;
grant select on cur_wat_day to authenticated;

select public.set_lucky_day((select dow from cur_wat_day));

select is(
  (select lucky_day_of_week from public.reward_accounts where user_id = 'dddddddd-4444-4444-4444-444444444444'),
  (select dow from cur_wat_day),
  'set_lucky_day saves user chosen weekday'
);

select throws_ok(
  $$ select public.set_lucky_day((((select dow from cur_wat_day) + 1) % 7)::smallint) $$,
  'P0001',
  'You can change your Lucky Day once every 30 days',
  'set_lucky_day enforces 30-day change cooldown'
);

-- ── 2. Lucky Day doubles points & 3-week streak grants +25 bonus ────────────
reset role;
update public.reward_accounts
set current_streak_weeks = 2,
    longest_streak_weeks = 2,
    last_streak_week = (date_trunc('week', now() at time zone 'UTC')::date - 7)
where user_id = 'dddddddd-4444-4444-4444-444444444444';

set local role authenticated;
create temp table stk_order on commit drop as
select * from public.place_order(
  (select restaurant_id from fx_stk_item),
  jsonb_build_array(jsonb_build_object('menu_item_id', (select id from fx_stk_item), 'quantity', 1))
);
grant select on stk_order to service_role;

reset role;
set local role service_role;
select public.mark_order_paid((select reference from stk_order), (select total_kobo from stk_order), 'NGN');

-- 100,000 kobo subtotal -> base 10 pts, Lucky Day 2x = 20 pts, +25 streak bonus = 45 pts
select is(
  (select points_balance from public.reward_accounts where user_id = 'dddddddd-4444-4444-4444-444444444444'),
  45,
  'lucky day doubles order points and week 3 adds 25 streak bonus points'
);

select is(
  (select current_streak_weeks from public.reward_accounts where user_id = 'dddddddd-4444-4444-4444-444444444444'),
  3,
  'consecutive week increments current_streak_weeks to 3'
);

select is(
  (select count(*)::int from public.reward_transactions where user_id = 'dddddddd-4444-4444-4444-444444444444' and kind = 'adjustment' and points = 25),
  1,
  'streak bonus records a +25 adjustment transaction'
);

-- Calling award_order_points again does not double-award.
select is(
  public.award_order_points((select id from stk_order)),
  0,
  're-running award_order_points is strictly idempotent'
);

select * from finish();
rollback;

