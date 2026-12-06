-- Admin & staff tooling: role management, coupon management, dashboard stats.

-- ── Coupons: let admins write through RLS ───────────────────────────────────
-- 20261206000400 revoked writes from every client role, which also blocked the
-- "Admins manage coupons" policy. Grant the privilege back; RLS still allows
-- writes only when public.is_admin() is true. Customers keep read-only access
-- to their own coupons.
grant insert, update, delete on public.coupons to authenticated;

-- ── Roles: only admins can change them, and never remove the last admin ────
create or replace function public.set_user_role(p_user_id uuid, p_role public.app_role)
returns public.profiles
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_profile public.profiles;
begin
  if not public.is_admin() then
    raise exception 'Not allowed' using errcode = '42501';
  end if;

  if p_role <> 'admin'
     and exists (select 1 from public.profiles where id = p_user_id and role = 'admin')
     and (select count(*) from public.profiles where role = 'admin') <= 1 then
    raise exception 'There must be at least one admin' using errcode = 'P0001';
  end if;

  update public.profiles set role = p_role where id = p_user_id returning * into v_profile;
  if not found then
    raise exception 'User not found' using errcode = 'P0001';
  end if;
  return v_profile;
end;
$$;

revoke execute on function public.set_user_role(uuid, public.app_role) from public, anon;
grant execute on function public.set_user_role(uuid, public.app_role) to authenticated;

-- ── Dashboard stats, computed in the database ──────────────────────────────
-- "Revenue" counts orders that were paid (paid/preparing/ready/completed).
create index if not exists orders_paid_at_idx on public.orders (paid_at) where paid_at is not null;

create or replace function public.admin_dashboard(p_days int default 30)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_days int := least(greatest(coalesce(p_days, 30), 1), 365);
  v_since timestamptz := date_trunc('day', now()) - make_interval(days => v_days - 1);
  v_prev_since timestamptz := v_since - make_interval(days => v_days);
  v_result jsonb;
begin
  if not public.is_admin() then
    raise exception 'Not allowed' using errcode = '42501';
  end if;

  with paid as (
    select o.* from public.orders o
    where o.paid_at is not null and o.status in ('paid', 'preparing', 'ready', 'completed')
  ),
  cur as (select * from paid where paid_at >= v_since),
  prev as (select * from paid where paid_at >= v_prev_since and paid_at < v_since)
  select jsonb_build_object(
    'days', v_days,
    'currency', coalesce((select currency from public.orders order by created_at desc limit 1), 'NGN'),
    'revenue_kobo', coalesce((select sum(total_kobo) from cur), 0),
    'revenue_prev_kobo', coalesce((select sum(total_kobo) from prev), 0),
    'orders', (select count(*) from cur),
    'orders_prev', (select count(*) from prev),
    'avg_order_kobo', coalesce((select round(avg(total_kobo)) from cur), 0),
    'new_customers', (select count(*) from public.profiles where created_at >= v_since),
    'new_customers_prev', (select count(*) from public.profiles where created_at >= v_prev_since and created_at < v_since),
    'active_orders', (select count(*) from public.orders where status in ('paid', 'preparing', 'ready')),
    'daily', (
      select coalesce(jsonb_agg(jsonb_build_object('day', d.day, 'revenue_kobo', coalesce(s.revenue, 0), 'orders', coalesce(s.orders, 0)) order by d.day), '[]'::jsonb)
      from generate_series(v_since, date_trunc('day', now()), interval '1 day') as d(day)
      left join (
        select date_trunc('day', paid_at) as day, sum(total_kobo) as revenue, count(*) as orders
        from cur group by 1
      ) s on s.day = d.day
    ),
    'top_items', (
      select coalesce(jsonb_agg(t order by t.quantity desc), '[]'::jsonb)
      from (
        select oi.name, sum(oi.quantity)::int as quantity, sum(oi.line_total_kobo)::bigint as revenue_kobo
        from public.order_items oi join cur on cur.id = oi.order_id
        group by oi.name order by 2 desc limit 5
      ) t
    ),
    'by_restaurant', (
      select coalesce(jsonb_agg(t order by t.revenue_kobo desc), '[]'::jsonb)
      from (
        select r.name, count(cur.id)::int as orders, coalesce(sum(cur.total_kobo), 0)::bigint as revenue_kobo
        from public.restaurants r left join cur on cur.restaurant_id = r.id
        group by r.name
      ) t
    ),
    'status_counts', (
      select coalesce(jsonb_object_agg(status, n), '{}'::jsonb)
      from (select status, count(*) as n from public.orders where created_at >= v_since group by status) s
    )
  ) into v_result;

  return v_result;
end;
$$;

revoke execute on function public.admin_dashboard(int) from public, anon;
grant execute on function public.admin_dashboard(int) to authenticated;
