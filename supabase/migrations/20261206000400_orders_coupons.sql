-- Orders, payments, coupons and rewards.
-- Clients never write these tables directly: orders are created by place_order(),
-- payments are confirmed by mark_order_paid() (service role only, from the Paystack webhook),
-- and status moves through advance_order_status() (staff) or cancel_my_order() (customer).

-- ── Coupons ─────────────────────────────────────────────────────────────────
create table public.coupons (
  id                 uuid primary key default gen_random_uuid(),
  user_id            uuid references public.profiles (id) on delete cascade, -- null = public promo code
  code               text not null unique check (code = upper(code) and char_length(code) between 4 and 32),
  kind               public.coupon_kind not null,
  description        text not null,
  percent_off        int not null default 0 check (percent_off between 0 and 100),
  amount_off_kobo    int not null default 0 check (amount_off_kobo >= 0),
  max_discount_kobo  int check (max_discount_kobo >= 0),
  min_subtotal_kobo  int not null default 0 check (min_subtotal_kobo >= 0),
  starts_at          timestamptz not null default now(),
  expires_at         timestamptz not null,
  usage_limit        int check (usage_limit > 0),          -- total uses across all users (null = unlimited)
  used_count         int not null default 0,
  reward_key         text,                                  -- idempotency key for automatically granted rewards
  created_at         timestamptz not null default now(),
  check (expires_at > starts_at),
  check (percent_off > 0 or amount_off_kobo > 0 or kind = 'free_item')
);

create unique index coupons_user_reward_key_idx on public.coupons (user_id, reward_key) where reward_key is not null;
create index coupons_user_id_idx on public.coupons (user_id);

alter table public.coupons enable row level security;

create policy "Users read own coupons"
  on public.coupons for select to authenticated
  using (user_id = (select auth.uid()));

create policy "Admins manage coupons"
  on public.coupons for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- ── Orders ──────────────────────────────────────────────────────────────────
create table public.orders (
  id                uuid primary key default gen_random_uuid(),
  reference         text not null unique,                  -- Paystack transaction reference
  user_id           uuid not null references public.profiles (id) on delete restrict,
  restaurant_id     uuid not null references public.restaurants (id) on delete restrict,
  status            public.order_status not null default 'pending_payment',
  currency          text not null,
  subtotal_kobo     int not null check (subtotal_kobo >= 0),
  discount_kobo     int not null default 0 check (discount_kobo >= 0),
  tax_kobo          int not null default 0 check (tax_kobo >= 0),
  tip_kobo          int not null default 0 check (tip_kobo >= 0),
  total_kobo        int not null check (total_kobo >= 0),
  coupon_id         uuid references public.coupons (id) on delete set null,
  delivery_address  text,
  notes             text check (char_length(notes) <= 500),
  paid_at           timestamptz,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  check (total_kobo = subtotal_kobo - discount_kobo + tax_kobo + tip_kobo)
);

create table public.order_items (
  id               uuid primary key default gen_random_uuid(),
  order_id         uuid not null references public.orders (id) on delete cascade,
  menu_item_id     uuid references public.menu_items (id) on delete set null,
  name             text not null,           -- snapshot at order time
  image_url        text,
  unit_price_kobo  int not null check (unit_price_kobo >= 0),  -- item + options
  quantity         int not null check (quantity between 1 and 50),
  options          jsonb not null default '[]'::jsonb,         -- [{id,name,price_kobo}]
  line_total_kobo  int not null check (line_total_kobo = unit_price_kobo * quantity)
);

create table public.order_events (
  id          bigint generated always as identity primary key,
  order_id    uuid not null references public.orders (id) on delete cascade,
  status      public.order_status not null,
  actor_id    uuid references public.profiles (id) on delete set null,
  note        text,
  created_at  timestamptz not null default now()
);

create index orders_user_created_idx on public.orders (user_id, created_at desc);
create index orders_restaurant_status_idx on public.orders (restaurant_id, status);
create index orders_coupon_idx on public.orders (coupon_id);
create index order_items_order_idx on public.order_items (order_id);
create index order_items_menu_item_idx on public.order_items (menu_item_id);
create index order_events_order_idx on public.order_events (order_id, created_at);

create trigger orders_set_updated_at
  before update on public.orders
  for each row execute function public.set_updated_at();

-- Every status change is recorded.
create or replace function public.log_order_status()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' or new.status is distinct from old.status then
    insert into public.order_events (order_id, status, actor_id)
    values (new.id, new.status, auth.uid());
  end if;
  return new;
end;
$$;

create trigger orders_log_status
  after insert or update of status on public.orders
  for each row execute function public.log_order_status();

alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.order_events enable row level security;

create policy "Users read own orders"
  on public.orders for select to authenticated
  using (user_id = (select auth.uid()) or public.is_staff());

create policy "Users read own order items"
  on public.order_items for select to authenticated
  using (exists (
    select 1 from public.orders o
    where o.id = order_id and (o.user_id = (select auth.uid()) or public.is_staff())
  ));

create policy "Users read own order events"
  on public.order_events for select to authenticated
  using (exists (
    select 1 from public.orders o
    where o.id = order_id and (o.user_id = (select auth.uid()) or public.is_staff())
  ));

revoke insert, update, delete on public.orders, public.order_items, public.order_events from anon, authenticated;
revoke insert, update, delete on public.coupons from anon, authenticated;

-- ── Coupon redemptions ──────────────────────────────────────────────────────
create table public.coupon_redemptions (
  id          uuid primary key default gen_random_uuid(),
  coupon_id   uuid not null references public.coupons (id) on delete cascade,
  user_id     uuid not null references public.profiles (id) on delete cascade,
  order_id    uuid not null unique references public.orders (id) on delete cascade,
  created_at  timestamptz not null default now(),
  unique (coupon_id, user_id)  -- each coupon once per user
);

create index coupon_redemptions_user_idx on public.coupon_redemptions (user_id);

alter table public.coupon_redemptions enable row level security;

create policy "Users read own redemptions"
  on public.coupon_redemptions for select to authenticated
  using (user_id = (select auth.uid()) or public.is_admin());

revoke insert, update, delete on public.coupon_redemptions from anon, authenticated;

-- ── Payments ────────────────────────────────────────────────────────────────
create table public.payments (
  id            uuid primary key default gen_random_uuid(),
  order_id      uuid not null references public.orders (id) on delete restrict,
  provider      text not null default 'paystack',
  reference     text not null unique,
  amount_kobo   int not null check (amount_kobo >= 0),
  currency      text not null,
  status        public.payment_status not null,
  channel       text,           -- card, bank, ussd, transfer…
  card_last4    text,
  card_brand    text,
  raw           jsonb,          -- verified provider payload (no PAN/CVV ever reaches us)
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create index payments_order_idx on public.payments (order_id);

create trigger payments_set_updated_at
  before update on public.payments
  for each row execute function public.set_updated_at();

alter table public.payments enable row level security;

create policy "Users read own payments"
  on public.payments for select to authenticated
  using (exists (
    select 1 from public.orders o
    where o.id = order_id and (o.user_id = (select auth.uid()) or public.is_admin())
  ));

revoke insert, update, delete on public.payments from anon, authenticated;

-- ── Welcome coupon on signup ────────────────────────────────────────────────
create or replace function public.grant_welcome_coupon()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.coupons (user_id, code, kind, description, percent_off, expires_at, usage_limit, reward_key)
  values (new.id, 'WELCOME-' || public.random_code(6), 'welcome', '30% off your first order',
          30, now() + interval '7 days', 1, 'welcome')
  on conflict do nothing;
  return new;
end;
$$;

create trigger profiles_grant_welcome_coupon
  after insert on public.profiles
  for each row execute function public.grant_welcome_coupon();

-- ── Coupon evaluation (shared by quote + place_order) ──────────────────────
-- Returns the discount in kobo for a code, or raises a user-facing error.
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

  if not found or (c.user_id is not null and c.user_id <> p_user_id) then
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
  if exists (select 1 from public.coupon_redemptions r where r.coupon_id = c.id and r.user_id = p_user_id) then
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

-- ── Pricing (shared by quote + place_order) ─────────────────────────────────
-- p_items: [{"menu_item_id": uuid, "quantity": int, "option_ids": [uuid, ...]}]
-- Returns one row per line with server-side prices; raises on anything invalid.
create or replace function public.price_lines(p_restaurant_id uuid, p_items jsonb)
returns table (
  menu_item_id uuid,
  name text,
  image_url text,
  unit_price_kobo int,
  quantity int,
  options jsonb
)
language plpgsql
stable
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  line jsonb;
  v_item public.menu_items;
  v_qty int;
  v_option_ids uuid[];
  v_options jsonb;
  v_options_total int;
  v_option_count int;
begin
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'Your cart is empty' using errcode = 'P0001';
  end if;
  if jsonb_array_length(p_items) > 50 then
    raise exception 'Too many items in one order' using errcode = 'P0001';
  end if;

  for line in select * from jsonb_array_elements(p_items) loop
    select * into v_item
    from public.menu_items mi
    where mi.id = (line ->> 'menu_item_id')::uuid
      and mi.restaurant_id = p_restaurant_id;

    if not found then
      raise exception 'An item in your cart is not on this menu' using errcode = 'P0001';
    end if;
    if not v_item.is_available then
      raise exception '% is currently unavailable', v_item.name using errcode = 'P0001';
    end if;

    v_qty := coalesce((line ->> 'quantity')::int, 0);
    if v_qty < 1 or v_qty > 50 then
      raise exception 'Invalid quantity for %', v_item.name using errcode = 'P0001';
    end if;

    v_option_ids := coalesce(
      array(select distinct jsonb_array_elements_text(coalesce(line -> 'option_ids', '[]'::jsonb))::uuid),
      '{}'
    );

    select
      coalesce(jsonb_agg(jsonb_build_object('id', o.id, 'name', o.name, 'price_kobo', o.price_kobo) order by o.sort_order), '[]'::jsonb),
      coalesce(sum(o.price_kobo), 0)::int,
      count(*)::int
    into v_options, v_options_total, v_option_count
    from public.menu_item_options o
    where o.menu_item_id = v_item.id
      and o.is_available
      and o.id = any (v_option_ids);

    if v_option_count <> cardinality(v_option_ids) then
      raise exception 'An add-on for % is not available', v_item.name using errcode = 'P0001';
    end if;

    menu_item_id := v_item.id;
    name := v_item.name;
    image_url := v_item.image_url;
    unit_price_kobo := v_item.price_kobo + v_options_total;
    quantity := v_qty;
    options := v_options;
    return next;
  end loop;
end;
$$;

revoke execute on function public.price_lines(uuid, jsonb) from public, anon, authenticated;

-- ── Quote: what checkout shows before paying ────────────────────────────────
create or replace function public.quote_order(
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
  v_uid uuid := auth.uid();
  v_restaurant public.restaurants;
  v_subtotal int;
  v_discount int := 0;
  v_coupon_id uuid;
  v_tax int;
begin
  if v_uid is null then
    raise exception 'You need to be signed in' using errcode = '42501';
  end if;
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
    from public.evaluate_coupon(v_uid, p_coupon_code, v_subtotal) e;
  end if;

  v_tax := ((v_subtotal - v_discount) * v_restaurant.tax_rate_bps) / 10000;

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

revoke execute on function public.quote_order(uuid, jsonb, text, int) from public, anon;
grant execute on function public.quote_order(uuid, jsonb, text, int) to authenticated;

-- ── Place order: creates a pending_payment order priced entirely server-side ──
create or replace function public.place_order(
  p_restaurant_id uuid,
  p_items jsonb,
  p_coupon_code text default null,
  p_tip_kobo int default 0,
  p_address_id uuid default null,
  p_notes text default null
)
returns public.orders
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_quote jsonb;
  v_address text;
  v_order public.orders;
begin
  v_quote := public.quote_order(p_restaurant_id, p_items, p_coupon_code, p_tip_kobo);

  if p_address_id is not null then
    select line into v_address from public.addresses where id = p_address_id and user_id = v_uid;
    if not found then
      raise exception 'Delivery address not found' using errcode = 'P0001';
    end if;
  end if;

  insert into public.orders (
    reference, user_id, restaurant_id, currency,
    subtotal_kobo, discount_kobo, tax_kobo, tip_kobo, total_kobo,
    coupon_id, delivery_address, notes
  ) values (
    'EE-' || public.random_code(16), v_uid, p_restaurant_id, v_quote ->> 'currency',
    (v_quote ->> 'subtotal_kobo')::int, (v_quote ->> 'discount_kobo')::int,
    (v_quote ->> 'tax_kobo')::int, (v_quote ->> 'tip_kobo')::int, (v_quote ->> 'total_kobo')::int,
    (v_quote ->> 'coupon_id')::uuid, v_address, nullif(trim(p_notes), '')
  )
  returning * into v_order;

  insert into public.order_items (order_id, menu_item_id, name, image_url, unit_price_kobo, quantity, options, line_total_kobo)
  select v_order.id, l.menu_item_id, l.name, l.image_url, l.unit_price_kobo, l.quantity, l.options, l.unit_price_kobo * l.quantity
  from public.price_lines(p_restaurant_id, p_items) l;

  return v_order;
end;
$$;

revoke execute on function public.place_order(uuid, jsonb, text, int, uuid, text) from public, anon;
grant execute on function public.place_order(uuid, jsonb, text, int, uuid, text) to authenticated;

-- ── Rewards: weekly milestones (15 / 30 / 50 paid orders → 5 / 10 / 15 % off) ──
create or replace function public.grant_milestone_rewards(p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_week_start timestamptz := date_trunc('week', now());
  v_week_key text := to_char(now(), 'IYYY-"W"IW');
  v_count int;
  m record;
begin
  select count(*) into v_count
  from public.orders
  where user_id = p_user_id
    and paid_at >= v_week_start
    and status not in ('cancelled', 'payment_failed', 'pending_payment');

  for m in select * from (values (15, 5), (30, 10), (50, 15)) as t(threshold, percent) loop
    if v_count >= m.threshold then
      insert into public.coupons (user_id, code, kind, description, percent_off, expires_at, usage_limit, reward_key)
      values (
        p_user_id,
        'M' || m.percent || '-' || public.random_code(6),
        'milestone',
        m.percent || '% off for reaching ' || m.threshold || ' orders this week',
        m.percent,
        now() + interval '48 hours',
        1,
        'milestone:' || v_week_key || ':' || m.threshold
      )
      on conflict do nothing;
    end if;
  end loop;
end;
$$;

revoke execute on function public.grant_milestone_rewards(uuid) from public, anon, authenticated;

-- ── Mark paid: called ONLY by the server (service role) after verifying with Paystack ──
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

  return v_order;
end;
$$;

revoke execute on function public.mark_order_paid(text, int, text, text, text, text, jsonb) from public, anon, authenticated;
grant execute on function public.mark_order_paid(text, int, text, text, text, text, jsonb) to service_role;

create or replace function public.mark_order_payment_failed(p_reference text)
returns void
language sql
security definer
set search_path = ''
as $$
  update public.orders set status = 'payment_failed'
  where reference = p_reference and status = 'pending_payment';
$$;

revoke execute on function public.mark_order_payment_failed(text) from public, anon, authenticated;
grant execute on function public.mark_order_payment_failed(text) to service_role;

-- ── Status changes ──────────────────────────────────────────────────────────
create or replace function public.advance_order_status(p_order_id uuid, p_status public.order_status)
returns public.orders
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_order public.orders;
begin
  if not public.is_staff() then
    raise exception 'Not allowed' using errcode = '42501';
  end if;

  select * into v_order from public.orders where id = p_order_id for update;
  if not found then
    raise exception 'Order not found' using errcode = 'P0001';
  end if;

  if not (
    (v_order.status = 'paid'      and p_status in ('preparing', 'cancelled')) or
    (v_order.status = 'preparing' and p_status in ('ready', 'cancelled')) or
    (v_order.status = 'ready'     and p_status = 'completed')
  ) then
    raise exception 'Cannot move order from % to %', v_order.status, p_status using errcode = 'P0001';
  end if;

  update public.orders set status = p_status where id = p_order_id returning * into v_order;
  return v_order;
end;
$$;

revoke execute on function public.advance_order_status(uuid, public.order_status) from public, anon;
grant execute on function public.advance_order_status(uuid, public.order_status) to authenticated;

create or replace function public.cancel_my_order(p_order_id uuid)
returns public.orders
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_order public.orders;
begin
  update public.orders set status = 'cancelled'
  where id = p_order_id and user_id = auth.uid() and status = 'pending_payment'
  returning * into v_order;

  if not found then
    raise exception 'This order can no longer be cancelled' using errcode = 'P0001';
  end if;
  return v_order;
end;
$$;

revoke execute on function public.cancel_my_order(uuid) from public, anon;
grant execute on function public.cancel_my_order(uuid) to authenticated;

-- Live order tracking (RLS still applies to Realtime).
alter publication supabase_realtime add table public.orders;
