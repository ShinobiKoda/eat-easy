-- Run with: npx supabase test db --remote
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

select plan(14);

-- ── Fixtures ────────────────────────────────────────────────────────────────
insert into auth.users (id, email, raw_user_meta_data, aud, role)
values
  ('55555555-5555-5555-5555-555555555555', 'alice-rew@test.dev', '{"full_name":"Alice Rew"}', 'authenticated', 'authenticated'),
  ('66666666-6666-6666-6666-666666666666', 'bob-rew@test.dev',   '{"full_name":"Bob Rew"}',   'authenticated', 'authenticated');

create temp table fx_rew on commit drop as
select r.id as restaurant_id, r.tax_rate_bps
from public.restaurants r
where r.is_active
order by r.name
limit 1;

-- Create a deterministic ₦1,500 (150,000 kobo) item inside this rolled-back transaction:
-- 1 × = 150,000 kobo (< 250,000 tier_250 min subtotal), 2 × = 300,000 kobo (>= 250,000),
-- and 20 × = 3,000,000 kobo (earns 300 points >= 250 needed for tier_250).
create temp table fx_item on commit drop as
with ins as (
  insert into public.menu_items (restaurant_id, slug, name, price_kobo, is_available)
  select restaurant_id, 'pgtap-rewards-test-dish', 'Test Rewards Dish', 150000, true
  from fx_rew
  returning id, restaurant_id, price_kobo
)
select * from ins;

grant select on fx_rew, fx_item to authenticated;

-- ── 1. Signup trigger creates reward account with 0 points ──────────────────
select is(
  (select points_balance from public.reward_accounts where user_id = '55555555-5555-5555-5555-555555555555'),
  0,
  'new user gets a reward_accounts row with 0 points'
);

-- ── 2-4. Customers cannot directly write reward tables ──────────────────────
set local role authenticated;
set local request.jwt.claims = '{"sub":"55555555-5555-5555-5555-555555555555","role":"authenticated"}';

select throws_ok(
  $$ insert into public.reward_accounts (user_id, points_balance)
     values ('55555555-5555-5555-5555-555555555555', 99999) $$,
  '42501',
  null,
  'customers cannot insert reward_accounts directly'
);

select throws_ok(
  $$ update public.reward_accounts set points_balance = 99999
     where user_id = '55555555-5555-5555-5555-555555555555' $$,
  '42501',
  null,
  'customers cannot update reward_accounts directly'
);

select throws_ok(
  $$ insert into public.reward_transactions (user_id, kind, points, description)
     values ('55555555-5555-5555-5555-555555555555', 'order_earned', 500, 'hack') $$,
  '42501',
  null,
  'customers cannot insert reward_transactions directly'
);

-- Place a 20 × ₦1,500 = ₦30,000 order (3,000,000 kobo subtotal -> 300 points).
create temp table placed_rew on commit drop as
select * from public.place_order(
  (select restaurant_id from fx_item),
  jsonb_build_array(jsonb_build_object('menu_item_id', (select id from fx_item), 'quantity', 20))
);
grant select on placed_rew to service_role;

-- Cannot redeem before paying (balance = 0).
select throws_ok(
  $$ select public.redeem_points_for_coupon('tier_250') $$,
  'P0001',
  null,
  'redeem_points_for_coupon rejects when points balance is too low'
);

-- ── 5-7. mark_order_paid awards points once (idempotent) ────────────────────
reset role;
set local role service_role;

select public.mark_order_paid((select reference from placed_rew), (select total_kobo from placed_rew), 'NGN');

select is(
  (select points_balance from public.reward_accounts where user_id = '55555555-5555-5555-5555-555555555555'),
  300,
  'mark_order_paid awards 1 point per 10,000 kobo spent'
);

select is(
  (select count(*)::int from public.reward_transactions
   where user_id = '55555555-5555-5555-5555-555555555555'
     and order_id = (select id from placed_rew)
     and kind = 'order_earned'
     and points = 300),
  1,
  'mark_order_paid logs an order_earned reward_transaction'
);

select is(
  public.award_order_points((select id from placed_rew)),
  0,
  'award_order_points is idempotent for the same order'
);

-- ── 8-13. Redeeming points creates a valid personal coupon ──────────────────
reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"55555555-5555-5555-5555-555555555555","role":"authenticated"}';

create temp table redeemed_cp on commit drop as
select * from public.redeem_points_for_coupon('tier_250');

select is(
  (select kind::text from redeemed_cp),
  'points',
  'redeem_points_for_coupon creates a personal coupon of kind points'
);

select is(
  (select points_balance from public.reward_accounts where user_id = '55555555-5555-5555-5555-555555555555'),
  50,
  'redeem_points_for_coupon deducts tier cost from points_balance'
);

select is(
  (select count(*)::int from public.reward_transactions
   where user_id = '55555555-5555-5555-5555-555555555555'
     and coupon_id = (select id from redeemed_cp)
     and kind = 'coupon_redeemed'
     and points = -250),
  1,
  'redeem_points_for_coupon records a negative coupon_redeemed transaction'
);

select is(
  (select ((public.quote_order(
     (select restaurant_id from fx_item),
     jsonb_build_array(jsonb_build_object('menu_item_id', (select id from fx_item), 'quantity', 2)),
     (select code from redeemed_cp)
   )) ->> 'discount_kobo')::int),
  50000,
  'redeemed points coupon applies discount when order meets min_subtotal_kobo'
);

select throws_ok(
  $$ select public.quote_order(
       (select restaurant_id from fx_item),
       jsonb_build_array(jsonb_build_object('menu_item_id', (select id from fx_item), 'quantity', 1)),
       (select code from redeemed_cp)
     ) $$,
  'P0001',
  'Order does not meet the minimum for this code',
  'redeemed points coupon rejects orders below min_subtotal_kobo'
);

-- ── 14. Welcome popup dismissal is scoped to the caller ─────────────────────
select public.dismiss_welcome_popup();

select is(
  (select (welcome_seen_at is not null)::text || ':' ||
          coalesce((select (welcome_seen_at is not null)::text from public.reward_accounts where user_id = '66666666-6666-6666-6666-666666666666'), 'false')
   from public.reward_accounts
   where user_id = '55555555-5555-5555-5555-555555555555'),
  'true:false',
  'dismiss_welcome_popup marks only the caller account as seen'
);

select * from finish();
rollback;

