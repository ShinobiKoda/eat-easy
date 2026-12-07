-- Phase 4: Verified dish reviews + collaborative Realtime group ordering.

-- ── 1. Verified Dish Reviews ────────────────────────────────────────────────
alter table public.menu_items
  add column seed_rating numeric(2,1) not null default 0,
  add column seed_review_count int not null default 0;

update public.menu_items
set seed_rating = rating,
    seed_review_count = review_count;

create table public.dish_reviews (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references public.profiles (id) on delete cascade,
  menu_item_id  uuid not null references public.menu_items (id) on delete cascade,
  order_id      uuid not null references public.orders (id) on delete cascade,
  reviewer_name text not null check (char_length(trim(reviewer_name)) between 1 and 60),
  rating        smallint not null check (rating between 1 and 5),
  comment       text check (comment is null or char_length(comment) <= 400),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  unique (user_id, menu_item_id)
);

create index dish_reviews_item_created_idx on public.dish_reviews (menu_item_id, created_at desc);
create index dish_reviews_user_item_idx on public.dish_reviews (user_id, menu_item_id);

create trigger dish_reviews_set_updated_at
  before update on public.dish_reviews
  for each row execute function public.set_updated_at();

create or replace function public.recompute_menu_item_rating()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_item_id uuid := coalesce(new.menu_item_id, old.menu_item_id);
  v_seed_rating numeric;
  v_seed_count int;
  v_verified_sum numeric;
  v_verified_count int;
  v_total_count int;
  v_new_rating numeric(2,1);
begin
  select seed_rating, seed_review_count
  into v_seed_rating, v_seed_count
  from public.menu_items
  where id = v_item_id;

  if not found then
    return null;
  end if;

  select coalesce(sum(rating), 0), count(*)::int
  into v_verified_sum, v_verified_count
  from public.dish_reviews
  where menu_item_id = v_item_id;

  v_total_count := greatest(0, v_seed_count) + v_verified_count;
  if v_total_count = 0 then
    v_new_rating := 0;
  else
    v_new_rating := round(((v_seed_rating * greatest(0, v_seed_count)) + v_verified_sum) / v_total_count, 1);
  end if;

  update public.menu_items
  set rating = v_new_rating,
      review_count = v_total_count
  where id = v_item_id;

  return null;
end;
$$;

create trigger dish_reviews_recompute_rating
  after insert or update or delete on public.dish_reviews
  for each row execute function public.recompute_menu_item_rating();

alter table public.dish_reviews enable row level security;

create policy "Anyone reads dish reviews"
  on public.dish_reviews for select to anon, authenticated
  using (true);

create policy "Users delete own dish reviews"
  on public.dish_reviews for delete to authenticated
  using (user_id = (select auth.uid()));

revoke insert, update on public.dish_reviews from anon, authenticated;

create or replace function public.upsert_dish_review(
  p_menu_item_id uuid,
  p_rating int,
  p_comment text default null
)
returns public.dish_reviews
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_order_id uuid;
  v_name text;
  v_clean_comment text;
  v_row public.dish_reviews;
begin
  if v_uid is null then
    raise exception 'Please log in to review dishes' using errcode = '42501';
  end if;

  if p_rating < 1 or p_rating > 5 then
    raise exception 'Rating must be between 1 and 5' using errcode = 'P0001';
  end if;

  v_clean_comment := nullif(trim(coalesce(p_comment, '')), '');
  if v_clean_comment is not null and char_length(v_clean_comment) > 400 then
    raise exception 'Review comment must be 400 characters or fewer' using errcode = 'P0001';
  end if;

  select o.id into v_order_id
  from public.orders o
  join public.order_items oi on oi.order_id = o.id
  where o.user_id = v_uid
    and o.status = 'completed'
    and oi.menu_item_id = p_menu_item_id
  order by o.created_at desc
  limit 1;

  if v_order_id is null then
    raise exception 'You can only review dishes from your completed orders'
      using errcode = 'P0001';
  end if;

  select coalesce(nullif(split_part(trim(coalesce(full_name, '')), ' ', 1), ''), 'Customer')
  into v_name
  from public.profiles
  where id = v_uid;

  insert into public.dish_reviews (user_id, menu_item_id, order_id, reviewer_name, rating, comment)
  values (v_uid, p_menu_item_id, v_order_id, coalesce(v_name, 'Customer'), p_rating::smallint, v_clean_comment)
  on conflict (user_id, menu_item_id) do update
    set rating = excluded.rating,
        comment = excluded.comment,
        order_id = excluded.order_id,
        reviewer_name = excluded.reviewer_name
  returning * into v_row;

  return v_row;
end;
$$;

revoke execute on function public.upsert_dish_review(uuid, int, text) from public, anon;
grant execute on function public.upsert_dish_review(uuid, int, text) to authenticated;

-- ── 2. Collaborative Realtime Group Ordering ────────────────────────────────
create table public.group_sessions (
  id            uuid primary key default gen_random_uuid(),
  code          text not null unique,
  host_user_id  uuid not null references public.profiles (id) on delete cascade,
  restaurant_id uuid not null references public.restaurants (id) on delete cascade,
  title         text not null check (char_length(trim(title)) between 1 and 80),
  status        text not null default 'open' check (status in ('open', 'locked', 'checked_out', 'cancelled')),
  expires_at    timestamptz not null default (now() + interval '4 hours'),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create index group_sessions_host_idx on public.group_sessions (host_user_id, created_at desc);

create trigger group_sessions_set_updated_at
  before update on public.group_sessions
  for each row execute function public.set_updated_at();

create table public.group_session_members (
  session_id   uuid not null references public.group_sessions (id) on delete cascade,
  user_id      uuid not null references public.profiles (id) on delete cascade,
  display_name text not null check (char_length(trim(display_name)) between 1 and 60),
  joined_at    timestamptz not null default now(),
  primary key (session_id, user_id)
);

create table public.group_session_items (
  id           uuid primary key default gen_random_uuid(),
  session_id   uuid not null references public.group_sessions (id) on delete cascade,
  user_id      uuid not null references public.profiles (id) on delete cascade,
  member_name  text not null check (char_length(trim(member_name)) between 1 and 60),
  menu_item_id uuid not null references public.menu_items (id) on delete cascade,
  quantity     int not null check (quantity between 1 and 20),
  option_ids   uuid[] not null default '{}' check (cardinality(option_ids) <= 20),
  note         text check (note is null or char_length(note) <= 120),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create index group_session_items_session_idx on public.group_session_items (session_id, created_at asc);

create trigger group_session_items_set_updated_at
  before update on public.group_session_items
  for each row execute function public.set_updated_at();

create or replace function public.is_group_member(p_session_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.group_sessions gs
    where gs.id = p_session_id and gs.host_user_id = auth.uid()
  ) or exists (
    select 1 from public.group_session_members gm
    where gm.session_id = p_session_id and gm.user_id = auth.uid()
  );
$$;

create or replace function public.create_group_session(
  p_restaurant_id uuid,
  p_title text default null
)
returns public.group_sessions
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_restaurant public.restaurants;
  v_active_count int;
  v_host_name text;
  v_clean_title text;
  v_session public.group_sessions;
begin
  if v_uid is null then
    raise exception 'Please log in to start a group order' using errcode = '42501';
  end if;

  select * into v_restaurant
  from public.restaurants
  where id = p_restaurant_id and is_active;

  if not found then
    raise exception 'Kitchen not found' using errcode = 'P0001';
  end if;

  select count(*)::int into v_active_count
  from public.group_sessions
  where host_user_id = v_uid
    and status in ('open', 'locked')
    and expires_at > now();

  if v_active_count >= 5 then
    raise exception 'You can keep up to 5 active group orders open at once'
      using errcode = 'P0001';
  end if;

  select coalesce(nullif(trim(coalesce(full_name, '')), ''), 'Host')
  into v_host_name
  from public.profiles
  where id = v_uid;

  v_clean_title := coalesce(nullif(trim(coalesce(p_title, '')), ''), v_restaurant.name || ' Group Order');
  if char_length(v_clean_title) > 80 then
    v_clean_title := left(v_clean_title, 80);
  end if;

  insert into public.group_sessions (code, host_user_id, restaurant_id, title)
  values (public.random_code(8), v_uid, p_restaurant_id, v_clean_title)
  returning * into v_session;

  insert into public.group_session_members (session_id, user_id, display_name)
  values (v_session.id, v_uid, left(v_host_name, 60));

  return v_session;
end;
$$;

revoke execute on function public.create_group_session(uuid, text) from public, anon;
grant execute on function public.create_group_session(uuid, text) to authenticated;

create or replace function public.join_group_session(p_code text)
returns public.group_sessions
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_session public.group_sessions;
  v_already boolean;
  v_member_count int;
  v_name text;
begin
  if v_uid is null then
    raise exception 'Please log in to join this group order' using errcode = '42501';
  end if;

  select * into v_session
  from public.group_sessions
  where code = upper(trim(coalesce(p_code, '')));

  if not found or v_session.status = 'cancelled' then
    raise exception 'Group order not found' using errcode = 'P0001';
  end if;

  select exists (
    select 1 from public.group_session_members
    where session_id = v_session.id and user_id = v_uid
  ) or v_session.host_user_id = v_uid
  into v_already;

  if not v_already then
    if v_session.expires_at <= now() then
      raise exception 'This group order link has expired' using errcode = 'P0001';
    end if;
    if v_session.status <> 'open' then
      raise exception 'This group order is no longer accepting new members' using errcode = 'P0001';
    end if;

    select count(*)::int into v_member_count
    from public.group_session_members
    where session_id = v_session.id;

    if v_member_count >= 25 then
      raise exception 'This group order is full' using errcode = 'P0001';
    end if;

    select coalesce(nullif(trim(coalesce(full_name, '')), ''), 'Guest')
    into v_name
    from public.profiles
    where id = v_uid;

    insert into public.group_session_members (session_id, user_id, display_name)
    values (v_session.id, v_uid, left(coalesce(v_name, 'Guest'), 60))
    on conflict (session_id, user_id) do nothing;
  end if;

  return v_session;
end;
$$;

revoke execute on function public.join_group_session(text) from public, anon;
grant execute on function public.join_group_session(text) to authenticated;

alter table public.group_sessions enable row level security;
alter table public.group_session_members enable row level security;
alter table public.group_session_items enable row level security;

create policy "Group members read sessions"
  on public.group_sessions for select to authenticated
  using (public.is_group_member(id));

create policy "Host updates own group sessions"
  on public.group_sessions for update to authenticated
  using (host_user_id = (select auth.uid()))
  with check (host_user_id = (select auth.uid()));

revoke insert, delete on public.group_sessions from anon, authenticated;

create policy "Group members read member list"
  on public.group_session_members for select to authenticated
  using (public.is_group_member(session_id));

revoke insert, update, delete on public.group_session_members from anon, authenticated;

create policy "Group members read session items"
  on public.group_session_items for select to authenticated
  using (public.is_group_member(session_id));

create policy "Group members add items to open sessions"
  on public.group_session_items for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and public.is_group_member(session_id)
    and exists (
      select 1 from public.group_sessions gs
      where gs.id = session_id and gs.status = 'open' and gs.expires_at > now()
    )
  );

create policy "Members update own items or host updates any"
  on public.group_session_items for update to authenticated
  using (
    (
      user_id = (select auth.uid())
      and exists (
        select 1 from public.group_sessions gs
        where gs.id = session_id and gs.status = 'open' and gs.expires_at > now()
      )
    ) or exists (
      select 1 from public.group_sessions gs
      where gs.id = session_id and gs.host_user_id = (select auth.uid())
    )
  )
  with check (
    (
      user_id = (select auth.uid())
      and exists (
        select 1 from public.group_sessions gs
        where gs.id = session_id and gs.status = 'open' and gs.expires_at > now()
      )
    ) or exists (
      select 1 from public.group_sessions gs
      where gs.id = session_id and gs.host_user_id = (select auth.uid())
    )
  );

create policy "Members remove own items or host removes any"
  on public.group_session_items for delete to authenticated
  using (
    (
      user_id = (select auth.uid())
      and exists (
        select 1 from public.group_sessions gs
        where gs.id = session_id and gs.status = 'open' and gs.expires_at > now()
      )
    ) or exists (
      select 1 from public.group_sessions gs
      where gs.id = session_id and gs.host_user_id = (select auth.uid())
    )
  );

alter publication supabase_realtime add table public.group_sessions, public.group_session_members, public.group_session_items;

