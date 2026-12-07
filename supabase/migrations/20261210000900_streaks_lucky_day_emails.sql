-- Phase 5: Lucky Day (2x points), weekly order streaks, and transactional email idempotency.

alter table public.reward_accounts
  add column current_streak_weeks int not null default 0 check (current_streak_weeks >= 0),
  add column longest_streak_weeks int not null default 0 check (longest_streak_weeks >= 0),
  add column last_streak_week date,
  add column lucky_day_of_week smallint check (lucky_day_of_week is null or lucky_day_of_week between 0 and 6),
  add column lucky_day_updated_at timestamptz;

alter table public.orders
  add column receipt_email_sent_at timestamptz,
  add column ready_email_sent_at timestamptz;

create or replace function public.set_lucky_day(p_day smallint)
returns public.reward_accounts
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_account public.reward_accounts;
begin
  if v_uid is null then
    raise exception 'Please log in to set your Lucky Day' using errcode = '42501';
  end if;

  if p_day is null or p_day < 0 or p_day > 6 then
    raise exception 'Choose a valid day of the week' using errcode = 'P0001';
  end if;

  insert into public.reward_accounts (user_id)
  values (v_uid)
  on conflict do nothing;

  select * into v_account
  from public.reward_accounts
  where user_id = v_uid
  for update;

  if v_account.lucky_day_of_week is not null
     and v_account.lucky_day_of_week <> p_day
     and v_account.lucky_day_updated_at is not null
     and v_account.lucky_day_updated_at > now() - interval '30 days' then
    raise exception 'You can change your Lucky Day once every 30 days'
      using errcode = 'P0001';
  end if;

  update public.reward_accounts
  set lucky_day_of_week = p_day,
      lucky_day_updated_at = case
        when v_account.lucky_day_of_week = p_day then coalesce(v_account.lucky_day_updated_at, now())
        else now()
      end
  where user_id = v_uid
  returning * into v_account;

  return v_account;
end;
$$;

revoke execute on function public.set_lucky_day(smallint) from public, anon;
grant execute on function public.set_lucky_day(smallint) to authenticated;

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
  if not found or v_order.status not in ('paid', 'preparing', 'ready', 'completed') then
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

  -- Weekly ISO streak (Monday-based UTC to match date_trunc('week', now())).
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

