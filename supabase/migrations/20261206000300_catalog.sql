-- Catalog: restaurants, categories, menu items and their add-on options.
-- All money is integer kobo (1 NGN = 100 kobo).

create table public.restaurants (
  id            uuid primary key default gen_random_uuid(),
  slug          text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name          text not null,
  description   text,
  address       text not null,
  image_url     text,
  latitude      double precision,
  longitude     double precision,
  currency      text not null default 'NGN' check (currency in ('NGN', 'GHS', 'ZAR', 'KES', 'USD')),
  tax_rate_bps  int not null default 750 check (tax_rate_bps between 0 and 5000), -- 750 = 7.5% VAT
  is_active     boolean not null default true,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create table public.menu_categories (
  id             uuid primary key default gen_random_uuid(),
  restaurant_id  uuid not null references public.restaurants (id) on delete cascade,
  name           text not null,
  sort_order     int not null default 0,
  unique (restaurant_id, name)
);

create table public.menu_items (
  id             uuid primary key default gen_random_uuid(),
  restaurant_id  uuid not null references public.restaurants (id) on delete cascade,
  category_id    uuid references public.menu_categories (id) on delete set null,
  slug           text not null check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name           text not null,
  description    text,
  image_url      text,
  price_kobo     int not null check (price_kobo >= 0),
  rating         numeric(2, 1) not null default 0 check (rating between 0 and 5),
  review_count   int not null default 0 check (review_count >= 0),
  tags           text[] not null default '{}',
  nutrition      jsonb not null default '{}'::jsonb,  -- {"kcal":400,"grams":510,"protein":30,"carbs":56,"fat":24}
  ingredients    text[] not null default '{}',
  is_available   boolean not null default true,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  unique (restaurant_id, slug)
);

create table public.menu_item_options (
  id            uuid primary key default gen_random_uuid(),
  menu_item_id  uuid not null references public.menu_items (id) on delete cascade,
  name          text not null,
  price_kobo    int not null default 0 check (price_kobo >= 0),
  is_available  boolean not null default true,
  sort_order    int not null default 0
);

create index menu_categories_restaurant_idx on public.menu_categories (restaurant_id, sort_order);
create index menu_items_restaurant_idx on public.menu_items (restaurant_id);
create index menu_items_category_idx on public.menu_items (category_id);
create index menu_items_tags_idx on public.menu_items using gin (tags);
create index menu_item_options_item_idx on public.menu_item_options (menu_item_id);

create trigger restaurants_set_updated_at
  before update on public.restaurants
  for each row execute function public.set_updated_at();
create trigger menu_items_set_updated_at
  before update on public.menu_items
  for each row execute function public.set_updated_at();

-- RLS: anyone can browse active catalog; only admins write.
alter table public.restaurants enable row level security;
alter table public.menu_categories enable row level security;
alter table public.menu_items enable row level security;
alter table public.menu_item_options enable row level security;

create policy "Public reads active restaurants"
  on public.restaurants for select to anon, authenticated
  using (is_active or public.is_admin());

create policy "Public reads categories"
  on public.menu_categories for select to anon, authenticated
  using (true);

create policy "Public reads menu items"
  on public.menu_items for select to anon, authenticated
  using (true);

create policy "Public reads options"
  on public.menu_item_options for select to anon, authenticated
  using (true);

create policy "Admins manage restaurants"
  on public.restaurants for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy "Admins manage categories"
  on public.menu_categories for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy "Admins manage menu items"
  on public.menu_items for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy "Admins manage options"
  on public.menu_item_options for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
