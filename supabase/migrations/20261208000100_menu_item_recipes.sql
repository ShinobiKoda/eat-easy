-- Recipe details for menu items, sourced from TheMealDB: the cuisine a dish comes from,
-- its cooking method as ordered steps, and a link back to the original recipe.
-- `ingredients` (already present) now holds measured lines such as "3/4 cup soy sauce".

alter table public.menu_items
  add column cuisine    text,
  add column method     text[] not null default '{}',
  add column source_url text;
