-- Shared fixed-window rate limiter for server code (see src/lib/rate-limit.ts).
-- One row per key ("auth.login:ip:1.2.3.4"); the counter resets when its window ends.
-- Only the service role can touch it: clients get no table access and cannot call the function.

create table public.rate_limits (
  key          text primary key,
  window_start timestamptz not null default now(),
  hits         integer not null default 1
);

alter table public.rate_limits enable row level security;
revoke all on public.rate_limits from public, anon, authenticated;

-- Records one hit and reports whether it is within the limit. The upsert takes a row
-- lock, so concurrent hits on the same key are counted exactly.
create function public.rate_limit_hit(p_key text, p_limit integer, p_window_seconds integer)
returns table (allowed boolean, remaining integer, reset_at timestamptz)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_window interval := make_interval(secs => p_window_seconds);
  v_hits   integer;
  v_start  timestamptz;
begin
  if p_limit < 1 or p_window_seconds < 1 then
    raise exception 'rate_limit_hit: limit and window must be positive';
  end if;

  insert into public.rate_limits as r (key, window_start, hits)
  values (p_key, now(), 1)
  on conflict (key) do update set
    hits         = case when r.window_start + v_window <= now() then 1 else r.hits + 1 end,
    window_start = case when r.window_start + v_window <= now() then now() else r.window_start end
  returning r.hits, r.window_start into v_hits, v_start;

  -- Occasionally sweep keys that have been idle for a day so the table stays small.
  if random() < 0.01 then
    delete from public.rate_limits where window_start < now() - interval '1 day';
  end if;

  return query select v_hits <= p_limit, greatest(p_limit - v_hits, 0), v_start + v_window;
end;
$$;

revoke execute on function public.rate_limit_hit(text, integer, integer) from public, anon, authenticated;
grant execute on function public.rate_limit_hit(text, integer, integer) to service_role;
