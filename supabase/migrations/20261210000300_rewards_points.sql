-- Rewards ledger: points balance, transaction history, redemption tiers, and welcome-offer dismissal.

-- ── Reward accounts ─────────────────────────────────────────────────────────
create table public.reward_accounts (
  user_id          uuid primary key references public.profiles (id) on delete cascade,
  points_balance   int not null default 0 check (points_balance >= 0),
  lifetime_points  int not null default 0 check (lifetime_points >= 0),
  welcome_seen_at  timestamptz,
  updated_at       timestamptz not null default now()
);

create trigger reward_accounts_set_updated_at
  before update on public.reward_accounts
  for each row execute function public.set_updated_at();

create or replace function public.create_reward_account()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.reward_accounts (user_id)
  values (new.id)
  on conflict do nothing;
  return new;
end;
$$;

create trigger profiles_create_reward_account
  after insert on public.profiles
  for each row execute function public.create_reward_account();

-- Backfill any profiles created before this migration.
insert into public.reward_accounts (user_id)
select id from public.profiles
on conflict do nothing;

alter table public.reward_accounts enable row level security;

create policy "Users read own reward account"
  on public.reward_accounts for select to authenticated
  using (user_id = (select auth.uid()) or public.is_admin());

revoke insert, update, delete on public.reward_accounts from anon, authenticated;

-- ── Reward transactions (append-only ledger) ────────────────────────────────
create table public.reward_transactions (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null references public.profiles (id) on delete cascade,
  kind             text not null check (kind in ('order_earned', 'coupon_redeemed', 'adjustment')),
  points           int not null check (points <> 0),
  description      text not null,
  order_id         uuid references public.orders (id) on delete set null,
  coupon_id        uuid references public.coupons (id) on delete set null,
  idempotency_key  text,
  created_at       timestamptz not null default now()
);

create index reward_transactions_user_created_idx on public.reward_transactions (user_id, created_at desc);
create index reward_transactions_order_idx on public.reward_transactions (order_id) where order_id is not null;
create unique index reward_transactions_idempotency_idx
  on public.reward_transactions (user_id, idempotency_key)
  where idempotency_key is not null;

alter table public.reward_transactions enable row level security;

create policy "Users read own reward transactions"
  on public.reward_transactions for select to authenticated
  using (user_id = (select auth.uid()) or public.is_admin());

revoke insert, update, delete on public.reward_transactions from anon, authenticated;

-- ── Reward redemption tiers ─────────────────────────────────────────────────
create table public.reward_tiers (
  id                 text primary key,
  name               text not null,
  description        text not null,
  points_cost        int not null check (points_cost > 0),
  amount_off_kobo    int not null check (amount_off_kobo > 0),
  min_subtotal_kobo  int not null default 0 check (min_subtotal_kobo >= 0),
  valid_days         int not null default 30 check (valid_days > 0),
  is_active          boolean not null default true,
  sort_order         int not null default 0
);

alter table public.reward_tiers enable row level security;

create policy "Authenticated read active reward tiers"
  on public.reward_tiers for select to authenticated
  using (is_active or public.is_admin());

create policy "Admins manage reward tiers"
  on public.reward_tiers for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

insert into public.reward_tiers (id, name, description, points_cost, amount_off_kobo, min_subtotal_kobo, valid_days, is_active, sort_order)
values
  ('tier_250',  '₦500 off',   'Save ₦500 on orders of ₦2,500 or more',    250,  50000,  250000, 30, true, 1),
  ('tier_500',  '₦1,200 off', 'Save ₦1,200 on orders of ₦5,000 or more',  500,  120000, 500000, 30, true, 2),
  ('tier_1000', '₦2,800 off', 'Save ₦2,800 on orders of ₦10,000 or more', 1000, 280000, 1000000, 30, true, 3)
on conflict (id) do nothing;

-- ── Award points on paid orders (idempotent, server-only) ───────────────────
create or replace function public.award_order_points(p_order_id uuid)
returns int
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_order public.orders;
  v_eligible_kobo int;
  v_points int;
  v_tx_id uuid;
begin
  select * into v_order from public.orders where id = p_order_id;
  if not found or v_order.status not in ('paid', 'preparing', 'ready', 'completed') then
    return 0;
  end if;

  v_eligible_kobo := greatest(v_order.subtotal_kobo - v_order.discount_kobo, 0);
  v_points := greatest((v_eligible_kobo / 10000)::int, case when v_order.total_kobo > 0 then 1 else 0 end);
  if v_points <= 0 then
    return 0;
  end if;

  insert into public.reward_accounts (user_id)
  values (v_order.user_id)
  on conflict do nothing;

  perform 1 from public.reward_accounts where user_id = v_order.user_id for update;

  insert into public.reward_transactions (user_id, kind, points, description, order_id, idempotency_key)
  values (
    v_order.user_id,
    'order_earned',
    v_points,
    'Earned on order #' || right(v_order.reference, 6),
    v_order.id,
    'order:' || v_order.id::text
  )
  on conflict do nothing
  returning id into v_tx_id;

  if v_tx_id is null then
    return 0;
  end if;

  update public.reward_accounts
  set points_balance = points_balance + v_points,
      lifetime_points = lifetime_points + v_points
  where user_id = v_order.user_id;

  return v_points;
end;
$$;

revoke execute on function public.award_order_points(uuid) from public, anon, authenticated;
grant execute on function public.award_order_points(uuid) to service_role;

-- ── Update mark_order_paid to also award points ─────────────────────────────
create or replace function public.mark_order_paid(
  p_reference text,
  p_amount_kobo int,
  p_currency text,
  p_channel text default null,
  p_card_last4 text default null,
  p_card_brand text default null,
  p_raw jsonb default null
)
returns public.orders
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_order public.orders;
begin
  select * into v_order from public.orders where reference = p_reference for update;
  if not found then
    raise exception 'Unknown order reference %', p_reference;
  end if;

  -- Idempotent: Paystack may deliver the same webhook more than once.
  if v_order.status <> 'pending_payment' then
    return v_order;
  end if;

  if p_amount_kobo <> v_order.total_kobo or p_currency <> v_order.currency then
    insert into public.payments (order_id, reference, amount_kobo, currency, status, channel, raw)
    values (v_order.id, p_reference, p_amount_kobo, p_currency, 'failed', p_channel, p_raw)
    on conflict (reference) do nothing;
    raise exception 'Amount mismatch for order % (expected % %, got % %)',
      p_reference, v_order.total_kobo, v_order.currency, p_amount_kobo, p_currency;
  end if;

  insert into public.payments (order_id, reference, amount_kobo, currency, status, channel, card_last4, card_brand, raw)
  values (v_order.id, p_reference, p_amount_kobo, p_currency, 'success', p_channel, p_card_last4, p_card_brand, p_raw)
  on conflict (reference) do update
    set status = 'success', channel = excluded.channel, card_last4 = excluded.card_last4,
        card_brand = excluded.card_brand, raw = excluded.raw;

  update public.orders set status = 'paid', paid_at = now()
  where id = v_order.id
  returning * into v_order;

  if v_order.coupon_id is not null then
    insert into public.coupon_redemptions (coupon_id, user_id, order_id)
    values (v_order.coupon_id, v_order.user_id, v_order.id)
    on conflict do nothing;
    update public.coupons set used_count = used_count + 1 where id = v_order.coupon_id;
  end if;

  perform public.grant_milestone_rewards(v_order.user_id);
  perform public.award_order_points(v_order.id);

  return v_order;
end;
$$;

revoke execute on function public.mark_order_paid(text, int, text, text, text, text, jsonb) from public, anon, authenticated;
grant execute on function public.mark_order_paid(text, int, text, text, text, text, jsonb) to service_role;

-- Backfill points for orders that were already paid before this migration.
select public.award_order_points(id)
from public.orders
where status in ('paid', 'preparing', 'ready', 'completed');

-- ── Redeem points for a personal coupon ─────────────────────────────────────
create or replace function public.redeem_points_for_coupon(p_tier_id text)
returns public.coupons
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_tier public.reward_tiers;
  v_account public.reward_accounts;
  v_coupon public.coupons;
begin
  if v_uid is null then
    raise exception 'You need to be signed in' using errcode = '42501';
  end if;

  select * into v_tier from public.reward_tiers where id = p_tier_id and is_active;
  if not found then
    raise exception 'That reward is no longer available' using errcode = 'P0001';
  end if;

  insert into public.reward_accounts (user_id)
  values (v_uid)
  on conflict do nothing;

  select * into v_account
  from public.reward_accounts
  where user_id = v_uid
  for update;

  if v_account.points_balance < v_tier.points_cost then
    raise exception 'You need % more points for this reward', (v_tier.points_cost - v_account.points_balance)
      using errcode = 'P0001';
  end if;

  update public.reward_accounts
  set points_balance = points_balance - v_tier.points_cost
  where user_id = v_uid;

  insert into public.coupons (
    user_id, code, kind, description, percent_off, amount_off_kobo, min_subtotal_kobo, expires_at, usage_limit
  )
  values (
    v_uid,
    'PTS-' || public.random_code(6),
    'points',
    v_tier.name || ' (' || v_tier.points_cost || ' pts reward)',
    0,
    v_tier.amount_off_kobo,
    v_tier.min_subtotal_kobo,
    now() + make_interval(days => v_tier.valid_days),
    1
  )
  returning * into v_coupon;

  insert into public.reward_transactions (user_id, kind, points, description, coupon_id)
  values (
    v_uid,
    'coupon_redeemed',
    -v_tier.points_cost,
    'Redeemed ' || v_tier.name || ' (' || v_coupon.code || ')',
    v_coupon.id
  );

  return v_coupon;
end;
$$;

revoke execute on function public.redeem_points_for_coupon(text) from public, anon;
grant execute on function public.redeem_points_for_coupon(text) to authenticated;

-- ── Dismiss welcome discount popup once seen ────────────────────────────────
create or replace function public.dismiss_welcome_popup()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'You need to be signed in' using errcode = '42501';
  end if;

  insert into public.reward_accounts (user_id, welcome_seen_at)
  values (v_uid, now())
  on conflict (user_id) do update
    set welcome_seen_at = coalesce(public.reward_accounts.welcome_seen_at, now());
end;
$$;

revoke execute on function public.dismiss_welcome_popup() from public, anon;
grant execute on function public.dismiss_welcome_popup() to authenticated;

