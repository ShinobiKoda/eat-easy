-- Public portfolio guest ordering: nullable user_id on orders, private guest_token,
-- guest quote/place/cancel RPCs (service_role only), and reward/coupon guards for guest orders.

alter table public.orders
  alter column user_id drop not null,
  add column guest_email text,
  add column guest_name text check (guest_name is null or char_length(trim(guest_name)) between 1 and 80),
  add column guest_token text unique;

alter table public.orders
  add constraint orders_owner_check
  check (user_id is not null or (guest_email is not null and guest_token is not null));

create index orders_guest_email_idx
  on public.orders (lower(guest_email), created_at desc)
  where guest_email is not null;

-- Ensure evaluate_coupon safely rejects personal coupons whenever p_user_id is null.
create or replace function public.evaluate_coupon(
  p_user_id uuid,
  p_code text,
  p_subtotal_kobo int,
  out coupon_id uuid,
  out discount_kobo int
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  c public.coupons;
begin
  select * into c from public.coupons where code = upper(trim(p_code));

  if not found or (c.user_id is not null and (p_user_id is null or c.user_id <> p_user_id)) then
    raise exception 'Invalid discount code' using errcode = 'P0001';
  end if;
  if now() < c.starts_at then
    raise exception 'This code is not active yet' using errcode = 'P0001';
  end if;
  if now() >= c.expires_at then
    raise exception 'This code has expired' using errcode = 'P0001';
  end if;
  if c.usage_limit is not null and c.used_count >= c.usage_limit then
    raise exception 'This code has already been used' using errcode = 'P0001';
  end if;
  if p_user_id is not null and exists (
    select 1 from public.coupon_redemptions r where r.coupon_id = c.id and r.user_id = p_user_id
  ) then
    raise exception 'You have already used this code' using errcode = 'P0001';
  end if;
  if p_subtotal_kobo < c.min_subtotal_kobo then
    raise exception 'Order does not meet the minimum for this code' using errcode = 'P0001';
  end if;

  coupon_id := c.id;
  discount_kobo := (p_subtotal_kobo * c.percent_off) / 100 + c.amount_off_kobo;
  if c.max_discount_kobo is not null then
    discount_kobo := least(discount_kobo, c.max_discount_kobo);
  end if;
  discount_kobo := least(discount_kobo, p_subtotal_kobo);
end;
$$;

revoke execute on function public.evaluate_coupon(uuid, text, int) from public, anon, authenticated;

-- Skip points for guest orders (user_id is null).
create or replace function public.award_order_points(p_order_id uuid)
returns int
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_order public.orders;
  v_account public.reward_accounts;
  v_eligible_kobo int;
  v_base_points int;
  v_points int;
  v_dow smallint;
  v_is_lucky boolean := false;
  v_tx_id uuid;
  v_streak_tx_id uuid;
  v_week_start date;
  v_next_streak int;
  v_next_longest int;
  v_total_added int := 0;
begin
  select * into v_order from public.orders where id = p_order_id;
  if not found or v_order.user_id is null or v_order.status not in ('paid', 'preparing', 'ready', 'completed') then
    return 0;
  end if;

  v_eligible_kobo := greatest(v_order.subtotal_kobo - v_order.discount_kobo, 0);
  v_base_points := greatest((v_eligible_kobo / 10000)::int, case when v_order.total_kobo > 0 then 1 else 0 end);
  if v_base_points <= 0 then
    return 0;
  end if;

  insert into public.reward_accounts (user_id)
  values (v_order.user_id)
  on conflict do nothing;

  select * into v_account
  from public.reward_accounts
  where user_id = v_order.user_id
  for update;

  v_dow := extract(dow from coalesce(v_order.paid_at, now()) at time zone 'Africa/Lagos')::smallint;
  if v_account.lucky_day_of_week is not null and v_dow = v_account.lucky_day_of_week then
    v_is_lucky := true;
    v_points := v_base_points * 2;
  else
    v_points := v_base_points;
  end if;

  insert into public.reward_transactions (user_id, kind, points, description, order_id, idempotency_key)
  values (
    v_order.user_id,
    'order_earned',
    v_points,
    case
      when v_is_lucky then 'Lucky Day 2x earned on order #' || right(v_order.reference, 6)
      else 'Earned on order #' || right(v_order.reference, 6)
    end,
    v_order.id,
    'order:' || v_order.id::text
  )
  on conflict do nothing
  returning id into v_tx_id;

  if v_tx_id is null then
    return 0;
  end if;

  v_total_added := v_points;

  v_week_start := date_trunc('week', coalesce(v_order.paid_at, now()) at time zone 'UTC')::date;

  if v_account.last_streak_week is null then
    v_next_streak := 1;
  elsif v_account.last_streak_week = v_week_start then
    v_next_streak := greatest(1, v_account.current_streak_weeks);
  elsif v_account.last_streak_week = v_week_start - 7 then
    v_next_streak := v_account.current_streak_weeks + 1;
  else
    v_next_streak := 1;
  end if;

  v_next_longest := greatest(v_account.longest_streak_weeks, v_next_streak);

  if v_next_streak >= 3 and (v_account.last_streak_week is null or v_account.last_streak_week <> v_week_start) then
    insert into public.reward_transactions (user_id, kind, points, description, order_id, idempotency_key)
    values (
      v_order.user_id,
      'adjustment',
      25,
      v_next_streak || '-week order streak bonus',
      v_order.id,
      'streak:' || to_char(v_week_start, 'YYYY-MM-DD')
    )
    on conflict do nothing
    returning id into v_streak_tx_id;

    if v_streak_tx_id is not null then
      v_total_added := v_total_added + 25;
    end if;
  end if;

  update public.reward_accounts
  set points_balance = points_balance + v_total_added,
      lifetime_points = lifetime_points + v_total_added,
      current_streak_weeks = v_next_streak,
      longest_streak_weeks = v_next_longest,
      last_streak_week = greatest(coalesce(last_streak_week, v_week_start), v_week_start)
  where user_id = v_order.user_id;

  return v_total_added;
end;
$$;

revoke execute on function public.award_order_points(uuid) from public, anon, authenticated;
grant execute on function public.award_order_points(uuid) to service_role;

-- Update mark_order_paid to safely handle guest orders (user_id is null).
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
    if v_order.user_id is not null then
      insert into public.coupon_redemptions (coupon_id, user_id, order_id)
      values (v_order.coupon_id, v_order.user_id, v_order.id)
      on conflict do nothing;
    end if;
    update public.coupons set used_count = used_count + 1 where id = v_order.coupon_id;
  end if;

  if v_order.user_id is not null then
    perform public.grant_milestone_rewards(v_order.user_id);
    perform public.award_order_points(v_order.id);
  end if;

  return v_order;
end;
$$;

revoke execute on function public.mark_order_paid(text, int, text, text, text, text, jsonb) from public, anon, authenticated;
grant execute on function public.mark_order_paid(text, int, text, text, text, text, jsonb) to service_role;

-- ── Guest order RPCs (server-only via service_role) ──────────────────────────
create or replace function public.quote_guest_order(
  p_restaurant_id uuid,
  p_items jsonb,
  p_coupon_code text default null,
  p_tip_kobo int default 0
)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_restaurant public.restaurants;
  v_subtotal int;
  v_discount int := 0;
  v_coupon_id uuid;
  v_tax int;
begin
  if p_tip_kobo < 0 or p_tip_kobo > 10000000 then
    raise exception 'Invalid tip amount' using errcode = 'P0001';
  end if;

  select * into v_restaurant from public.restaurants where id = p_restaurant_id and is_active;
  if not found then
    raise exception 'Restaurant not found' using errcode = 'P0001';
  end if;

  select coalesce(sum(l.unit_price_kobo * l.quantity), 0)::int into v_subtotal
  from public.price_lines(p_restaurant_id, p_items) l;

  if nullif(trim(p_coupon_code), '') is not null then
    select e.coupon_id, e.discount_kobo into v_coupon_id, v_discount
    from public.evaluate_coupon(null, p_coupon_code, v_subtotal) e;
  end if;

  v_tax := (((v_subtotal - v_discount)::bigint * v_restaurant.tax_rate_bps) / 10000)::int;

  return jsonb_build_object(
    'currency', v_restaurant.currency,
    'subtotal_kobo', v_subtotal,
    'discount_kobo', v_discount,
    'tax_kobo', v_tax,
    'tip_kobo', p_tip_kobo,
    'total_kobo', v_subtotal - v_discount + v_tax + p_tip_kobo,
    'coupon_id', v_coupon_id
  );
end;
$$;

revoke execute on function public.quote_guest_order(uuid, jsonb, text, int) from public, anon, authenticated;
grant execute on function public.quote_guest_order(uuid, jsonb, text, int) to service_role;

create or replace function public.place_guest_order(
  p_restaurant_id uuid,
  p_items jsonb,
  p_guest_email text,
  p_guest_name text default null,
  p_delivery_address text default null,
  p_coupon_code text default null,
  p_tip_kobo int default 0,
  p_notes text default null,
  p_scheduled_for timestamptz default null
)
returns public.orders
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_email text := lower(trim(coalesce(p_guest_email, '')));
  v_quote jsonb;
  v_coupon_id uuid;
  v_order public.orders;
begin
  if v_email = '' or v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' or char_length(v_email) > 160 then
    raise exception 'Enter a valid email address for your receipt and tracking link' using errcode = 'P0001';
  end if;

  if p_scheduled_for is not null then
    if p_scheduled_for < now() + interval '20 minutes' then
      raise exception 'Scheduled orders must be at least 20 minutes ahead'
        using errcode = 'P0001';
    end if;
    if p_scheduled_for > now() + interval '7 days' then
      raise exception 'You can schedule orders up to 7 days in advance'
        using errcode = 'P0001';
    end if;
  end if;

  v_quote := public.quote_guest_order(p_restaurant_id, p_items, p_coupon_code, p_tip_kobo);
  v_coupon_id := (v_quote ->> 'coupon_id')::uuid;

  insert into public.orders (
    reference, user_id, guest_email, guest_name, guest_token,
    restaurant_id, currency,
    subtotal_kobo, discount_kobo, tax_kobo, tip_kobo, total_kobo,
    coupon_id, delivery_address, notes, scheduled_for
  ) values (
    'EE-' || public.random_code(16),
    null,
    v_email,
    nullif(left(trim(coalesce(p_guest_name, '')), 80), ''),
    public.random_code(32),
    p_restaurant_id,
    v_quote ->> 'currency',
    (v_quote ->> 'subtotal_kobo')::int,
    (v_quote ->> 'discount_kobo')::int,
    (v_quote ->> 'tax_kobo')::int,
    (v_quote ->> 'tip_kobo')::int,
    (v_quote ->> 'total_kobo')::int,
    v_coupon_id,
    nullif(left(trim(coalesce(p_delivery_address, '')), 300), ''),
    nullif(left(trim(coalesce(p_notes, '')), 500), ''),
    p_scheduled_for
  )
  returning * into v_order;

  insert into public.order_items (order_id, menu_item_id, name, image_url, unit_price_kobo, quantity, options, line_total_kobo)
  select v_order.id, l.menu_item_id, l.name, l.image_url, l.unit_price_kobo, l.quantity, l.options, l.unit_price_kobo * l.quantity
  from public.price_lines(p_restaurant_id, p_items) l;

  return v_order;
end;
$$;

revoke execute on function public.place_guest_order(uuid, jsonb, text, text, text, text, int, text, timestamptz) from public, anon, authenticated;
grant execute on function public.place_guest_order(uuid, jsonb, text, text, text, text, int, text, timestamptz) to service_role;

create or replace function public.cancel_guest_order(
  p_order_id uuid,
  p_guest_token text
)
returns public.orders
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_order public.orders;
begin
  update public.orders
  set status = 'cancelled'
  where id = p_order_id
    and user_id is null
    and guest_token = p_guest_token
    and status = 'pending_payment'
  returning * into v_order;

  if not found then
    raise exception 'This order can no longer be cancelled' using errcode = 'P0001';
  end if;
  return v_order;
end;
$$;

revoke execute on function public.cancel_guest_order(uuid, text) from public, anon, authenticated;
grant execute on function public.cancel_guest_order(uuid, text) to service_role;

