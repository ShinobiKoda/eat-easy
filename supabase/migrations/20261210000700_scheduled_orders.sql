-- Phase 3: Scheduled orders / pre-order window + validated place_order RPC.

alter table public.orders
  add column scheduled_for timestamptz;

create index orders_scheduled_idx
  on public.orders (scheduled_for)
  where scheduled_for is not null and status in ('paid', 'preparing', 'ready');

drop function if exists public.place_order(uuid, jsonb, text, int, uuid, text);

create or replace function public.place_order(
  p_restaurant_id uuid,
  p_items jsonb,
  p_coupon_code text default null,
  p_tip_kobo int default 0,
  p_address_id uuid default null,
  p_notes text default null,
  p_scheduled_for timestamptz default null
)
returns public.orders
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_quote jsonb;
  v_coupon_id uuid;
  v_address text;
  v_order public.orders;
begin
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

  v_quote := public.quote_order(p_restaurant_id, p_items, p_coupon_code, p_tip_kobo);
  v_coupon_id := (v_quote ->> 'coupon_id')::uuid;

  if v_coupon_id is not null and exists (
    select 1 from public.orders
    where user_id = v_uid
      and coupon_id = v_coupon_id
      and status = 'pending_payment'
  ) then
    raise exception 'You already have an unpaid order using this code. Complete or cancel it first.'
      using errcode = 'P0001';
  end if;

  if p_address_id is not null then
    select line into v_address from public.addresses where id = p_address_id and user_id = v_uid;
    if not found then
      raise exception 'Delivery address not found' using errcode = 'P0001';
    end if;
  end if;

  insert into public.orders (
    reference, user_id, restaurant_id, currency,
    subtotal_kobo, discount_kobo, tax_kobo, tip_kobo, total_kobo,
    coupon_id, delivery_address, notes, scheduled_for
  ) values (
    'EE-' || public.random_code(16), v_uid, p_restaurant_id, v_quote ->> 'currency',
    (v_quote ->> 'subtotal_kobo')::int, (v_quote ->> 'discount_kobo')::int,
    (v_quote ->> 'tax_kobo')::int, (v_quote ->> 'tip_kobo')::int, (v_quote ->> 'total_kobo')::int,
    v_coupon_id, v_address, nullif(trim(p_notes), ''), p_scheduled_for
  )
  returning * into v_order;

  insert into public.order_items (order_id, menu_item_id, name, image_url, unit_price_kobo, quantity, options, line_total_kobo)
  select v_order.id, l.menu_item_id, l.name, l.image_url, l.unit_price_kobo, l.quantity, l.options, l.unit_price_kobo * l.quantity
  from public.price_lines(p_restaurant_id, p_items) l;

  return v_order;
end;
$$;

revoke execute on function public.place_order(uuid, jsonb, text, int, uuid, text, timestamptz) from public, anon;
grant execute on function public.place_order(uuid, jsonb, text, int, uuid, text, timestamptz) to authenticated;

