-- Favorites table: users can bookmark kitchens (restaurants) and dishes (menu items).

create table public.favorites (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  restaurant_id uuid references public.restaurants (id) on delete cascade,
  menu_item_id uuid references public.menu_items (id) on delete cascade,
  created_at timestamptz not null default now(),
  constraint favorites_single_target check (
    (restaurant_id is not null)::int + (menu_item_id is not null)::int = 1
  )
);

create unique index favorites_user_restaurant_uidx
  on public.favorites (user_id, restaurant_id)
  where restaurant_id is not null;

create unique index favorites_user_menu_item_uidx
  on public.favorites (user_id, menu_item_id)
  where menu_item_id is not null;

create index favorites_user_created_idx
  on public.favorites (user_id, created_at desc);

alter table public.favorites enable row level security;

create policy "Users manage own favorites"
  on public.favorites for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

