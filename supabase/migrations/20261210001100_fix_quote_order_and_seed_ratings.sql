-- Fix int4 overflow in quote_order tax calculation and initialize seed_rating / seed_review_count on insert.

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

  -- Cast to bigint before multiplying by tax_rate_bps to prevent int4 overflow on large kobo subtotals.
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

revoke execute on function public.quote_order(uuid, jsonb, text, int) from public, anon;
grant execute on function public.quote_order(uuid, jsonb, text, int) to authenticated;

-- Preserve baseline seed ratings/counts on freshly seeded rows (e.g. supabase db reset).
create or replace function public.init_menu_item_seed_ratings()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.seed_review_count = 0 and new.review_count > 0 then
    new.seed_rating := new.rating;
    new.seed_review_count := new.review_count;
  end if;
  return new;
end;
$$;

drop trigger if exists menu_items_init_seed_ratings on public.menu_items;
create trigger menu_items_init_seed_ratings
  before insert on public.menu_items
  for each row execute function public.init_menu_item_seed_ratings();

update public.menu_items
set seed_rating = rating,
    seed_review_count = review_count
where seed_review_count = 0 and review_count > 0;

