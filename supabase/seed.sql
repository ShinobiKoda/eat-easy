-- Development seed data. Generated from the legacy menu (legacy/src/data history) by a one-off script.
-- Prices are NGN in kobo. Runs on `supabase db reset`.

insert into public.restaurants (slug, name, description, address, image_url, latitude, longitude) values ('gram-bistro', 'Gram Bistro', 'Welcome to Gram Bistro. Find your flavour and browse our menu.', '12 Admiralty Way, Lekki Phase 1, Lagos', '/images/gram.svg', 6.4474, 3.4723);
insert into public.menu_categories (restaurant_id, name, sort_order) select id, 'Eat', 1 from public.restaurants where slug = 'gram-bistro';
insert into public.menu_categories (restaurant_id, name, sort_order) select id, 'Drink', 2 from public.restaurants where slug = 'gram-bistro';
insert into public.menu_categories (restaurant_id, name, sort_order) select id, 'Dessert', 3 from public.restaurants where slug = 'gram-bistro';
with r as (select id from public.restaurants where slug = 'gram-bistro'), c as (select mc.id from public.menu_categories mc join r on mc.restaurant_id = r.id where mc.name = 'Eat'), i as (
  insert into public.menu_items (restaurant_id, category_id, slug, name, description, image_url, price_kobo, rating, review_count, tags, nutrition, ingredients)
  select r.id, c.id, 'avocado-and-egg-toast', 'Avocado and Egg Toast', 'Crispy toast topped with creamy avocado and perfectly poached eggs', 'https://images.unsplash.com/photo-1541519227354-08fa5d50c44d?w=400&h=300&fit=crop', 1040000, 4.9, 120, array['Most Popular', 'Breakfast', 'Healthy']::text[], '{"kcal":400,"grams":510,"protein":30,"carbs":56,"fat":24}'::jsonb, array['Vegetables', 'Protein', 'Spices']::text[]
  from r, c returning id
)
insert into public.menu_item_options (menu_item_id, name, price_kobo, sort_order) select i.id, v.name, v.price, v.sort from i, (values ('Extra egg', 420000, 0), ('Add cheese', 280000, 1), ('Extra sauce', 150000, 2)) as v(name, price, sort);
with r as (select id from public.restaurants where slug = 'gram-bistro'), c as (select mc.id from public.menu_categories mc join r on mc.restaurant_id = r.id where mc.name = 'Eat'), i as (
  insert into public.menu_items (restaurant_id, category_id, slug, name, description, image_url, price_kobo, rating, review_count, tags, nutrition, ingredients)
  select r.id, c.id, 'avocado-chicken-salad', 'Avocado Chicken Salad', null, 'https://images.unsplash.com/photo-1546793665-c74683f339c1?w=400&h=300&fit=crop', 1250000, 4.8, 98, array['Salad', 'Chicken', 'Most Popular', 'Lunch']::text[], '{"kcal":400,"grams":510,"protein":30,"carbs":56,"fat":24}'::jsonb, array['Vegetables', 'Protein', 'Spices']::text[]
  from r, c returning id
)
insert into public.menu_item_options (menu_item_id, name, price_kobo, sort_order) select i.id, v.name, v.price, v.sort from i, (values ('Extra portion', 420000, 0), ('Add cheese', 280000, 1), ('Extra sauce', 150000, 2)) as v(name, price, sort);
with r as (select id from public.restaurants where slug = 'gram-bistro'), c as (select mc.id from public.menu_categories mc join r on mc.restaurant_id = r.id where mc.name = 'Eat'), i as (
  insert into public.menu_items (restaurant_id, category_id, slug, name, description, image_url, price_kobo, rating, review_count, tags, nutrition, ingredients)
  select r.id, c.id, 'grilled-chicken-breast', 'Grilled Chicken Breast', null, 'https://images.unsplash.com/photo-1598515214211-89d3c73ae83b?w=400&h=300&fit=crop', 1490000, 4.7, 156, array['Grill', 'Chicken', 'Protein', 'Lunch', 'Dinner']::text[], '{"kcal":400,"grams":510,"protein":30,"carbs":56,"fat":24}'::jsonb, array['Fresh Vegetables', 'Premium Protein', 'Herbs & Spices']::text[]
  from r, c returning id
)
insert into public.menu_item_options (menu_item_id, name, price_kobo, sort_order) select i.id, v.name, v.price, v.sort from i, (values ('Extra portion', 420000, 0), ('Add cheese', 280000, 1), ('Extra sauce', 150000, 2)) as v(name, price, sort);
with r as (select id from public.restaurants where slug = 'gram-bistro'), c as (select mc.id from public.menu_categories mc join r on mc.restaurant_id = r.id where mc.name = 'Eat'), i as (
  insert into public.menu_items (restaurant_id, category_id, slug, name, description, image_url, price_kobo, rating, review_count, tags, nutrition, ingredients)
  select r.id, c.id, 'curry-salmon-fillet', 'Curry Salmon Fillet', null, 'https://images.unsplash.com/photo-1467003909585-2f8a72700288?w=400&h=300&fit=crop', 1850000, 4.9, 87, array['Seafood', 'Grill', 'Premium', 'Dinner']::text[], '{"kcal":400,"grams":510,"protein":30,"carbs":56,"fat":24}'::jsonb, array['Fresh Vegetables', 'Premium Protein', 'Herbs & Spices']::text[]
  from r, c returning id
)
insert into public.menu_item_options (menu_item_id, name, price_kobo, sort_order) select i.id, v.name, v.price, v.sort from i, (values ('Extra portion', 420000, 0), ('Add cheese', 280000, 1), ('Extra sauce', 150000, 2)) as v(name, price, sort);
with r as (select id from public.restaurants where slug = 'gram-bistro'), c as (select mc.id from public.menu_categories mc join r on mc.restaurant_id = r.id where mc.name = 'Eat'), i as (
  insert into public.menu_items (restaurant_id, category_id, slug, name, description, image_url, price_kobo, rating, review_count, tags, nutrition, ingredients)
  select r.id, c.id, 'mac-and-cheese', 'Mac and Cheese', null, 'https://images.unsplash.com/photo-1543339494-b4cd4f7ba686?w=400&h=300&fit=crop', 1120000, 4.6, 234, array['Pasta', 'Comfort Food', 'Lunch', 'Dinner']::text[], '{"kcal":400,"grams":510,"protein":30,"carbs":56,"fat":24}'::jsonb, array['Fresh Vegetables', 'Premium Protein', 'Herbs & Spices']::text[]
  from r, c returning id
)
insert into public.menu_item_options (menu_item_id, name, price_kobo, sort_order) select i.id, v.name, v.price, v.sort from i, (values ('Extra portion', 420000, 0), ('Add cheese', 280000, 1), ('Extra sauce', 150000, 2)) as v(name, price, sort);
with r as (select id from public.restaurants where slug = 'gram-bistro'), c as (select mc.id from public.menu_categories mc join r on mc.restaurant_id = r.id where mc.name = 'Eat'), i as (
  insert into public.menu_items (restaurant_id, category_id, slug, name, description, image_url, price_kobo, rating, review_count, tags, nutrition, ingredients)
  select r.id, c.id, 'power-bowl', 'Power Bowl', null, 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=400&h=300&fit=crop', 1380000, 4.8, 145, array['Vegan', 'Healthy', 'Salad']::text[], '{"kcal":400,"grams":510,"protein":30,"carbs":56,"fat":24}'::jsonb, array['Fresh Vegetables', 'Premium Protein', 'Herbs & Spices']::text[]
  from r, c returning id
)
insert into public.menu_item_options (menu_item_id, name, price_kobo, sort_order) select i.id, v.name, v.price, v.sort from i, (values ('Extra portion', 420000, 0), ('Add cheese', 280000, 1), ('Extra sauce', 150000, 2)) as v(name, price, sort);
with r as (select id from public.restaurants where slug = 'gram-bistro'), c as (select mc.id from public.menu_categories mc join r on mc.restaurant_id = r.id where mc.name = 'Eat'), i as (
  insert into public.menu_items (restaurant_id, category_id, slug, name, description, image_url, price_kobo, rating, review_count, tags, nutrition, ingredients)
  select r.id, c.id, 'vegetable-salad', 'Vegetable Salad', null, 'https://images.unsplash.com/photo-1540420773420-3366772f4999?w=400&h=300&fit=crop', 990000, 4.5, 78, array['Salad', 'Vegan', 'Light', 'Lunch']::text[], '{"kcal":400,"grams":510,"protein":30,"carbs":56,"fat":24}'::jsonb, array['Fresh Vegetables', 'Premium Protein', 'Herbs & Spices']::text[]
  from r, c returning id
)
insert into public.menu_item_options (menu_item_id, name, price_kobo, sort_order) select i.id, v.name, v.price, v.sort from i, (values ('Extra portion', 420000, 0), ('Add cheese', 280000, 1), ('Extra sauce', 150000, 2)) as v(name, price, sort);
with r as (select id from public.restaurants where slug = 'gram-bistro'), c as (select mc.id from public.menu_categories mc join r on mc.restaurant_id = r.id where mc.name = 'Eat'), i as (
  insert into public.menu_items (restaurant_id, category_id, slug, name, description, image_url, price_kobo, rating, review_count, tags, nutrition, ingredients)
  select r.id, c.id, 'margherita-pizza', 'Margherita Pizza', null, 'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=400&h=300&fit=crop', 1550000, 4.9, 312, array['Pizza', 'Most Popular', 'Italian', 'Lunch', 'Dinner']::text[], '{"kcal":400,"grams":510,"protein":30,"carbs":56,"fat":24}'::jsonb, array['Fresh Vegetables', 'Premium Protein', 'Herbs & Spices']::text[]
  from r, c returning id
)
insert into public.menu_item_options (menu_item_id, name, price_kobo, sort_order) select i.id, v.name, v.price, v.sort from i, (values ('Extra portion', 420000, 0), ('Add cheese', 280000, 1), ('Extra sauce', 150000, 2)) as v(name, price, sort);
with r as (select id from public.restaurants where slug = 'gram-bistro'), c as (select mc.id from public.menu_categories mc join r on mc.restaurant_id = r.id where mc.name = 'Eat'), i as (
  insert into public.menu_items (restaurant_id, category_id, slug, name, description, image_url, price_kobo, rating, review_count, tags, nutrition, ingredients)
  select r.id, c.id, 'pepperoni-pizza', 'Pepperoni Pizza', null, 'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=400&h=300&fit=crop', 1690000, 4.8, 289, array['Pizza', 'Spicy', 'Lunch', 'Dinner']::text[], '{"kcal":400,"grams":510,"protein":30,"carbs":56,"fat":24}'::jsonb, array['Fresh Vegetables', 'Premium Protein', 'Herbs & Spices']::text[]
  from r, c returning id
)
insert into public.menu_item_options (menu_item_id, name, price_kobo, sort_order) select i.id, v.name, v.price, v.sort from i, (values ('Extra portion', 420000, 0), ('Add cheese', 280000, 1), ('Extra sauce', 150000, 2)) as v(name, price, sort);
with r as (select id from public.restaurants where slug = 'gram-bistro'), c as (select mc.id from public.menu_categories mc join r on mc.restaurant_id = r.id where mc.name = 'Eat'), i as (
  insert into public.menu_items (restaurant_id, category_id, slug, name, description, image_url, price_kobo, rating, review_count, tags, nutrition, ingredients)
  select r.id, c.id, 'spaghetti-carbonara', 'Spaghetti Carbonara', null, 'https://images.unsplash.com/photo-1621996346565-e3dbc646d9a9?w=400&h=300&fit=crop', 1450000, 4.7, 198, array['Pasta', 'Italian', 'Creamy', 'Dinner', 'Lunch']::text[], '{"kcal":400,"grams":510,"protein":30,"carbs":56,"fat":24}'::jsonb, array['Fresh Vegetables', 'Premium Protein', 'Herbs & Spices']::text[]
  from r, c returning id
)
insert into public.menu_item_options (menu_item_id, name, price_kobo, sort_order) select i.id, v.name, v.price, v.sort from i, (values ('Extra portion', 420000, 0), ('Add cheese', 280000, 1), ('Extra sauce', 150000, 2)) as v(name, price, sort);
with r as (select id from public.restaurants where slug = 'gram-bistro'), c as (select mc.id from public.menu_categories mc join r on mc.restaurant_id = r.id where mc.name = 'Eat'), i as (
  insert into public.menu_items (restaurant_id, category_id, slug, name, description, image_url, price_kobo, rating, review_count, tags, nutrition, ingredients)
  select r.id, c.id, 'classic-burger', 'Classic Burger', null, 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=400&h=300&fit=crop', 1390000, 3.8, 267, array['Burger', 'Most Popular', 'Lunch', 'Dinner']::text[], '{"kcal":400,"grams":510,"protein":30,"carbs":56,"fat":24}'::jsonb, array['Fresh Vegetables', 'Premium Protein', 'Herbs & Spices']::text[]
  from r, c returning id
)
insert into public.menu_item_options (menu_item_id, name, price_kobo, sort_order) select i.id, v.name, v.price, v.sort from i, (values ('Extra portion', 420000, 0), ('Add cheese', 280000, 1), ('Extra sauce', 150000, 2)) as v(name, price, sort);
with r as (select id from public.restaurants where slug = 'gram-bistro'), c as (select mc.id from public.menu_categories mc join r on mc.restaurant_id = r.id where mc.name = 'Eat'), i as (
  insert into public.menu_items (restaurant_id, category_id, slug, name, description, image_url, price_kobo, rating, review_count, tags, nutrition, ingredients)
  select r.id, c.id, 'tomato-basil-soup', 'Tomato Basil Soup', null, 'https://images.unsplash.com/photo-1547592166-23ac45744acd?w=400&h=300&fit=crop', 750000, 2.9, 89, array['Soup', 'Vegan', 'Comfort', 'Lunch', 'Dinner']::text[], '{"kcal":400,"grams":510,"protein":30,"carbs":56,"fat":24}'::jsonb, array['Fresh Vegetables', 'Premium Protein', 'Herbs & Spices']::text[]
  from r, c returning id
)
insert into public.menu_item_options (menu_item_id, name, price_kobo, sort_order) select i.id, v.name, v.price, v.sort from i, (values ('Extra portion', 420000, 0), ('Add cheese', 280000, 1), ('Extra sauce', 150000, 2)) as v(name, price, sort);
with r as (select id from public.restaurants where slug = 'gram-bistro'), c as (select mc.id from public.menu_categories mc join r on mc.restaurant_id = r.id where mc.name = 'Eat'), i as (
  insert into public.menu_items (restaurant_id, category_id, slug, name, description, image_url, price_kobo, rating, review_count, tags, nutrition, ingredients)
  select r.id, c.id, 'ribeye-steak', 'Ribeye Steak', null, 'https://images.unsplash.com/photo-1600891964092-4316c288032e?w=400&h=300&fit=crop', 2490000, 4.2, 156, array['Grill', 'Premium', 'Steak', 'Dinner']::text[], '{"kcal":400,"grams":510,"protein":30,"carbs":56,"fat":24}'::jsonb, array['Fresh Vegetables', 'Premium Protein', 'Herbs & Spices']::text[]
  from r, c returning id
)
insert into public.menu_item_options (menu_item_id, name, price_kobo, sort_order) select i.id, v.name, v.price, v.sort from i, (values ('Extra portion', 420000, 0), ('Add cheese', 280000, 1), ('Extra sauce', 150000, 2)) as v(name, price, sort);
with r as (select id from public.restaurants where slug = 'gram-bistro'), c as (select mc.id from public.menu_categories mc join r on mc.restaurant_id = r.id where mc.name = 'Eat'), i as (
  insert into public.menu_items (restaurant_id, category_id, slug, name, description, image_url, price_kobo, rating, review_count, tags, nutrition, ingredients)
  select r.id, c.id, 'club-sandwich', 'Club Sandwich', null, 'https://images.unsplash.com/photo-1528735602780-2552fd46c7af?w=400&h=300&fit=crop', 1150000, 3.5, 134, array['Sandwich', 'Quick', 'Lunch']::text[], '{"kcal":400,"grams":510,"protein":30,"carbs":56,"fat":24}'::jsonb, array['Fresh Vegetables', 'Premium Protein', 'Herbs & Spices']::text[]
  from r, c returning id
)
insert into public.menu_item_options (menu_item_id, name, price_kobo, sort_order) select i.id, v.name, v.price, v.sort from i, (values ('Extra portion', 420000, 0), ('Add cheese', 280000, 1), ('Extra sauce', 150000, 2)) as v(name, price, sort);
with r as (select id from public.restaurants where slug = 'gram-bistro'), c as (select mc.id from public.menu_categories mc join r on mc.restaurant_id = r.id where mc.name = 'Eat'), i as (
  insert into public.menu_items (restaurant_id, category_id, slug, name, description, image_url, price_kobo, rating, review_count, tags, nutrition, ingredients)
  select r.id, c.id, 'spanish-omelette', 'Spanish Omelette', null, 'https://images.unsplash.com/photo-1525351484163-7529414344d8?w=400&h=300&fit=crop', 980000, 3.2, 98, array['Breakfast', 'Eggs']::text[], '{"kcal":400,"grams":510,"protein":30,"carbs":56,"fat":24}'::jsonb, array['Fresh Vegetables', 'Premium Protein', 'Herbs & Spices']::text[]
  from r, c returning id
)
insert into public.menu_item_options (menu_item_id, name, price_kobo, sort_order) select i.id, v.name, v.price, v.sort from i, (values ('Extra portion', 420000, 0), ('Add cheese', 280000, 1), ('Extra sauce', 150000, 2)) as v(name, price, sort);
with r as (select id from public.restaurants where slug = 'gram-bistro'), c as (select mc.id from public.menu_categories mc join r on mc.restaurant_id = r.id where mc.name = 'Eat'), i as (
  insert into public.menu_items (restaurant_id, category_id, slug, name, description, image_url, price_kobo, rating, review_count, tags, nutrition, ingredients)
  select r.id, c.id, 'beef-tacos', 'Beef Tacos', null, 'https://images.unsplash.com/photo-1565299585323-38d6b0865b47?w=400&h=300&fit=crop', 1290000, 3.9, 178, array['Mexican', 'Spicy', 'Lunch', 'Dinner']::text[], '{"kcal":400,"grams":510,"protein":30,"carbs":56,"fat":24}'::jsonb, array['Fresh Vegetables', 'Premium Protein', 'Herbs & Spices']::text[]
  from r, c returning id
)
insert into public.menu_item_options (menu_item_id, name, price_kobo, sort_order) select i.id, v.name, v.price, v.sort from i, (values ('Extra portion', 420000, 0), ('Add cheese', 280000, 1), ('Extra sauce', 150000, 2)) as v(name, price, sort);
with r as (select id from public.restaurants where slug = 'gram-bistro'), c as (select mc.id from public.menu_categories mc join r on mc.restaurant_id = r.id where mc.name = 'Eat'), i as (
  insert into public.menu_items (restaurant_id, category_id, slug, name, description, image_url, price_kobo, rating, review_count, tags, nutrition, ingredients)
  select r.id, c.id, 'fried-rice-bowl', 'Fried Rice Bowl', null, 'https://images.unsplash.com/photo-1512058564366-18510be2db19?w=400&h=300&fit=crop', 1050000, 3, 112, array['Asian', 'Rice', 'Lunch', 'Dinner']::text[], '{"kcal":400,"grams":510,"protein":30,"carbs":56,"fat":24}'::jsonb, array['Fresh Vegetables', 'Premium Protein', 'Herbs & Spices']::text[]
  from r, c returning id
)
insert into public.menu_item_options (menu_item_id, name, price_kobo, sort_order) select i.id, v.name, v.price, v.sort from i, (values ('Extra portion', 420000, 0), ('Add cheese', 280000, 1), ('Extra sauce', 150000, 2)) as v(name, price, sort);
with r as (select id from public.restaurants where slug = 'gram-bistro'), c as (select mc.id from public.menu_categories mc join r on mc.restaurant_id = r.id where mc.name = 'Eat'), i as (
  insert into public.menu_items (restaurant_id, category_id, slug, name, description, image_url, price_kobo, rating, review_count, tags, nutrition, ingredients)
  select r.id, c.id, 'buffalo-wings', 'Buffalo Wings', null, 'https://images.unsplash.com/photo-1527477396000-e27163b481c2?w=400&h=300&fit=crop', 1350000, 4.1, 203, array['Chicken', 'Spicy', 'Most Popular', 'Dinner', 'Lunch']::text[], '{"kcal":400,"grams":510,"protein":30,"carbs":56,"fat":24}'::jsonb, array['Fresh Vegetables', 'Premium Protein', 'Herbs & Spices']::text[]
  from r, c returning id
)
insert into public.menu_item_options (menu_item_id, name, price_kobo, sort_order) select i.id, v.name, v.price, v.sort from i, (values ('Extra portion', 420000, 0), ('Add cheese', 280000, 1), ('Extra sauce', 150000, 2)) as v(name, price, sort);
with r as (select id from public.restaurants where slug = 'gram-bistro'), c as (select mc.id from public.menu_categories mc join r on mc.restaurant_id = r.id where mc.name = 'Eat'), i as (
  insert into public.menu_items (restaurant_id, category_id, slug, name, description, image_url, price_kobo, rating, review_count, tags, nutrition, ingredients)
  select r.id, c.id, 'bbq-ribs', 'BBQ Ribs', null, 'https://images.unsplash.com/photo-1544025162-d76694265947?w=400&h=300&fit=crop', 2250000, 4.6, 145, array['Grill', 'BBQ', 'Premium', 'Dinner']::text[], '{"kcal":400,"grams":510,"protein":30,"carbs":56,"fat":24}'::jsonb, array['Fresh Vegetables', 'Premium Protein', 'Herbs & Spices']::text[]
  from r, c returning id
)
insert into public.menu_item_options (menu_item_id, name, price_kobo, sort_order) select i.id, v.name, v.price, v.sort from i, (values ('Extra portion', 420000, 0), ('Add cheese', 280000, 1), ('Extra sauce', 150000, 2)) as v(name, price, sort);
with r as (select id from public.restaurants where slug = 'gram-bistro'), c as (select mc.id from public.menu_categories mc join r on mc.restaurant_id = r.id where mc.name = 'Eat'), i as (
  insert into public.menu_items (restaurant_id, category_id, slug, name, description, image_url, price_kobo, rating, review_count, tags, nutrition, ingredients)
  select r.id, c.id, 'caesar-salad', 'Caesar Salad', null, 'https://images.unsplash.com/photo-1540420773420-3366772f4999?w=400&h=300&fit=crop', 1190000, 3.7, 167, array['Salad', 'Classic', 'Lunch']::text[], '{"kcal":400,"grams":510,"protein":30,"carbs":56,"fat":24}'::jsonb, array['Fresh Vegetables', 'Premium Protein', 'Herbs & Spices']::text[]
  from r, c returning id
)
insert into public.menu_item_options (menu_item_id, name, price_kobo, sort_order) select i.id, v.name, v.price, v.sort from i, (values ('Extra portion', 420000, 0), ('Add cheese', 280000, 1), ('Extra sauce', 150000, 2)) as v(name, price, sort);
with r as (select id from public.restaurants where slug = 'gram-bistro'), c as (select mc.id from public.menu_categories mc join r on mc.restaurant_id = r.id where mc.name = 'Eat'), i as (
  insert into public.menu_items (restaurant_id, category_id, slug, name, description, image_url, price_kobo, rating, review_count, tags, nutrition, ingredients)
  select r.id, c.id, 'mushroom-risotto', 'Mushroom Risotto', null, 'https://images.unsplash.com/photo-1512058564366-18510be2db19?w=400&h=300&fit=crop', 1450000, 4.7, 89, array['Italian', 'Creamy', 'Vegan', 'Dinner']::text[], '{"kcal":400,"grams":510,"protein":30,"carbs":56,"fat":24}'::jsonb, array['Fresh Vegetables', 'Premium Protein', 'Herbs & Spices']::text[]
  from r, c returning id
)
insert into public.menu_item_options (menu_item_id, name, price_kobo, sort_order) select i.id, v.name, v.price, v.sort from i, (values ('Extra portion', 420000, 0), ('Add cheese', 280000, 1), ('Extra sauce', 150000, 2)) as v(name, price, sort);
with r as (select id from public.restaurants where slug = 'gram-bistro'), c as (select mc.id from public.menu_categories mc join r on mc.restaurant_id = r.id where mc.name = 'Eat'), i as (
  insert into public.menu_items (restaurant_id, category_id, slug, name, description, image_url, price_kobo, rating, review_count, tags, nutrition, ingredients)
  select r.id, c.id, 'fish-and-chips', 'Fish and Chips', null, 'https://images.unsplash.com/photo-1467003909585-2f8a72700288?w=400&h=300&fit=crop', 1590000, 4.5, 198, array['Seafood', 'British', 'Lunch', 'Dinner']::text[], '{"kcal":400,"grams":510,"protein":30,"carbs":56,"fat":24}'::jsonb, array['Fresh Vegetables', 'Premium Protein', 'Herbs & Spices']::text[]
  from r, c returning id
)
insert into public.menu_item_options (menu_item_id, name, price_kobo, sort_order) select i.id, v.name, v.price, v.sort from i, (values ('Extra portion', 420000, 0), ('Add cheese', 280000, 1), ('Extra sauce', 150000, 2)) as v(name, price, sort);
with r as (select id from public.restaurants where slug = 'gram-bistro'), c as (select mc.id from public.menu_categories mc join r on mc.restaurant_id = r.id where mc.name = 'Eat'), i as (
  insert into public.menu_items (restaurant_id, category_id, slug, name, description, image_url, price_kobo, rating, review_count, tags, nutrition, ingredients)
  select r.id, c.id, 'chicken-tikka', 'Chicken Tikka', null, 'https://images.unsplash.com/photo-1598515214211-89d3c73ae83b?w=400&h=300&fit=crop', 1650000, 4.8, 156, array['Indian', 'Spicy', 'Chicken']::text[], '{"kcal":400,"grams":510,"protein":30,"carbs":56,"fat":24}'::jsonb, array['Fresh Vegetables', 'Premium Protein', 'Herbs & Spices']::text[]
  from r, c returning id
)
insert into public.menu_item_options (menu_item_id, name, price_kobo, sort_order) select i.id, v.name, v.price, v.sort from i, (values ('Extra portion', 420000, 0), ('Add cheese', 280000, 1), ('Extra sauce', 150000, 2)) as v(name, price, sort);
with r as (select id from public.restaurants where slug = 'gram-bistro'), c as (select mc.id from public.menu_categories mc join r on mc.restaurant_id = r.id where mc.name = 'Eat'), i as (
  insert into public.menu_items (restaurant_id, category_id, slug, name, description, image_url, price_kobo, rating, review_count, tags, nutrition, ingredients)
  select r.id, c.id, 'veggie-burger', 'Veggie Burger', null, 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=400&h=300&fit=crop', 1250000, 4.4, 89, array['Vegan', 'Burger']::text[], '{"kcal":400,"grams":510,"protein":30,"carbs":56,"fat":24}'::jsonb, array['Fresh Vegetables', 'Premium Protein', 'Herbs & Spices']::text[]
  from r, c returning id
)
insert into public.menu_item_options (menu_item_id, name, price_kobo, sort_order) select i.id, v.name, v.price, v.sort from i, (values ('Extra portion', 420000, 0), ('Add cheese', 280000, 1), ('Extra sauce', 150000, 2)) as v(name, price, sort);
with r as (select id from public.restaurants where slug = 'gram-bistro'), c as (select mc.id from public.menu_categories mc join r on mc.restaurant_id = r.id where mc.name = 'Eat'), i as (
  insert into public.menu_items (restaurant_id, category_id, slug, name, description, image_url, price_kobo, rating, review_count, tags, nutrition, ingredients)
  select r.id, c.id, 'penne-arrabbiata', 'Penne Arrabbiata', null, 'https://images.unsplash.com/photo-1621996346565-e3dbc646d9a9?w=400&h=300&fit=crop', 1290000, 4.6, 134, array['Pasta', 'Spicy', 'Italian', 'Dinner', 'Lunch']::text[], '{"kcal":400,"grams":510,"protein":30,"carbs":56,"fat":24}'::jsonb, array['Fresh Vegetables', 'Premium Protein', 'Herbs & Spices']::text[]
  from r, c returning id
)
insert into public.menu_item_options (menu_item_id, name, price_kobo, sort_order) select i.id, v.name, v.price, v.sort from i, (values ('Extra portion', 420000, 0), ('Add cheese', 280000, 1), ('Extra sauce', 150000, 2)) as v(name, price, sort);
with r as (select id from public.restaurants where slug = 'gram-bistro'), c as (select mc.id from public.menu_categories mc join r on mc.restaurant_id = r.id where mc.name = 'Eat'), i as (
  insert into public.menu_items (restaurant_id, category_id, slug, name, description, image_url, price_kobo, rating, review_count, tags, nutrition, ingredients)
  select r.id, c.id, 'breakfast-burrito', 'Breakfast Burrito', null, 'https://images.unsplash.com/photo-1565299585323-38d6b0865b47?w=400&h=300&fit=crop', 1150000, 4.7, 178, array['Breakfast', 'Mexican']::text[], '{"kcal":400,"grams":510,"protein":30,"carbs":56,"fat":24}'::jsonb, array['Fresh Vegetables', 'Premium Protein', 'Herbs & Spices']::text[]
  from r, c returning id
)
insert into public.menu_item_options (menu_item_id, name, price_kobo, sort_order) select i.id, v.name, v.price, v.sort from i, (values ('Extra portion', 420000, 0), ('Add cheese', 280000, 1), ('Extra sauce', 150000, 2)) as v(name, price, sort);
with r as (select id from public.restaurants where slug = 'gram-bistro'), c as (select mc.id from public.menu_categories mc join r on mc.restaurant_id = r.id where mc.name = 'Eat'), i as (
  insert into public.menu_items (restaurant_id, category_id, slug, name, description, image_url, price_kobo, rating, review_count, tags, nutrition, ingredients)
  select r.id, c.id, 'minestrone-soup', 'Minestrone Soup', null, 'https://images.unsplash.com/photo-1547592166-23ac45744acd?w=400&h=300&fit=crop', 850000, 4.4, 67, array['Soup', 'Italian', 'Vegan', 'Lunch', 'Dinner']::text[], '{"kcal":400,"grams":510,"protein":30,"carbs":56,"fat":24}'::jsonb, array['Fresh Vegetables', 'Premium Protein', 'Herbs & Spices']::text[]
  from r, c returning id
)
insert into public.menu_item_options (menu_item_id, name, price_kobo, sort_order) select i.id, v.name, v.price, v.sort from i, (values ('Extra portion', 420000, 0), ('Add cheese', 280000, 1), ('Extra sauce', 150000, 2)) as v(name, price, sort);
with r as (select id from public.restaurants where slug = 'gram-bistro'), c as (select mc.id from public.menu_categories mc join r on mc.restaurant_id = r.id where mc.name = 'Eat'), i as (
  insert into public.menu_items (restaurant_id, category_id, slug, name, description, image_url, price_kobo, rating, review_count, tags, nutrition, ingredients)
  select r.id, c.id, 'chicken-quesadilla', 'Chicken Quesadilla', null, 'https://images.unsplash.com/photo-1565299585323-38d6b0865b47?w=400&h=300&fit=crop', 1390000, 4.6, 145, array['Mexican', 'Chicken', 'Lunch', 'Dinner']::text[], '{"kcal":400,"grams":510,"protein":30,"carbs":56,"fat":24}'::jsonb, array['Fresh Vegetables', 'Premium Protein', 'Herbs & Spices']::text[]
  from r, c returning id
)
insert into public.menu_item_options (menu_item_id, name, price_kobo, sort_order) select i.id, v.name, v.price, v.sort from i, (values ('Extra portion', 420000, 0), ('Add cheese', 280000, 1), ('Extra sauce', 150000, 2)) as v(name, price, sort);
with r as (select id from public.restaurants where slug = 'gram-bistro'), c as (select mc.id from public.menu_categories mc join r on mc.restaurant_id = r.id where mc.name = 'Eat'), i as (
  insert into public.menu_items (restaurant_id, category_id, slug, name, description, image_url, price_kobo, rating, review_count, tags, nutrition, ingredients)
  select r.id, c.id, 'greek-salad', 'Greek Salad', null, 'https://images.unsplash.com/photo-1540420773420-3366772f4999?w=400&h=300&fit=crop', 1090000, 4.7, 112, array['Salad', 'Mediterranean', 'Lunch']::text[], '{"kcal":400,"grams":510,"protein":30,"carbs":56,"fat":24}'::jsonb, array['Fresh Vegetables', 'Premium Protein', 'Herbs & Spices']::text[]
  from r, c returning id
)
insert into public.menu_item_options (menu_item_id, name, price_kobo, sort_order) select i.id, v.name, v.price, v.sort from i, (values ('Extra portion', 420000, 0), ('Add cheese', 280000, 1), ('Extra sauce', 150000, 2)) as v(name, price, sort);
with r as (select id from public.restaurants where slug = 'gram-bistro'), c as (select mc.id from public.menu_categories mc join r on mc.restaurant_id = r.id where mc.name = 'Eat'), i as (
  insert into public.menu_items (restaurant_id, category_id, slug, name, description, image_url, price_kobo, rating, review_count, tags, nutrition, ingredients)
  select r.id, c.id, 'lamb-chops', 'Lamb Chops', null, 'https://images.unsplash.com/photo-1544025162-d76694265947?w=400&h=300&fit=crop', 2650000, 4.9, 78, array['Grill', 'Premium', 'Dinner']::text[], '{"kcal":400,"grams":510,"protein":30,"carbs":56,"fat":24}'::jsonb, array['Fresh Vegetables', 'Premium Protein', 'Herbs & Spices']::text[]
  from r, c returning id
)
insert into public.menu_item_options (menu_item_id, name, price_kobo, sort_order) select i.id, v.name, v.price, v.sort from i, (values ('Extra portion', 420000, 0), ('Add cheese', 280000, 1), ('Extra sauce', 150000, 2)) as v(name, price, sort);
with r as (select id from public.restaurants where slug = 'gram-bistro'), c as (select mc.id from public.menu_categories mc join r on mc.restaurant_id = r.id where mc.name = 'Eat'), i as (
  insert into public.menu_items (restaurant_id, category_id, slug, name, description, image_url, price_kobo, rating, review_count, tags, nutrition, ingredients)
  select r.id, c.id, 'pancake-stack', 'Pancake Stack', null, 'https://images.unsplash.com/photo-1562376552-0d160a2f238d?w=400&h=300&fit=crop', 990000, 4.8, 234, array['Breakfast', 'Sweet', 'Most Popular']::text[], '{"kcal":400,"grams":510,"protein":30,"carbs":56,"fat":24}'::jsonb, array['Fresh Vegetables', 'Premium Protein', 'Herbs & Spices']::text[]
  from r, c returning id
)
insert into public.menu_item_options (menu_item_id, name, price_kobo, sort_order) select i.id, v.name, v.price, v.sort from i, (values ('Extra portion', 420000, 0), ('Add cheese', 280000, 1), ('Extra sauce', 150000, 2)) as v(name, price, sort);
with r as (select id from public.restaurants where slug = 'gram-bistro'), c as (select mc.id from public.menu_categories mc join r on mc.restaurant_id = r.id where mc.name = 'Eat'), i as (
  insert into public.menu_items (restaurant_id, category_id, slug, name, description, image_url, price_kobo, rating, review_count, tags, nutrition, ingredients)
  select r.id, c.id, 'shrimp-scampi', 'Shrimp Scampi', null, 'https://images.unsplash.com/photo-1621996346565-e3dbc646d9a9?w=400&h=300&fit=crop', 1890000, 4.7, 89, array['Seafood', 'Pasta', 'Italian', 'Dinner', 'Lunch']::text[], '{"kcal":400,"grams":510,"protein":30,"carbs":56,"fat":24}'::jsonb, array['Fresh Vegetables', 'Premium Protein', 'Herbs & Spices']::text[]
  from r, c returning id
)
insert into public.menu_item_options (menu_item_id, name, price_kobo, sort_order) select i.id, v.name, v.price, v.sort from i, (values ('Extra portion', 420000, 0), ('Add cheese', 280000, 1), ('Extra sauce', 150000, 2)) as v(name, price, sort);
with r as (select id from public.restaurants where slug = 'gram-bistro'), c as (select mc.id from public.menu_categories mc join r on mc.restaurant_id = r.id where mc.name = 'Eat'), i as (
  insert into public.menu_items (restaurant_id, category_id, slug, name, description, image_url, price_kobo, rating, review_count, tags, nutrition, ingredients)
  select r.id, c.id, 'bbq-chicken-pizza', 'BBQ Chicken Pizza', null, 'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=400&h=300&fit=crop', 1750000, 4.8, 178, array['Pizza', 'BBQ', 'Chicken', 'Dinner', 'Lunch']::text[], '{"kcal":400,"grams":510,"protein":30,"carbs":56,"fat":24}'::jsonb, array['Fresh Vegetables', 'Premium Protein', 'Herbs & Spices']::text[]
  from r, c returning id
)
insert into public.menu_item_options (menu_item_id, name, price_kobo, sort_order) select i.id, v.name, v.price, v.sort from i, (values ('Extra portion', 420000, 0), ('Add cheese', 280000, 1), ('Extra sauce', 150000, 2)) as v(name, price, sort);
with r as (select id from public.restaurants where slug = 'gram-bistro'), c as (select mc.id from public.menu_categories mc join r on mc.restaurant_id = r.id where mc.name = 'Drink'), i as (
  insert into public.menu_items (restaurant_id, category_id, slug, name, description, image_url, price_kobo, rating, review_count, tags, nutrition, ingredients)
  select r.id, c.id, 'orange-smoothie', 'Orange Smoothie', 'Fresh orange juice blended with yogurt and honey', 'https://images.unsplash.com/photo-1622597467836-f3285f2131b8?w=400&h=300&fit=crop', 450000, 4.8, 98, array['Smoothie', 'Healthy', 'Refreshing']::text[], '{}'::jsonb, '{}'::text[]
  from r, c returning id
)
select 1 from i;
with r as (select id from public.restaurants where slug = 'gram-bistro'), c as (select mc.id from public.menu_categories mc join r on mc.restaurant_id = r.id where mc.name = 'Drink'), i as (
  insert into public.menu_items (restaurant_id, category_id, slug, name, description, image_url, price_kobo, rating, review_count, tags, nutrition, ingredients)
  select r.id, c.id, 'avocado-shake', 'Avocado Shake', 'Creamy avocado blended with milk and sweetener', 'https://images.unsplash.com/photo-1577805947697-89e18249d767?w=400&h=300&fit=crop', 520000, 3.7, 76, array['Smoothie', 'Healthy', 'Milk Drinks']::text[], '{}'::jsonb, '{}'::text[]
  from r, c returning id
)
select 1 from i;
with r as (select id from public.restaurants where slug = 'gram-bistro'), c as (select mc.id from public.menu_categories mc join r on mc.restaurant_id = r.id where mc.name = 'Drink'), i as (
  insert into public.menu_items (restaurant_id, category_id, slug, name, description, image_url, price_kobo, rating, review_count, tags, nutrition, ingredients)
  select r.id, c.id, 'iced-latte', 'Iced Latte', 'Chilled espresso with cold milk', 'https://images.unsplash.com/photo-1459755486867-b55449bb39ff?w=400&h=300&fit=crop', 380000, 3.6, 210, array['Coffee', 'Cold', 'Milk Drinks']::text[], '{}'::jsonb, '{}'::text[]
  from r, c returning id
)
select 1 from i;
with r as (select id from public.restaurants where slug = 'gram-bistro'), c as (select mc.id from public.menu_categories mc join r on mc.restaurant_id = r.id where mc.name = 'Drink'), i as (
  insert into public.menu_items (restaurant_id, category_id, slug, name, description, image_url, price_kobo, rating, review_count, tags, nutrition, ingredients)
  select r.id, c.id, 'ginger-tea', 'Ginger Tea', 'Warm ginger tea with lemon', 'https://images.unsplash.com/photo-1553909489-cd47e9adbef1?w=400&h=300&fit=crop', 240000, 2.9, 44, array['Tea', 'Healthy']::text[], '{}'::jsonb, '{}'::text[]
  from r, c returning id
)
select 1 from i;
with r as (select id from public.restaurants where slug = 'gram-bistro'), c as (select mc.id from public.menu_categories mc join r on mc.restaurant_id = r.id where mc.name = 'Drink'), i as (
  insert into public.menu_items (restaurant_id, category_id, slug, name, description, image_url, price_kobo, rating, review_count, tags, nutrition, ingredients)
  select r.id, c.id, 'detox-green-juice', 'Detox Green Juice', 'Green vegetables and fruits juice', 'https://images.unsplash.com/photo-1615478503562-ec2d8aa0e24e?w=400&h=300&fit=crop', 600000, 4.2, 63, array['Juice', 'Detox', 'Healthy']::text[], '{}'::jsonb, '{}'::text[]
  from r, c returning id
)
select 1 from i;
with r as (select id from public.restaurants where slug = 'gram-bistro'), c as (select mc.id from public.menu_categories mc join r on mc.restaurant_id = r.id where mc.name = 'Drink'), i as (
  insert into public.menu_items (restaurant_id, category_id, slug, name, description, image_url, price_kobo, rating, review_count, tags, nutrition, ingredients)
  select r.id, c.id, 'berry-blast', 'Berry Blast', 'Mixed berries smoothie', 'https://images.unsplash.com/photo-1551024506-0bccd828d307?w=400&h=300&fit=crop', 590000, 4.9, 150, array['Smoothie', 'Healthy']::text[], '{}'::jsonb, '{}'::text[]
  from r, c returning id
)
select 1 from i;
with r as (select id from public.restaurants where slug = 'gram-bistro'), c as (select mc.id from public.menu_categories mc join r on mc.restaurant_id = r.id where mc.name = 'Drink'), i as (
  insert into public.menu_items (restaurant_id, category_id, slug, name, description, image_url, price_kobo, rating, review_count, tags, nutrition, ingredients)
  select r.id, c.id, 'hot-chocolate', 'Hot Chocolate', 'Rich hot chocolate with marshmallows', 'https://images.unsplash.com/photo-1541167760496-1628856ab772?w=400&h=300&fit=crop', 420000, 4.5, 89, array['Hot', 'Sweet', 'Chocolate', 'Milk Drinks']::text[], '{}'::jsonb, '{}'::text[]
  from r, c returning id
)
select 1 from i;
with r as (select id from public.restaurants where slug = 'gram-bistro'), c as (select mc.id from public.menu_categories mc join r on mc.restaurant_id = r.id where mc.name = 'Drink'), i as (
  insert into public.menu_items (restaurant_id, category_id, slug, name, description, image_url, price_kobo, rating, review_count, tags, nutrition, ingredients)
  select r.id, c.id, 'cappuccino', 'Cappuccino', 'Classic cappuccino with foam', 'https://images.unsplash.com/photo-1510591509098-f4fdc6d0ff04?w=400&h=300&fit=crop', 450000, 3.2, 145, array['Coffee', 'Hot', 'Milk Drinks']::text[], '{}'::jsonb, '{}'::text[]
  from r, c returning id
)
select 1 from i;
with r as (select id from public.restaurants where slug = 'gram-bistro'), c as (select mc.id from public.menu_categories mc join r on mc.restaurant_id = r.id where mc.name = 'Drink'), i as (
  insert into public.menu_items (restaurant_id, category_id, slug, name, description, image_url, price_kobo, rating, review_count, tags, nutrition, ingredients)
  select r.id, c.id, 'mango-smoothie', 'Mango Smoothie', 'Sweet mango blended smoothie', 'https://images.unsplash.com/photo-1622597467836-f3285f2131b8?w=400&h=300&fit=crop', 480000, 3.8, 112, array['Smoothie', 'Tropical']::text[], '{}'::jsonb, '{}'::text[]
  from r, c returning id
)
select 1 from i;
with r as (select id from public.restaurants where slug = 'gram-bistro'), c as (select mc.id from public.menu_categories mc join r on mc.restaurant_id = r.id where mc.name = 'Drink'), i as (
  insert into public.menu_items (restaurant_id, category_id, slug, name, description, image_url, price_kobo, rating, review_count, tags, nutrition, ingredients)
  select r.id, c.id, 'chamomile-tea', 'Chamomile Tea', 'Calming chamomile tea', 'https://images.unsplash.com/photo-1553909489-cd47e9adbef1?w=400&h=300&fit=crop', 220000, 2.8, 67, array['Tea', 'Relaxing']::text[], '{}'::jsonb, '{}'::text[]
  from r, c returning id
)
select 1 from i;
with r as (select id from public.restaurants where slug = 'gram-bistro'), c as (select mc.id from public.menu_categories mc join r on mc.restaurant_id = r.id where mc.name = 'Drink'), i as (
  insert into public.menu_items (restaurant_id, category_id, slug, name, description, image_url, price_kobo, rating, review_count, tags, nutrition, ingredients)
  select r.id, c.id, 'banana-shake', 'Banana Shake', 'Banana blended with milk', 'https://images.unsplash.com/photo-1577805947697-89e18249d767?w=400&h=300&fit=crop', 490000, 3.5, 98, array['Smoothie', 'Healthy', 'Milk Drinks']::text[], '{}'::jsonb, '{}'::text[]
  from r, c returning id
)
select 1 from i;
with r as (select id from public.restaurants where slug = 'gram-bistro'), c as (select mc.id from public.menu_categories mc join r on mc.restaurant_id = r.id where mc.name = 'Drink'), i as (
  insert into public.menu_items (restaurant_id, category_id, slug, name, description, image_url, price_kobo, rating, review_count, tags, nutrition, ingredients)
  select r.id, c.id, 'espresso', 'Espresso', 'Strong espresso shot', 'https://images.unsplash.com/photo-1459755486867-b55449bb39ff?w=400&h=300&fit=crop', 250000, 4, 178, array['Coffee', 'Strong']::text[], '{}'::jsonb, '{}'::text[]
  from r, c returning id
)
select 1 from i;
with r as (select id from public.restaurants where slug = 'gram-bistro'), c as (select mc.id from public.menu_categories mc join r on mc.restaurant_id = r.id where mc.name = 'Drink'), i as (
  insert into public.menu_items (restaurant_id, category_id, slug, name, description, image_url, price_kobo, rating, review_count, tags, nutrition, ingredients)
  select r.id, c.id, 'carrot-juice', 'Carrot Juice', 'Fresh carrot juice', 'https://images.unsplash.com/photo-1615478503562-ec2d8aa0e24e?w=400&h=300&fit=crop', 550000, 3.1, 134, array['Juice', 'Healthy']::text[], '{}'::jsonb, '{}'::text[]
  from r, c returning id
)
select 1 from i;
with r as (select id from public.restaurants where slug = 'gram-bistro'), c as (select mc.id from public.menu_categories mc join r on mc.restaurant_id = r.id where mc.name = 'Drink'), i as (
  insert into public.menu_items (restaurant_id, category_id, slug, name, description, image_url, price_kobo, rating, review_count, tags, nutrition, ingredients)
  select r.id, c.id, 'strawberry-smoothie', 'Strawberry Smoothie', 'Strawberry blended smoothie', 'https://images.unsplash.com/photo-1551024506-0bccd828d307?w=400&h=300&fit=crop', 520000, 4.3, 156, array['Smoothie', 'Sweet']::text[], '{}'::jsonb, '{}'::text[]
  from r, c returning id
)
select 1 from i;
with r as (select id from public.restaurants where slug = 'gram-bistro'), c as (select mc.id from public.menu_categories mc join r on mc.restaurant_id = r.id where mc.name = 'Drink'), i as (
  insert into public.menu_items (restaurant_id, category_id, slug, name, description, image_url, price_kobo, rating, review_count, tags, nutrition, ingredients)
  select r.id, c.id, 'mocha', 'Mocha', 'Coffee with chocolate', 'https://images.unsplash.com/photo-1541167760496-1628856ab772?w=400&h=300&fit=crop', 480000, 4.9, 203, array['Coffee', 'Sweet', 'Chocolate', 'Milk Drinks']::text[], '{}'::jsonb, '{}'::text[]
  from r, c returning id
)
select 1 from i;
with r as (select id from public.restaurants where slug = 'gram-bistro'), c as (select mc.id from public.menu_categories mc join r on mc.restaurant_id = r.id where mc.name = 'Drink'), i as (
  insert into public.menu_items (restaurant_id, category_id, slug, name, description, image_url, price_kobo, rating, review_count, tags, nutrition, ingredients)
  select r.id, c.id, 'americano', 'Americano', 'Espresso with hot water', 'https://images.unsplash.com/photo-1510591509098-f4fdc6d0ff04?w=400&h=300&fit=crop', 320000, 2.9, 89, array['Coffee', 'Simple']::text[], '{}'::jsonb, '{}'::text[]
  from r, c returning id
)
select 1 from i;
with r as (select id from public.restaurants where slug = 'gram-bistro'), c as (select mc.id from public.menu_categories mc join r on mc.restaurant_id = r.id where mc.name = 'Drink'), i as (
  insert into public.menu_items (restaurant_id, category_id, slug, name, description, image_url, price_kobo, rating, review_count, tags, nutrition, ingredients)
  select r.id, c.id, 'pineapple-smoothie', 'Pineapple Smoothie', 'Pineapple blended smoothie', 'https://images.unsplash.com/photo-1622597467836-f3285f2131b8?w=400&h=300&fit=crop', 500000, 4.1, 145, array['Smoothie', 'Tropical']::text[], '{}'::jsonb, '{}'::text[]
  from r, c returning id
)
select 1 from i;
with r as (select id from public.restaurants where slug = 'gram-bistro'), c as (select mc.id from public.menu_categories mc join r on mc.restaurant_id = r.id where mc.name = 'Drink'), i as (
  insert into public.menu_items (restaurant_id, category_id, slug, name, description, image_url, price_kobo, rating, review_count, tags, nutrition, ingredients)
  select r.id, c.id, 'peppermint-tea', 'Peppermint Tea', 'Refreshing peppermint tea', 'https://images.unsplash.com/photo-1553909489-cd47e9adbef1?w=400&h=300&fit=crop', 230000, 3.4, 78, array['Tea', 'Refreshing']::text[], '{}'::jsonb, '{}'::text[]
  from r, c returning id
)
select 1 from i;
with r as (select id from public.restaurants where slug = 'gram-bistro'), c as (select mc.id from public.menu_categories mc join r on mc.restaurant_id = r.id where mc.name = 'Drink'), i as (
  insert into public.menu_items (restaurant_id, category_id, slug, name, description, image_url, price_kobo, rating, review_count, tags, nutrition, ingredients)
  select r.id, c.id, 'kiwi-shake', 'Kiwi Shake', 'Kiwi blended shake', 'https://images.unsplash.com/photo-1577805947697-89e18249d767?w=400&h=300&fit=crop', 510000, 3.9, 112, array['Smoothie', 'Healthy']::text[], '{}'::jsonb, '{}'::text[]
  from r, c returning id
)
select 1 from i;
with r as (select id from public.restaurants where slug = 'gram-bistro'), c as (select mc.id from public.menu_categories mc join r on mc.restaurant_id = r.id where mc.name = 'Drink'), i as (
  insert into public.menu_items (restaurant_id, category_id, slug, name, description, image_url, price_kobo, rating, review_count, tags, nutrition, ingredients)
  select r.id, c.id, 'macchiato', 'Macchiato', 'Espresso with milk foam', 'https://images.unsplash.com/photo-1459755486867-b55449bb39ff?w=400&h=300&fit=crop', 400000, 4, 167, array['Coffee', 'Italian', 'Milk Drinks']::text[], '{}'::jsonb, '{}'::text[]
  from r, c returning id
)
select 1 from i;
with r as (select id from public.restaurants where slug = 'gram-bistro'), c as (select mc.id from public.menu_categories mc join r on mc.restaurant_id = r.id where mc.name = 'Drink'), i as (
  insert into public.menu_items (restaurant_id, category_id, slug, name, description, image_url, price_kobo, rating, review_count, tags, nutrition, ingredients)
  select r.id, c.id, 'apple-juice', 'Apple Juice', 'Fresh apple juice', 'https://images.unsplash.com/photo-1615478503562-ec2d8aa0e24e?w=400&h=300&fit=crop', 450000, 3, 67, array['Juice', 'Natural']::text[], '{}'::jsonb, '{}'::text[]
  from r, c returning id
)
select 1 from i;
with r as (select id from public.restaurants where slug = 'gram-bistro'), c as (select mc.id from public.menu_categories mc join r on mc.restaurant_id = r.id where mc.name = 'Drink'), i as (
  insert into public.menu_items (restaurant_id, category_id, slug, name, description, image_url, price_kobo, rating, review_count, tags, nutrition, ingredients)
  select r.id, c.id, 'blueberry-smoothie', 'Blueberry Smoothie', 'Blueberry blended smoothie', 'https://images.unsplash.com/photo-1551024506-0bccd828d307?w=400&h=300&fit=crop', 550000, 4.4, 189, array['Smoothie', 'Antioxidant']::text[], '{}'::jsonb, '{}'::text[]
  from r, c returning id
)
select 1 from i;
with r as (select id from public.restaurants where slug = 'gram-bistro'), c as (select mc.id from public.menu_categories mc join r on mc.restaurant_id = r.id where mc.name = 'Drink'), i as (
  insert into public.menu_items (restaurant_id, category_id, slug, name, description, image_url, price_kobo, rating, review_count, tags, nutrition, ingredients)
  select r.id, c.id, 'classic-cola', 'Classic Cola', 'Refreshing classic cola', 'https://images.unsplash.com/photo-1622483767028-3f66f32aef97?w=400&h=300&fit=crop', 200000, 3.5, 250, array['Soda', 'Cold']::text[], '{}'::jsonb, '{}'::text[]
  from r, c returning id
)
select 1 from i;
with r as (select id from public.restaurants where slug = 'gram-bistro'), c as (select mc.id from public.menu_categories mc join r on mc.restaurant_id = r.id where mc.name = 'Drink'), i as (
  insert into public.menu_items (restaurant_id, category_id, slug, name, description, image_url, price_kobo, rating, review_count, tags, nutrition, ingredients)
  select r.id, c.id, 'lemon-lime-soda', 'Lemon Lime Soda', 'Citrus flavored soda', 'https://images.unsplash.com/photo-1622483767128-3f66f32aef97?w=400&h=300&fit=crop', 200000, 3.2, 120, array['Soda', 'Cold']::text[], '{}'::jsonb, '{}'::text[]
  from r, c returning id
)
select 1 from i;
with r as (select id from public.restaurants where slug = 'gram-bistro'), c as (select mc.id from public.menu_categories mc join r on mc.restaurant_id = r.id where mc.name = 'Drink'), i as (
  insert into public.menu_items (restaurant_id, category_id, slug, name, description, image_url, price_kobo, rating, review_count, tags, nutrition, ingredients)
  select r.id, c.id, 'energy-boost', 'Energy Boost', 'B-vitamin enriched energy drink', 'https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?w=400&h=300&fit=crop', 350000, 4.1, 180, array['Energy', 'Cold']::text[], '{}'::jsonb, '{}'::text[]
  from r, c returning id
)
select 1 from i;
with r as (select id from public.restaurants where slug = 'gram-bistro'), c as (select mc.id from public.menu_categories mc join r on mc.restaurant_id = r.id where mc.name = 'Dessert'), i as (
  insert into public.menu_items (restaurant_id, category_id, slug, name, description, image_url, price_kobo, rating, review_count, tags, nutrition, ingredients)
  select r.id, c.id, 'pistachio-baklava', 'Pistachio Baklava', 'Layers of filo pastry with pistachio filling', 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=400&h=300&fit=crop', 320000, 4.9, 322, array['Dessert', 'Most Popular', 'Vegan']::text[], '{}'::jsonb, '{}'::text[]
  from r, c returning id
)
select 1 from i;
with r as (select id from public.restaurants where slug = 'gram-bistro'), c as (select mc.id from public.menu_categories mc join r on mc.restaurant_id = r.id where mc.name = 'Dessert'), i as (
  insert into public.menu_items (restaurant_id, category_id, slug, name, description, image_url, price_kobo, rating, review_count, tags, nutrition, ingredients)
  select r.id, c.id, 'salted-caramel-brownie', 'Salted Caramel Brownie', 'Rich chocolate brownie with salted caramel', 'https://images.unsplash.com/photo-1606312619070-d48b4c652a52?w=400&h=300&fit=crop', 440000, 4.6, 88, array['Dessert', 'Chocolate']::text[], '{}'::jsonb, '{}'::text[]
  from r, c returning id
)
select 1 from i;
with r as (select id from public.restaurants where slug = 'gram-bistro'), c as (select mc.id from public.menu_categories mc join r on mc.restaurant_id = r.id where mc.name = 'Dessert'), i as (
  insert into public.menu_items (restaurant_id, category_id, slug, name, description, image_url, price_kobo, rating, review_count, tags, nutrition, ingredients)
  select r.id, c.id, 'red-velvet-cake', 'Red Velvet Cake', 'Classic red velvet cake', 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=400&h=300&fit=crop', 480000, 4.7, 74, array['Dessert', 'Cake']::text[], '{}'::jsonb, '{}'::text[]
  from r, c returning id
)
select 1 from i;
with r as (select id from public.restaurants where slug = 'gram-bistro'), c as (select mc.id from public.menu_categories mc join r on mc.restaurant_id = r.id where mc.name = 'Dessert'), i as (
  insert into public.menu_items (restaurant_id, category_id, slug, name, description, image_url, price_kobo, rating, review_count, tags, nutrition, ingredients)
  select r.id, c.id, 'vanilla-bean-cre-me-bru-le-e', 'Vanilla Bean Crème Brûlée', 'Creamy vanilla custard with caramelized sugar', 'https://images.unsplash.com/photo-1551024506-0bccd828d307?w=400&h=300&fit=crop', 550000, 4.8, 119, array['Dessert', 'French']::text[], '{}'::jsonb, '{}'::text[]
  from r, c returning id
)
select 1 from i;
with r as (select id from public.restaurants where slug = 'gram-bistro'), c as (select mc.id from public.menu_categories mc join r on mc.restaurant_id = r.id where mc.name = 'Dessert'), i as (
  insert into public.menu_items (restaurant_id, category_id, slug, name, description, image_url, price_kobo, rating, review_count, tags, nutrition, ingredients)
  select r.id, c.id, 'macaron-mix-of-five', 'Macaron Mix of Five', 'Assorted French macarons', 'https://images.unsplash.com/photo-1578314675249-a6910f80cc4e?w=400&h=300&fit=crop', 420000, 4.5, 45, array['Dessert', 'French']::text[], '{}'::jsonb, '{}'::text[]
  from r, c returning id
)
select 1 from i;
with r as (select id from public.restaurants where slug = 'gram-bistro'), c as (select mc.id from public.menu_categories mc join r on mc.restaurant_id = r.id where mc.name = 'Dessert'), i as (
  insert into public.menu_items (restaurant_id, category_id, slug, name, description, image_url, price_kobo, rating, review_count, tags, nutrition, ingredients)
  select r.id, c.id, 'vanilla-panna-cotta', 'Vanilla Panna Cotta', 'Silky vanilla panna cotta', 'https://images.unsplash.com/photo-1488477304112-4944851de03d?w=400&h=300&fit=crop', 390000, 4.7, 95, array['Dessert', 'Italian']::text[], '{}'::jsonb, '{}'::text[]
  from r, c returning id
)
select 1 from i;
with r as (select id from public.restaurants where slug = 'gram-bistro'), c as (select mc.id from public.menu_categories mc join r on mc.restaurant_id = r.id where mc.name = 'Dessert'), i as (
  insert into public.menu_items (restaurant_id, category_id, slug, name, description, image_url, price_kobo, rating, review_count, tags, nutrition, ingredients)
  select r.id, c.id, 'lemon-meringue-pie', 'Lemon Meringue Pie', 'Tangy lemon filling with meringue', 'https://images.unsplash.com/photo-1551024506-0bccd828d307?w=400&h=300&fit=crop', 360000, 4.8, 145, array['Dessert', 'Pie']::text[], '{}'::jsonb, '{}'::text[]
  from r, c returning id
)
select 1 from i;
with r as (select id from public.restaurants where slug = 'gram-bistro'), c as (select mc.id from public.menu_categories mc join r on mc.restaurant_id = r.id where mc.name = 'Dessert'), i as (
  insert into public.menu_items (restaurant_id, category_id, slug, name, description, image_url, price_kobo, rating, review_count, tags, nutrition, ingredients)
  select r.id, c.id, 'classic-tiramisu', 'Classic Tiramisu', 'Coffee-soaked ladyfingers with mascarpone', 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=400&h=300&fit=crop', 360000, 4.8, 141, array['Dessert', 'Italian']::text[], '{}'::jsonb, '{}'::text[]
  from r, c returning id
)
select 1 from i;
with r as (select id from public.restaurants where slug = 'gram-bistro'), c as (select mc.id from public.menu_categories mc join r on mc.restaurant_id = r.id where mc.name = 'Dessert'), i as (
  insert into public.menu_items (restaurant_id, category_id, slug, name, description, image_url, price_kobo, rating, review_count, tags, nutrition, ingredients)
  select r.id, c.id, 'waffle-with-berries', 'Waffle with Berries', 'Crispy waffle topped with fresh berries', 'https://images.unsplash.com/photo-1528207776546-365bb710ee93?w=400&h=300&fit=crop', 360000, 4.8, 146, array['Dessert', 'Breakfast']::text[], '{}'::jsonb, '{}'::text[]
  from r, c returning id
)
select 1 from i;
with r as (select id from public.restaurants where slug = 'gram-bistro'), c as (select mc.id from public.menu_categories mc join r on mc.restaurant_id = r.id where mc.name = 'Dessert'), i as (
  insert into public.menu_items (restaurant_id, category_id, slug, name, description, image_url, price_kobo, rating, review_count, tags, nutrition, ingredients)
  select r.id, c.id, 'chocolate-lava-cake', 'Chocolate Lava Cake', 'Warm chocolate cake with molten center', 'https://images.unsplash.com/photo-1606312619070-d48b4c652a52?w=400&h=300&fit=crop', 450000, 4.9, 203, array['Dessert', 'Chocolate']::text[], '{}'::jsonb, '{}'::text[]
  from r, c returning id
)
select 1 from i;
with r as (select id from public.restaurants where slug = 'gram-bistro'), c as (select mc.id from public.menu_categories mc join r on mc.restaurant_id = r.id where mc.name = 'Dessert'), i as (
  insert into public.menu_items (restaurant_id, category_id, slug, name, description, image_url, price_kobo, rating, review_count, tags, nutrition, ingredients)
  select r.id, c.id, 'strawberry-cheesecake', 'Strawberry Cheesecake', 'Creamy cheesecake with strawberry topping', 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=400&h=300&fit=crop', 420000, 4.7, 178, array['Dessert', 'Cheesecake']::text[], '{}'::jsonb, '{}'::text[]
  from r, c returning id
)
select 1 from i;
with r as (select id from public.restaurants where slug = 'gram-bistro'), c as (select mc.id from public.menu_categories mc join r on mc.restaurant_id = r.id where mc.name = 'Dessert'), i as (
  insert into public.menu_items (restaurant_id, category_id, slug, name, description, image_url, price_kobo, rating, review_count, tags, nutrition, ingredients)
  select r.id, c.id, 'apple-pie', 'Apple Pie', 'Classic apple pie with cinnamon', 'https://images.unsplash.com/photo-1551024506-0bccd828d307?w=400&h=300&fit=crop', 380000, 4.6, 134, array['Dessert', 'Pie']::text[], '{}'::jsonb, '{}'::text[]
  from r, c returning id
)
select 1 from i;
with r as (select id from public.restaurants where slug = 'gram-bistro'), c as (select mc.id from public.menu_categories mc join r on mc.restaurant_id = r.id where mc.name = 'Dessert'), i as (
  insert into public.menu_items (restaurant_id, category_id, slug, name, description, image_url, price_kobo, rating, review_count, tags, nutrition, ingredients)
  select r.id, c.id, 'e-clair', 'Éclair', 'Choux pastry filled with cream', 'https://images.unsplash.com/photo-1578314675249-a6910f80cc4e?w=400&h=300&fit=crop', 350000, 4.5, 89, array['Dessert', 'French']::text[], '{}'::jsonb, '{}'::text[]
  from r, c returning id
)
select 1 from i;
with r as (select id from public.restaurants where slug = 'gram-bistro'), c as (select mc.id from public.menu_categories mc join r on mc.restaurant_id = r.id where mc.name = 'Dessert'), i as (
  insert into public.menu_items (restaurant_id, category_id, slug, name, description, image_url, price_kobo, rating, review_count, tags, nutrition, ingredients)
  select r.id, c.id, 'gelato', 'Gelato', 'Italian gelato in various flavors', 'https://images.unsplash.com/photo-1488477304112-4944851de03d?w=400&h=300&fit=crop', 300000, 4.8, 156, array['Dessert', 'Italian']::text[], '{}'::jsonb, '{}'::text[]
  from r, c returning id
)
select 1 from i;
with r as (select id from public.restaurants where slug = 'gram-bistro'), c as (select mc.id from public.menu_categories mc join r on mc.restaurant_id = r.id where mc.name = 'Dessert'), i as (
  insert into public.menu_items (restaurant_id, category_id, slug, name, description, image_url, price_kobo, rating, review_count, tags, nutrition, ingredients)
  select r.id, c.id, 'pancakes-with-syrup', 'Pancakes with Syrup', 'Fluffy pancakes with maple syrup', 'https://images.unsplash.com/photo-1528207776546-365bb710ee93?w=400&h=300&fit=crop', 400000, 4.7, 112, array['Dessert', 'Breakfast']::text[], '{}'::jsonb, '{}'::text[]
  from r, c returning id
)
select 1 from i;
with r as (select id from public.restaurants where slug = 'gram-bistro'), c as (select mc.id from public.menu_categories mc join r on mc.restaurant_id = r.id where mc.name = 'Dessert'), i as (
  insert into public.menu_items (restaurant_id, category_id, slug, name, description, image_url, price_kobo, rating, review_count, tags, nutrition, ingredients)
  select r.id, c.id, 'black-forest-cake', 'Black Forest Cake', 'Chocolate cake with cherries and cream', 'https://images.unsplash.com/photo-1606312619070-d48b4c652a52?w=400&h=300&fit=crop', 500000, 4.9, 167, array['Dessert', 'Cake']::text[], '{}'::jsonb, '{}'::text[]
  from r, c returning id
)
select 1 from i;
with r as (select id from public.restaurants where slug = 'gram-bistro'), c as (select mc.id from public.menu_categories mc join r on mc.restaurant_id = r.id where mc.name = 'Dessert'), i as (
  insert into public.menu_items (restaurant_id, category_id, slug, name, description, image_url, price_kobo, rating, review_count, tags, nutrition, ingredients)
  select r.id, c.id, 'profiteroles', 'Profiteroles', 'Cream puffs filled with ice cream', 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=400&h=300&fit=crop', 450000, 4.6, 78, array['Dessert', 'French']::text[], '{}'::jsonb, '{}'::text[]
  from r, c returning id
)
select 1 from i;
with r as (select id from public.restaurants where slug = 'gram-bistro'), c as (select mc.id from public.menu_categories mc join r on mc.restaurant_id = r.id where mc.name = 'Dessert'), i as (
  insert into public.menu_items (restaurant_id, category_id, slug, name, description, image_url, price_kobo, rating, review_count, tags, nutrition, ingredients)
  select r.id, c.id, 'banana-split', 'Banana Split', 'Banana with ice cream and toppings', 'https://images.unsplash.com/photo-1551024506-0bccd828d307?w=400&h=300&fit=crop', 480000, 4.8, 145, array['Dessert', 'Ice Cream']::text[], '{}'::jsonb, '{}'::text[]
  from r, c returning id
)
select 1 from i;
with r as (select id from public.restaurants where slug = 'gram-bistro'), c as (select mc.id from public.menu_categories mc join r on mc.restaurant_id = r.id where mc.name = 'Dessert'), i as (
  insert into public.menu_items (restaurant_id, category_id, slug, name, description, image_url, price_kobo, rating, review_count, tags, nutrition, ingredients)
  select r.id, c.id, 'cannoli', 'Cannoli', 'Sicilian pastry tubes filled with cream', 'https://images.unsplash.com/photo-1578314675249-a6910f80cc4e?w=400&h=300&fit=crop', 320000, 4.7, 134, array['Dessert', 'Italian']::text[], '{}'::jsonb, '{}'::text[]
  from r, c returning id
)
select 1 from i;
with r as (select id from public.restaurants where slug = 'gram-bistro'), c as (select mc.id from public.menu_categories mc join r on mc.restaurant_id = r.id where mc.name = 'Dessert'), i as (
  insert into public.menu_items (restaurant_id, category_id, slug, name, description, image_url, price_kobo, rating, review_count, tags, nutrition, ingredients)
  select r.id, c.id, 'french-toast', 'French Toast', 'Sweet bread soaked in egg and fried', 'https://images.unsplash.com/photo-1528207776546-365bb710ee93?w=400&h=300&fit=crop', 350000, 4.5, 98, array['Dessert', 'Breakfast']::text[], '{}'::jsonb, '{}'::text[]
  from r, c returning id
)
select 1 from i;

insert into public.restaurants (slug, name, description, address, image_url, latitude, longitude) values ('bin-71', 'Bin 71', 'Italian comfort food, fine wines and slow evenings.', '12 Admiralty Way, Lekki Phase 1, Lagos', '/images/bin.svg', 6.4474, 3.4723);
insert into public.menu_categories (restaurant_id, name, sort_order) select id, 'Eat', 1 from public.restaurants where slug = 'bin-71';
insert into public.menu_categories (restaurant_id, name, sort_order) select id, 'Drink', 2 from public.restaurants where slug = 'bin-71';
insert into public.menu_categories (restaurant_id, name, sort_order) select id, 'Dessert', 3 from public.restaurants where slug = 'bin-71';
with r as (select id from public.restaurants where slug = 'bin-71'), c as (select mc.id from public.menu_categories mc join r on mc.restaurant_id = r.id where mc.name = 'Eat'), i as (
  insert into public.menu_items (restaurant_id, category_id, slug, name, description, image_url, price_kobo, rating, review_count, tags, nutrition, ingredients)
  select r.id, c.id, 'mac-and-cheese', 'Mac and Cheese', null, 'https://images.unsplash.com/photo-1543339494-b4cd4f7ba686?w=400&h=300&fit=crop', 1120000, 4.6, 234, array['Pasta', 'Comfort Food', 'Lunch', 'Dinner']::text[], '{"kcal":400,"grams":510,"protein":30,"carbs":56,"fat":24}'::jsonb, array['Fresh Vegetables', 'Premium Protein', 'Herbs & Spices']::text[]
  from r, c returning id
)
insert into public.menu_item_options (menu_item_id, name, price_kobo, sort_order) select i.id, v.name, v.price, v.sort from i, (values ('Extra portion', 420000, 0), ('Add cheese', 280000, 1), ('Extra sauce', 150000, 2)) as v(name, price, sort);
with r as (select id from public.restaurants where slug = 'bin-71'), c as (select mc.id from public.menu_categories mc join r on mc.restaurant_id = r.id where mc.name = 'Eat'), i as (
  insert into public.menu_items (restaurant_id, category_id, slug, name, description, image_url, price_kobo, rating, review_count, tags, nutrition, ingredients)
  select r.id, c.id, 'margherita-pizza', 'Margherita Pizza', null, 'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=400&h=300&fit=crop', 1550000, 4.9, 312, array['Pizza', 'Most Popular', 'Italian', 'Lunch', 'Dinner']::text[], '{"kcal":400,"grams":510,"protein":30,"carbs":56,"fat":24}'::jsonb, array['Fresh Vegetables', 'Premium Protein', 'Herbs & Spices']::text[]
  from r, c returning id
)
insert into public.menu_item_options (menu_item_id, name, price_kobo, sort_order) select i.id, v.name, v.price, v.sort from i, (values ('Extra portion', 420000, 0), ('Add cheese', 280000, 1), ('Extra sauce', 150000, 2)) as v(name, price, sort);
with r as (select id from public.restaurants where slug = 'bin-71'), c as (select mc.id from public.menu_categories mc join r on mc.restaurant_id = r.id where mc.name = 'Eat'), i as (
  insert into public.menu_items (restaurant_id, category_id, slug, name, description, image_url, price_kobo, rating, review_count, tags, nutrition, ingredients)
  select r.id, c.id, 'pepperoni-pizza', 'Pepperoni Pizza', null, 'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=400&h=300&fit=crop', 1690000, 4.8, 289, array['Pizza', 'Spicy', 'Lunch', 'Dinner']::text[], '{"kcal":400,"grams":510,"protein":30,"carbs":56,"fat":24}'::jsonb, array['Fresh Vegetables', 'Premium Protein', 'Herbs & Spices']::text[]
  from r, c returning id
)
insert into public.menu_item_options (menu_item_id, name, price_kobo, sort_order) select i.id, v.name, v.price, v.sort from i, (values ('Extra portion', 420000, 0), ('Add cheese', 280000, 1), ('Extra sauce', 150000, 2)) as v(name, price, sort);
with r as (select id from public.restaurants where slug = 'bin-71'), c as (select mc.id from public.menu_categories mc join r on mc.restaurant_id = r.id where mc.name = 'Eat'), i as (
  insert into public.menu_items (restaurant_id, category_id, slug, name, description, image_url, price_kobo, rating, review_count, tags, nutrition, ingredients)
  select r.id, c.id, 'spaghetti-carbonara', 'Spaghetti Carbonara', null, 'https://images.unsplash.com/photo-1621996346565-e3dbc646d9a9?w=400&h=300&fit=crop', 1450000, 4.7, 198, array['Pasta', 'Italian', 'Creamy', 'Dinner', 'Lunch']::text[], '{"kcal":400,"grams":510,"protein":30,"carbs":56,"fat":24}'::jsonb, array['Fresh Vegetables', 'Premium Protein', 'Herbs & Spices']::text[]
  from r, c returning id
)
insert into public.menu_item_options (menu_item_id, name, price_kobo, sort_order) select i.id, v.name, v.price, v.sort from i, (values ('Extra portion', 420000, 0), ('Add cheese', 280000, 1), ('Extra sauce', 150000, 2)) as v(name, price, sort);
with r as (select id from public.restaurants where slug = 'bin-71'), c as (select mc.id from public.menu_categories mc join r on mc.restaurant_id = r.id where mc.name = 'Eat'), i as (
  insert into public.menu_items (restaurant_id, category_id, slug, name, description, image_url, price_kobo, rating, review_count, tags, nutrition, ingredients)
  select r.id, c.id, 'mushroom-risotto', 'Mushroom Risotto', null, 'https://images.unsplash.com/photo-1512058564366-18510be2db19?w=400&h=300&fit=crop', 1450000, 4.7, 89, array['Italian', 'Creamy', 'Vegan', 'Dinner']::text[], '{"kcal":400,"grams":510,"protein":30,"carbs":56,"fat":24}'::jsonb, array['Fresh Vegetables', 'Premium Protein', 'Herbs & Spices']::text[]
  from r, c returning id
)
insert into public.menu_item_options (menu_item_id, name, price_kobo, sort_order) select i.id, v.name, v.price, v.sort from i, (values ('Extra portion', 420000, 0), ('Add cheese', 280000, 1), ('Extra sauce', 150000, 2)) as v(name, price, sort);
with r as (select id from public.restaurants where slug = 'bin-71'), c as (select mc.id from public.menu_categories mc join r on mc.restaurant_id = r.id where mc.name = 'Eat'), i as (
  insert into public.menu_items (restaurant_id, category_id, slug, name, description, image_url, price_kobo, rating, review_count, tags, nutrition, ingredients)
  select r.id, c.id, 'penne-arrabbiata', 'Penne Arrabbiata', null, 'https://images.unsplash.com/photo-1621996346565-e3dbc646d9a9?w=400&h=300&fit=crop', 1290000, 4.6, 134, array['Pasta', 'Spicy', 'Italian', 'Dinner', 'Lunch']::text[], '{"kcal":400,"grams":510,"protein":30,"carbs":56,"fat":24}'::jsonb, array['Fresh Vegetables', 'Premium Protein', 'Herbs & Spices']::text[]
  from r, c returning id
)
insert into public.menu_item_options (menu_item_id, name, price_kobo, sort_order) select i.id, v.name, v.price, v.sort from i, (values ('Extra portion', 420000, 0), ('Add cheese', 280000, 1), ('Extra sauce', 150000, 2)) as v(name, price, sort);
with r as (select id from public.restaurants where slug = 'bin-71'), c as (select mc.id from public.menu_categories mc join r on mc.restaurant_id = r.id where mc.name = 'Eat'), i as (
  insert into public.menu_items (restaurant_id, category_id, slug, name, description, image_url, price_kobo, rating, review_count, tags, nutrition, ingredients)
  select r.id, c.id, 'minestrone-soup', 'Minestrone Soup', null, 'https://images.unsplash.com/photo-1547592166-23ac45744acd?w=400&h=300&fit=crop', 850000, 4.4, 67, array['Soup', 'Italian', 'Vegan', 'Lunch', 'Dinner']::text[], '{"kcal":400,"grams":510,"protein":30,"carbs":56,"fat":24}'::jsonb, array['Fresh Vegetables', 'Premium Protein', 'Herbs & Spices']::text[]
  from r, c returning id
)
insert into public.menu_item_options (menu_item_id, name, price_kobo, sort_order) select i.id, v.name, v.price, v.sort from i, (values ('Extra portion', 420000, 0), ('Add cheese', 280000, 1), ('Extra sauce', 150000, 2)) as v(name, price, sort);
with r as (select id from public.restaurants where slug = 'bin-71'), c as (select mc.id from public.menu_categories mc join r on mc.restaurant_id = r.id where mc.name = 'Eat'), i as (
  insert into public.menu_items (restaurant_id, category_id, slug, name, description, image_url, price_kobo, rating, review_count, tags, nutrition, ingredients)
  select r.id, c.id, 'shrimp-scampi', 'Shrimp Scampi', null, 'https://images.unsplash.com/photo-1621996346565-e3dbc646d9a9?w=400&h=300&fit=crop', 1890000, 4.7, 89, array['Seafood', 'Pasta', 'Italian', 'Dinner', 'Lunch']::text[], '{"kcal":400,"grams":510,"protein":30,"carbs":56,"fat":24}'::jsonb, array['Fresh Vegetables', 'Premium Protein', 'Herbs & Spices']::text[]
  from r, c returning id
)
insert into public.menu_item_options (menu_item_id, name, price_kobo, sort_order) select i.id, v.name, v.price, v.sort from i, (values ('Extra portion', 420000, 0), ('Add cheese', 280000, 1), ('Extra sauce', 150000, 2)) as v(name, price, sort);
with r as (select id from public.restaurants where slug = 'bin-71'), c as (select mc.id from public.menu_categories mc join r on mc.restaurant_id = r.id where mc.name = 'Eat'), i as (
  insert into public.menu_items (restaurant_id, category_id, slug, name, description, image_url, price_kobo, rating, review_count, tags, nutrition, ingredients)
  select r.id, c.id, 'bbq-chicken-pizza', 'BBQ Chicken Pizza', null, 'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=400&h=300&fit=crop', 1750000, 4.8, 178, array['Pizza', 'BBQ', 'Chicken', 'Dinner', 'Lunch']::text[], '{"kcal":400,"grams":510,"protein":30,"carbs":56,"fat":24}'::jsonb, array['Fresh Vegetables', 'Premium Protein', 'Herbs & Spices']::text[]
  from r, c returning id
)
insert into public.menu_item_options (menu_item_id, name, price_kobo, sort_order) select i.id, v.name, v.price, v.sort from i, (values ('Extra portion', 420000, 0), ('Add cheese', 280000, 1), ('Extra sauce', 150000, 2)) as v(name, price, sort);
with r as (select id from public.restaurants where slug = 'bin-71'), c as (select mc.id from public.menu_categories mc join r on mc.restaurant_id = r.id where mc.name = 'Drink'), i as (
  insert into public.menu_items (restaurant_id, category_id, slug, name, description, image_url, price_kobo, rating, review_count, tags, nutrition, ingredients)
  select r.id, c.id, 'iced-latte', 'Iced Latte', 'Chilled espresso with cold milk', 'https://images.unsplash.com/photo-1459755486867-b55449bb39ff?w=400&h=300&fit=crop', 380000, 3.6, 210, array['Coffee', 'Cold', 'Milk Drinks']::text[], '{}'::jsonb, '{}'::text[]
  from r, c returning id
)
select 1 from i;
with r as (select id from public.restaurants where slug = 'bin-71'), c as (select mc.id from public.menu_categories mc join r on mc.restaurant_id = r.id where mc.name = 'Drink'), i as (
  insert into public.menu_items (restaurant_id, category_id, slug, name, description, image_url, price_kobo, rating, review_count, tags, nutrition, ingredients)
  select r.id, c.id, 'hot-chocolate', 'Hot Chocolate', 'Rich hot chocolate with marshmallows', 'https://images.unsplash.com/photo-1541167760496-1628856ab772?w=400&h=300&fit=crop', 420000, 4.5, 89, array['Hot', 'Sweet', 'Chocolate', 'Milk Drinks']::text[], '{}'::jsonb, '{}'::text[]
  from r, c returning id
)
select 1 from i;
with r as (select id from public.restaurants where slug = 'bin-71'), c as (select mc.id from public.menu_categories mc join r on mc.restaurant_id = r.id where mc.name = 'Drink'), i as (
  insert into public.menu_items (restaurant_id, category_id, slug, name, description, image_url, price_kobo, rating, review_count, tags, nutrition, ingredients)
  select r.id, c.id, 'cappuccino', 'Cappuccino', 'Classic cappuccino with foam', 'https://images.unsplash.com/photo-1510591509098-f4fdc6d0ff04?w=400&h=300&fit=crop', 450000, 3.2, 145, array['Coffee', 'Hot', 'Milk Drinks']::text[], '{}'::jsonb, '{}'::text[]
  from r, c returning id
)
select 1 from i;
with r as (select id from public.restaurants where slug = 'bin-71'), c as (select mc.id from public.menu_categories mc join r on mc.restaurant_id = r.id where mc.name = 'Drink'), i as (
  insert into public.menu_items (restaurant_id, category_id, slug, name, description, image_url, price_kobo, rating, review_count, tags, nutrition, ingredients)
  select r.id, c.id, 'espresso', 'Espresso', 'Strong espresso shot', 'https://images.unsplash.com/photo-1459755486867-b55449bb39ff?w=400&h=300&fit=crop', 250000, 4, 178, array['Coffee', 'Strong']::text[], '{}'::jsonb, '{}'::text[]
  from r, c returning id
)
select 1 from i;
with r as (select id from public.restaurants where slug = 'bin-71'), c as (select mc.id from public.menu_categories mc join r on mc.restaurant_id = r.id where mc.name = 'Drink'), i as (
  insert into public.menu_items (restaurant_id, category_id, slug, name, description, image_url, price_kobo, rating, review_count, tags, nutrition, ingredients)
  select r.id, c.id, 'mocha', 'Mocha', 'Coffee with chocolate', 'https://images.unsplash.com/photo-1541167760496-1628856ab772?w=400&h=300&fit=crop', 480000, 4.9, 203, array['Coffee', 'Sweet', 'Chocolate', 'Milk Drinks']::text[], '{}'::jsonb, '{}'::text[]
  from r, c returning id
)
select 1 from i;
with r as (select id from public.restaurants where slug = 'bin-71'), c as (select mc.id from public.menu_categories mc join r on mc.restaurant_id = r.id where mc.name = 'Drink'), i as (
  insert into public.menu_items (restaurant_id, category_id, slug, name, description, image_url, price_kobo, rating, review_count, tags, nutrition, ingredients)
  select r.id, c.id, 'americano', 'Americano', 'Espresso with hot water', 'https://images.unsplash.com/photo-1510591509098-f4fdc6d0ff04?w=400&h=300&fit=crop', 320000, 2.9, 89, array['Coffee', 'Simple']::text[], '{}'::jsonb, '{}'::text[]
  from r, c returning id
)
select 1 from i;
with r as (select id from public.restaurants where slug = 'bin-71'), c as (select mc.id from public.menu_categories mc join r on mc.restaurant_id = r.id where mc.name = 'Drink'), i as (
  insert into public.menu_items (restaurant_id, category_id, slug, name, description, image_url, price_kobo, rating, review_count, tags, nutrition, ingredients)
  select r.id, c.id, 'macchiato', 'Macchiato', 'Espresso with milk foam', 'https://images.unsplash.com/photo-1459755486867-b55449bb39ff?w=400&h=300&fit=crop', 400000, 4, 167, array['Coffee', 'Italian', 'Milk Drinks']::text[], '{}'::jsonb, '{}'::text[]
  from r, c returning id
)
select 1 from i;
with r as (select id from public.restaurants where slug = 'bin-71'), c as (select mc.id from public.menu_categories mc join r on mc.restaurant_id = r.id where mc.name = 'Dessert'), i as (
  insert into public.menu_items (restaurant_id, category_id, slug, name, description, image_url, price_kobo, rating, review_count, tags, nutrition, ingredients)
  select r.id, c.id, 'pistachio-baklava', 'Pistachio Baklava', 'Layers of filo pastry with pistachio filling', 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=400&h=300&fit=crop', 320000, 4.9, 322, array['Dessert', 'Most Popular', 'Vegan']::text[], '{}'::jsonb, '{}'::text[]
  from r, c returning id
)
select 1 from i;
with r as (select id from public.restaurants where slug = 'bin-71'), c as (select mc.id from public.menu_categories mc join r on mc.restaurant_id = r.id where mc.name = 'Dessert'), i as (
  insert into public.menu_items (restaurant_id, category_id, slug, name, description, image_url, price_kobo, rating, review_count, tags, nutrition, ingredients)
  select r.id, c.id, 'salted-caramel-brownie', 'Salted Caramel Brownie', 'Rich chocolate brownie with salted caramel', 'https://images.unsplash.com/photo-1606312619070-d48b4c652a52?w=400&h=300&fit=crop', 440000, 4.6, 88, array['Dessert', 'Chocolate']::text[], '{}'::jsonb, '{}'::text[]
  from r, c returning id
)
select 1 from i;
with r as (select id from public.restaurants where slug = 'bin-71'), c as (select mc.id from public.menu_categories mc join r on mc.restaurant_id = r.id where mc.name = 'Dessert'), i as (
  insert into public.menu_items (restaurant_id, category_id, slug, name, description, image_url, price_kobo, rating, review_count, tags, nutrition, ingredients)
  select r.id, c.id, 'red-velvet-cake', 'Red Velvet Cake', 'Classic red velvet cake', 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=400&h=300&fit=crop', 480000, 4.7, 74, array['Dessert', 'Cake']::text[], '{}'::jsonb, '{}'::text[]
  from r, c returning id
)
select 1 from i;
with r as (select id from public.restaurants where slug = 'bin-71'), c as (select mc.id from public.menu_categories mc join r on mc.restaurant_id = r.id where mc.name = 'Dessert'), i as (
  insert into public.menu_items (restaurant_id, category_id, slug, name, description, image_url, price_kobo, rating, review_count, tags, nutrition, ingredients)
  select r.id, c.id, 'vanilla-bean-cre-me-bru-le-e', 'Vanilla Bean Crème Brûlée', 'Creamy vanilla custard with caramelized sugar', 'https://images.unsplash.com/photo-1551024506-0bccd828d307?w=400&h=300&fit=crop', 550000, 4.8, 119, array['Dessert', 'French']::text[], '{}'::jsonb, '{}'::text[]
  from r, c returning id
)
select 1 from i;
with r as (select id from public.restaurants where slug = 'bin-71'), c as (select mc.id from public.menu_categories mc join r on mc.restaurant_id = r.id where mc.name = 'Dessert'), i as (
  insert into public.menu_items (restaurant_id, category_id, slug, name, description, image_url, price_kobo, rating, review_count, tags, nutrition, ingredients)
  select r.id, c.id, 'macaron-mix-of-five', 'Macaron Mix of Five', 'Assorted French macarons', 'https://images.unsplash.com/photo-1578314675249-a6910f80cc4e?w=400&h=300&fit=crop', 420000, 4.5, 45, array['Dessert', 'French']::text[], '{}'::jsonb, '{}'::text[]
  from r, c returning id
)
select 1 from i;
with r as (select id from public.restaurants where slug = 'bin-71'), c as (select mc.id from public.menu_categories mc join r on mc.restaurant_id = r.id where mc.name = 'Dessert'), i as (
  insert into public.menu_items (restaurant_id, category_id, slug, name, description, image_url, price_kobo, rating, review_count, tags, nutrition, ingredients)
  select r.id, c.id, 'vanilla-panna-cotta', 'Vanilla Panna Cotta', 'Silky vanilla panna cotta', 'https://images.unsplash.com/photo-1488477304112-4944851de03d?w=400&h=300&fit=crop', 390000, 4.7, 95, array['Dessert', 'Italian']::text[], '{}'::jsonb, '{}'::text[]
  from r, c returning id
)
select 1 from i;
with r as (select id from public.restaurants where slug = 'bin-71'), c as (select mc.id from public.menu_categories mc join r on mc.restaurant_id = r.id where mc.name = 'Dessert'), i as (
  insert into public.menu_items (restaurant_id, category_id, slug, name, description, image_url, price_kobo, rating, review_count, tags, nutrition, ingredients)
  select r.id, c.id, 'lemon-meringue-pie', 'Lemon Meringue Pie', 'Tangy lemon filling with meringue', 'https://images.unsplash.com/photo-1551024506-0bccd828d307?w=400&h=300&fit=crop', 360000, 4.8, 145, array['Dessert', 'Pie']::text[], '{}'::jsonb, '{}'::text[]
  from r, c returning id
)
select 1 from i;
with r as (select id from public.restaurants where slug = 'bin-71'), c as (select mc.id from public.menu_categories mc join r on mc.restaurant_id = r.id where mc.name = 'Dessert'), i as (
  insert into public.menu_items (restaurant_id, category_id, slug, name, description, image_url, price_kobo, rating, review_count, tags, nutrition, ingredients)
  select r.id, c.id, 'classic-tiramisu', 'Classic Tiramisu', 'Coffee-soaked ladyfingers with mascarpone', 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=400&h=300&fit=crop', 360000, 4.8, 141, array['Dessert', 'Italian']::text[], '{}'::jsonb, '{}'::text[]
  from r, c returning id
)
select 1 from i;
with r as (select id from public.restaurants where slug = 'bin-71'), c as (select mc.id from public.menu_categories mc join r on mc.restaurant_id = r.id where mc.name = 'Dessert'), i as (
  insert into public.menu_items (restaurant_id, category_id, slug, name, description, image_url, price_kobo, rating, review_count, tags, nutrition, ingredients)
  select r.id, c.id, 'waffle-with-berries', 'Waffle with Berries', 'Crispy waffle topped with fresh berries', 'https://images.unsplash.com/photo-1528207776546-365bb710ee93?w=400&h=300&fit=crop', 360000, 4.8, 146, array['Dessert', 'Breakfast']::text[], '{}'::jsonb, '{}'::text[]
  from r, c returning id
)
select 1 from i;
with r as (select id from public.restaurants where slug = 'bin-71'), c as (select mc.id from public.menu_categories mc join r on mc.restaurant_id = r.id where mc.name = 'Dessert'), i as (
  insert into public.menu_items (restaurant_id, category_id, slug, name, description, image_url, price_kobo, rating, review_count, tags, nutrition, ingredients)
  select r.id, c.id, 'chocolate-lava-cake', 'Chocolate Lava Cake', 'Warm chocolate cake with molten center', 'https://images.unsplash.com/photo-1606312619070-d48b4c652a52?w=400&h=300&fit=crop', 450000, 4.9, 203, array['Dessert', 'Chocolate']::text[], '{}'::jsonb, '{}'::text[]
  from r, c returning id
)
select 1 from i;
with r as (select id from public.restaurants where slug = 'bin-71'), c as (select mc.id from public.menu_categories mc join r on mc.restaurant_id = r.id where mc.name = 'Dessert'), i as (
  insert into public.menu_items (restaurant_id, category_id, slug, name, description, image_url, price_kobo, rating, review_count, tags, nutrition, ingredients)
  select r.id, c.id, 'strawberry-cheesecake', 'Strawberry Cheesecake', 'Creamy cheesecake with strawberry topping', 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=400&h=300&fit=crop', 420000, 4.7, 178, array['Dessert', 'Cheesecake']::text[], '{}'::jsonb, '{}'::text[]
  from r, c returning id
)
select 1 from i;
with r as (select id from public.restaurants where slug = 'bin-71'), c as (select mc.id from public.menu_categories mc join r on mc.restaurant_id = r.id where mc.name = 'Dessert'), i as (
  insert into public.menu_items (restaurant_id, category_id, slug, name, description, image_url, price_kobo, rating, review_count, tags, nutrition, ingredients)
  select r.id, c.id, 'apple-pie', 'Apple Pie', 'Classic apple pie with cinnamon', 'https://images.unsplash.com/photo-1551024506-0bccd828d307?w=400&h=300&fit=crop', 380000, 4.6, 134, array['Dessert', 'Pie']::text[], '{}'::jsonb, '{}'::text[]
  from r, c returning id
)
select 1 from i;
with r as (select id from public.restaurants where slug = 'bin-71'), c as (select mc.id from public.menu_categories mc join r on mc.restaurant_id = r.id where mc.name = 'Dessert'), i as (
  insert into public.menu_items (restaurant_id, category_id, slug, name, description, image_url, price_kobo, rating, review_count, tags, nutrition, ingredients)
  select r.id, c.id, 'e-clair', 'Éclair', 'Choux pastry filled with cream', 'https://images.unsplash.com/photo-1578314675249-a6910f80cc4e?w=400&h=300&fit=crop', 350000, 4.5, 89, array['Dessert', 'French']::text[], '{}'::jsonb, '{}'::text[]
  from r, c returning id
)
select 1 from i;
with r as (select id from public.restaurants where slug = 'bin-71'), c as (select mc.id from public.menu_categories mc join r on mc.restaurant_id = r.id where mc.name = 'Dessert'), i as (
  insert into public.menu_items (restaurant_id, category_id, slug, name, description, image_url, price_kobo, rating, review_count, tags, nutrition, ingredients)
  select r.id, c.id, 'gelato', 'Gelato', 'Italian gelato in various flavors', 'https://images.unsplash.com/photo-1488477304112-4944851de03d?w=400&h=300&fit=crop', 300000, 4.8, 156, array['Dessert', 'Italian']::text[], '{}'::jsonb, '{}'::text[]
  from r, c returning id
)
select 1 from i;
with r as (select id from public.restaurants where slug = 'bin-71'), c as (select mc.id from public.menu_categories mc join r on mc.restaurant_id = r.id where mc.name = 'Dessert'), i as (
  insert into public.menu_items (restaurant_id, category_id, slug, name, description, image_url, price_kobo, rating, review_count, tags, nutrition, ingredients)
  select r.id, c.id, 'pancakes-with-syrup', 'Pancakes with Syrup', 'Fluffy pancakes with maple syrup', 'https://images.unsplash.com/photo-1528207776546-365bb710ee93?w=400&h=300&fit=crop', 400000, 4.7, 112, array['Dessert', 'Breakfast']::text[], '{}'::jsonb, '{}'::text[]
  from r, c returning id
)
select 1 from i;
with r as (select id from public.restaurants where slug = 'bin-71'), c as (select mc.id from public.menu_categories mc join r on mc.restaurant_id = r.id where mc.name = 'Dessert'), i as (
  insert into public.menu_items (restaurant_id, category_id, slug, name, description, image_url, price_kobo, rating, review_count, tags, nutrition, ingredients)
  select r.id, c.id, 'black-forest-cake', 'Black Forest Cake', 'Chocolate cake with cherries and cream', 'https://images.unsplash.com/photo-1606312619070-d48b4c652a52?w=400&h=300&fit=crop', 500000, 4.9, 167, array['Dessert', 'Cake']::text[], '{}'::jsonb, '{}'::text[]
  from r, c returning id
)
select 1 from i;
with r as (select id from public.restaurants where slug = 'bin-71'), c as (select mc.id from public.menu_categories mc join r on mc.restaurant_id = r.id where mc.name = 'Dessert'), i as (
  insert into public.menu_items (restaurant_id, category_id, slug, name, description, image_url, price_kobo, rating, review_count, tags, nutrition, ingredients)
  select r.id, c.id, 'profiteroles', 'Profiteroles', 'Cream puffs filled with ice cream', 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=400&h=300&fit=crop', 450000, 4.6, 78, array['Dessert', 'French']::text[], '{}'::jsonb, '{}'::text[]
  from r, c returning id
)
select 1 from i;
with r as (select id from public.restaurants where slug = 'bin-71'), c as (select mc.id from public.menu_categories mc join r on mc.restaurant_id = r.id where mc.name = 'Dessert'), i as (
  insert into public.menu_items (restaurant_id, category_id, slug, name, description, image_url, price_kobo, rating, review_count, tags, nutrition, ingredients)
  select r.id, c.id, 'banana-split', 'Banana Split', 'Banana with ice cream and toppings', 'https://images.unsplash.com/photo-1551024506-0bccd828d307?w=400&h=300&fit=crop', 480000, 4.8, 145, array['Dessert', 'Ice Cream']::text[], '{}'::jsonb, '{}'::text[]
  from r, c returning id
)
select 1 from i;
with r as (select id from public.restaurants where slug = 'bin-71'), c as (select mc.id from public.menu_categories mc join r on mc.restaurant_id = r.id where mc.name = 'Dessert'), i as (
  insert into public.menu_items (restaurant_id, category_id, slug, name, description, image_url, price_kobo, rating, review_count, tags, nutrition, ingredients)
  select r.id, c.id, 'cannoli', 'Cannoli', 'Sicilian pastry tubes filled with cream', 'https://images.unsplash.com/photo-1578314675249-a6910f80cc4e?w=400&h=300&fit=crop', 320000, 4.7, 134, array['Dessert', 'Italian']::text[], '{}'::jsonb, '{}'::text[]
  from r, c returning id
)
select 1 from i;
with r as (select id from public.restaurants where slug = 'bin-71'), c as (select mc.id from public.menu_categories mc join r on mc.restaurant_id = r.id where mc.name = 'Dessert'), i as (
  insert into public.menu_items (restaurant_id, category_id, slug, name, description, image_url, price_kobo, rating, review_count, tags, nutrition, ingredients)
  select r.id, c.id, 'french-toast', 'French Toast', 'Sweet bread soaked in egg and fried', 'https://images.unsplash.com/photo-1528207776546-365bb710ee93?w=400&h=300&fit=crop', 350000, 4.5, 98, array['Dessert', 'Breakfast']::text[], '{}'::jsonb, '{}'::text[]
  from r, c returning id
)
select 1 from i;

insert into public.restaurants (slug, name, description, address, image_url, latitude, longitude) values ('sushi-bar', 'Sushi Bar', 'Fresh flavours and artful plates in the heart of the city.', '12 Admiralty Way, Lekki Phase 1, Lagos', '/images/sushi.svg', 6.4474, 3.4723);
insert into public.menu_categories (restaurant_id, name, sort_order) select id, 'Eat', 1 from public.restaurants where slug = 'sushi-bar';
insert into public.menu_categories (restaurant_id, name, sort_order) select id, 'Drink', 2 from public.restaurants where slug = 'sushi-bar';
insert into public.menu_categories (restaurant_id, name, sort_order) select id, 'Dessert', 3 from public.restaurants where slug = 'sushi-bar';
with r as (select id from public.restaurants where slug = 'sushi-bar'), c as (select mc.id from public.menu_categories mc join r on mc.restaurant_id = r.id where mc.name = 'Eat'), i as (
  insert into public.menu_items (restaurant_id, category_id, slug, name, description, image_url, price_kobo, rating, review_count, tags, nutrition, ingredients)
  select r.id, c.id, 'avocado-and-egg-toast', 'Avocado and Egg Toast', 'Crispy toast topped with creamy avocado and perfectly poached eggs', 'https://images.unsplash.com/photo-1541519227354-08fa5d50c44d?w=400&h=300&fit=crop', 1040000, 4.9, 120, array['Most Popular', 'Breakfast', 'Healthy']::text[], '{"kcal":400,"grams":510,"protein":30,"carbs":56,"fat":24}'::jsonb, array['Vegetables', 'Protein', 'Spices']::text[]
  from r, c returning id
)
insert into public.menu_item_options (menu_item_id, name, price_kobo, sort_order) select i.id, v.name, v.price, v.sort from i, (values ('Extra egg', 420000, 0), ('Add cheese', 280000, 1), ('Extra sauce', 150000, 2)) as v(name, price, sort);
with r as (select id from public.restaurants where slug = 'sushi-bar'), c as (select mc.id from public.menu_categories mc join r on mc.restaurant_id = r.id where mc.name = 'Eat'), i as (
  insert into public.menu_items (restaurant_id, category_id, slug, name, description, image_url, price_kobo, rating, review_count, tags, nutrition, ingredients)
  select r.id, c.id, 'curry-salmon-fillet', 'Curry Salmon Fillet', null, 'https://images.unsplash.com/photo-1467003909585-2f8a72700288?w=400&h=300&fit=crop', 1850000, 4.9, 87, array['Seafood', 'Grill', 'Premium', 'Dinner']::text[], '{"kcal":400,"grams":510,"protein":30,"carbs":56,"fat":24}'::jsonb, array['Fresh Vegetables', 'Premium Protein', 'Herbs & Spices']::text[]
  from r, c returning id
)
insert into public.menu_item_options (menu_item_id, name, price_kobo, sort_order) select i.id, v.name, v.price, v.sort from i, (values ('Extra portion', 420000, 0), ('Add cheese', 280000, 1), ('Extra sauce', 150000, 2)) as v(name, price, sort);
with r as (select id from public.restaurants where slug = 'sushi-bar'), c as (select mc.id from public.menu_categories mc join r on mc.restaurant_id = r.id where mc.name = 'Eat'), i as (
  insert into public.menu_items (restaurant_id, category_id, slug, name, description, image_url, price_kobo, rating, review_count, tags, nutrition, ingredients)
  select r.id, c.id, 'power-bowl', 'Power Bowl', null, 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=400&h=300&fit=crop', 1380000, 4.8, 145, array['Vegan', 'Healthy', 'Salad']::text[], '{"kcal":400,"grams":510,"protein":30,"carbs":56,"fat":24}'::jsonb, array['Fresh Vegetables', 'Premium Protein', 'Herbs & Spices']::text[]
  from r, c returning id
)
insert into public.menu_item_options (menu_item_id, name, price_kobo, sort_order) select i.id, v.name, v.price, v.sort from i, (values ('Extra portion', 420000, 0), ('Add cheese', 280000, 1), ('Extra sauce', 150000, 2)) as v(name, price, sort);
with r as (select id from public.restaurants where slug = 'sushi-bar'), c as (select mc.id from public.menu_categories mc join r on mc.restaurant_id = r.id where mc.name = 'Eat'), i as (
  insert into public.menu_items (restaurant_id, category_id, slug, name, description, image_url, price_kobo, rating, review_count, tags, nutrition, ingredients)
  select r.id, c.id, 'fried-rice-bowl', 'Fried Rice Bowl', null, 'https://images.unsplash.com/photo-1512058564366-18510be2db19?w=400&h=300&fit=crop', 1050000, 3, 112, array['Asian', 'Rice', 'Lunch', 'Dinner']::text[], '{"kcal":400,"grams":510,"protein":30,"carbs":56,"fat":24}'::jsonb, array['Fresh Vegetables', 'Premium Protein', 'Herbs & Spices']::text[]
  from r, c returning id
)
insert into public.menu_item_options (menu_item_id, name, price_kobo, sort_order) select i.id, v.name, v.price, v.sort from i, (values ('Extra portion', 420000, 0), ('Add cheese', 280000, 1), ('Extra sauce', 150000, 2)) as v(name, price, sort);
with r as (select id from public.restaurants where slug = 'sushi-bar'), c as (select mc.id from public.menu_categories mc join r on mc.restaurant_id = r.id where mc.name = 'Eat'), i as (
  insert into public.menu_items (restaurant_id, category_id, slug, name, description, image_url, price_kobo, rating, review_count, tags, nutrition, ingredients)
  select r.id, c.id, 'fish-and-chips', 'Fish and Chips', null, 'https://images.unsplash.com/photo-1467003909585-2f8a72700288?w=400&h=300&fit=crop', 1590000, 4.5, 198, array['Seafood', 'British', 'Lunch', 'Dinner']::text[], '{"kcal":400,"grams":510,"protein":30,"carbs":56,"fat":24}'::jsonb, array['Fresh Vegetables', 'Premium Protein', 'Herbs & Spices']::text[]
  from r, c returning id
)
insert into public.menu_item_options (menu_item_id, name, price_kobo, sort_order) select i.id, v.name, v.price, v.sort from i, (values ('Extra portion', 420000, 0), ('Add cheese', 280000, 1), ('Extra sauce', 150000, 2)) as v(name, price, sort);
with r as (select id from public.restaurants where slug = 'sushi-bar'), c as (select mc.id from public.menu_categories mc join r on mc.restaurant_id = r.id where mc.name = 'Eat'), i as (
  insert into public.menu_items (restaurant_id, category_id, slug, name, description, image_url, price_kobo, rating, review_count, tags, nutrition, ingredients)
  select r.id, c.id, 'shrimp-scampi', 'Shrimp Scampi', null, 'https://images.unsplash.com/photo-1621996346565-e3dbc646d9a9?w=400&h=300&fit=crop', 1890000, 4.7, 89, array['Seafood', 'Pasta', 'Italian', 'Dinner', 'Lunch']::text[], '{"kcal":400,"grams":510,"protein":30,"carbs":56,"fat":24}'::jsonb, array['Fresh Vegetables', 'Premium Protein', 'Herbs & Spices']::text[]
  from r, c returning id
)
insert into public.menu_item_options (menu_item_id, name, price_kobo, sort_order) select i.id, v.name, v.price, v.sort from i, (values ('Extra portion', 420000, 0), ('Add cheese', 280000, 1), ('Extra sauce', 150000, 2)) as v(name, price, sort);
with r as (select id from public.restaurants where slug = 'sushi-bar'), c as (select mc.id from public.menu_categories mc join r on mc.restaurant_id = r.id where mc.name = 'Drink'), i as (
  insert into public.menu_items (restaurant_id, category_id, slug, name, description, image_url, price_kobo, rating, review_count, tags, nutrition, ingredients)
  select r.id, c.id, 'orange-smoothie', 'Orange Smoothie', 'Fresh orange juice blended with yogurt and honey', 'https://images.unsplash.com/photo-1622597467836-f3285f2131b8?w=400&h=300&fit=crop', 450000, 4.8, 98, array['Smoothie', 'Healthy', 'Refreshing']::text[], '{}'::jsonb, '{}'::text[]
  from r, c returning id
)
select 1 from i;
with r as (select id from public.restaurants where slug = 'sushi-bar'), c as (select mc.id from public.menu_categories mc join r on mc.restaurant_id = r.id where mc.name = 'Drink'), i as (
  insert into public.menu_items (restaurant_id, category_id, slug, name, description, image_url, price_kobo, rating, review_count, tags, nutrition, ingredients)
  select r.id, c.id, 'avocado-shake', 'Avocado Shake', 'Creamy avocado blended with milk and sweetener', 'https://images.unsplash.com/photo-1577805947697-89e18249d767?w=400&h=300&fit=crop', 520000, 3.7, 76, array['Smoothie', 'Healthy', 'Milk Drinks']::text[], '{}'::jsonb, '{}'::text[]
  from r, c returning id
)
select 1 from i;
with r as (select id from public.restaurants where slug = 'sushi-bar'), c as (select mc.id from public.menu_categories mc join r on mc.restaurant_id = r.id where mc.name = 'Drink'), i as (
  insert into public.menu_items (restaurant_id, category_id, slug, name, description, image_url, price_kobo, rating, review_count, tags, nutrition, ingredients)
  select r.id, c.id, 'ginger-tea', 'Ginger Tea', 'Warm ginger tea with lemon', 'https://images.unsplash.com/photo-1553909489-cd47e9adbef1?w=400&h=300&fit=crop', 240000, 2.9, 44, array['Tea', 'Healthy']::text[], '{}'::jsonb, '{}'::text[]
  from r, c returning id
)
select 1 from i;
with r as (select id from public.restaurants where slug = 'sushi-bar'), c as (select mc.id from public.menu_categories mc join r on mc.restaurant_id = r.id where mc.name = 'Drink'), i as (
  insert into public.menu_items (restaurant_id, category_id, slug, name, description, image_url, price_kobo, rating, review_count, tags, nutrition, ingredients)
  select r.id, c.id, 'detox-green-juice', 'Detox Green Juice', 'Green vegetables and fruits juice', 'https://images.unsplash.com/photo-1615478503562-ec2d8aa0e24e?w=400&h=300&fit=crop', 600000, 4.2, 63, array['Juice', 'Detox', 'Healthy']::text[], '{}'::jsonb, '{}'::text[]
  from r, c returning id
)
select 1 from i;
with r as (select id from public.restaurants where slug = 'sushi-bar'), c as (select mc.id from public.menu_categories mc join r on mc.restaurant_id = r.id where mc.name = 'Drink'), i as (
  insert into public.menu_items (restaurant_id, category_id, slug, name, description, image_url, price_kobo, rating, review_count, tags, nutrition, ingredients)
  select r.id, c.id, 'berry-blast', 'Berry Blast', 'Mixed berries smoothie', 'https://images.unsplash.com/photo-1551024506-0bccd828d307?w=400&h=300&fit=crop', 590000, 4.9, 150, array['Smoothie', 'Healthy']::text[], '{}'::jsonb, '{}'::text[]
  from r, c returning id
)
select 1 from i;
with r as (select id from public.restaurants where slug = 'sushi-bar'), c as (select mc.id from public.menu_categories mc join r on mc.restaurant_id = r.id where mc.name = 'Drink'), i as (
  insert into public.menu_items (restaurant_id, category_id, slug, name, description, image_url, price_kobo, rating, review_count, tags, nutrition, ingredients)
  select r.id, c.id, 'mango-smoothie', 'Mango Smoothie', 'Sweet mango blended smoothie', 'https://images.unsplash.com/photo-1622597467836-f3285f2131b8?w=400&h=300&fit=crop', 480000, 3.8, 112, array['Smoothie', 'Tropical']::text[], '{}'::jsonb, '{}'::text[]
  from r, c returning id
)
select 1 from i;
with r as (select id from public.restaurants where slug = 'sushi-bar'), c as (select mc.id from public.menu_categories mc join r on mc.restaurant_id = r.id where mc.name = 'Drink'), i as (
  insert into public.menu_items (restaurant_id, category_id, slug, name, description, image_url, price_kobo, rating, review_count, tags, nutrition, ingredients)
  select r.id, c.id, 'chamomile-tea', 'Chamomile Tea', 'Calming chamomile tea', 'https://images.unsplash.com/photo-1553909489-cd47e9adbef1?w=400&h=300&fit=crop', 220000, 2.8, 67, array['Tea', 'Relaxing']::text[], '{}'::jsonb, '{}'::text[]
  from r, c returning id
)
select 1 from i;
with r as (select id from public.restaurants where slug = 'sushi-bar'), c as (select mc.id from public.menu_categories mc join r on mc.restaurant_id = r.id where mc.name = 'Drink'), i as (
  insert into public.menu_items (restaurant_id, category_id, slug, name, description, image_url, price_kobo, rating, review_count, tags, nutrition, ingredients)
  select r.id, c.id, 'banana-shake', 'Banana Shake', 'Banana blended with milk', 'https://images.unsplash.com/photo-1577805947697-89e18249d767?w=400&h=300&fit=crop', 490000, 3.5, 98, array['Smoothie', 'Healthy', 'Milk Drinks']::text[], '{}'::jsonb, '{}'::text[]
  from r, c returning id
)
select 1 from i;
with r as (select id from public.restaurants where slug = 'sushi-bar'), c as (select mc.id from public.menu_categories mc join r on mc.restaurant_id = r.id where mc.name = 'Drink'), i as (
  insert into public.menu_items (restaurant_id, category_id, slug, name, description, image_url, price_kobo, rating, review_count, tags, nutrition, ingredients)
  select r.id, c.id, 'carrot-juice', 'Carrot Juice', 'Fresh carrot juice', 'https://images.unsplash.com/photo-1615478503562-ec2d8aa0e24e?w=400&h=300&fit=crop', 550000, 3.1, 134, array['Juice', 'Healthy']::text[], '{}'::jsonb, '{}'::text[]
  from r, c returning id
)
select 1 from i;
with r as (select id from public.restaurants where slug = 'sushi-bar'), c as (select mc.id from public.menu_categories mc join r on mc.restaurant_id = r.id where mc.name = 'Drink'), i as (
  insert into public.menu_items (restaurant_id, category_id, slug, name, description, image_url, price_kobo, rating, review_count, tags, nutrition, ingredients)
  select r.id, c.id, 'strawberry-smoothie', 'Strawberry Smoothie', 'Strawberry blended smoothie', 'https://images.unsplash.com/photo-1551024506-0bccd828d307?w=400&h=300&fit=crop', 520000, 4.3, 156, array['Smoothie', 'Sweet']::text[], '{}'::jsonb, '{}'::text[]
  from r, c returning id
)
select 1 from i;
with r as (select id from public.restaurants where slug = 'sushi-bar'), c as (select mc.id from public.menu_categories mc join r on mc.restaurant_id = r.id where mc.name = 'Drink'), i as (
  insert into public.menu_items (restaurant_id, category_id, slug, name, description, image_url, price_kobo, rating, review_count, tags, nutrition, ingredients)
  select r.id, c.id, 'pineapple-smoothie', 'Pineapple Smoothie', 'Pineapple blended smoothie', 'https://images.unsplash.com/photo-1622597467836-f3285f2131b8?w=400&h=300&fit=crop', 500000, 4.1, 145, array['Smoothie', 'Tropical']::text[], '{}'::jsonb, '{}'::text[]
  from r, c returning id
)
select 1 from i;
with r as (select id from public.restaurants where slug = 'sushi-bar'), c as (select mc.id from public.menu_categories mc join r on mc.restaurant_id = r.id where mc.name = 'Drink'), i as (
  insert into public.menu_items (restaurant_id, category_id, slug, name, description, image_url, price_kobo, rating, review_count, tags, nutrition, ingredients)
  select r.id, c.id, 'peppermint-tea', 'Peppermint Tea', 'Refreshing peppermint tea', 'https://images.unsplash.com/photo-1553909489-cd47e9adbef1?w=400&h=300&fit=crop', 230000, 3.4, 78, array['Tea', 'Refreshing']::text[], '{}'::jsonb, '{}'::text[]
  from r, c returning id
)
select 1 from i;
with r as (select id from public.restaurants where slug = 'sushi-bar'), c as (select mc.id from public.menu_categories mc join r on mc.restaurant_id = r.id where mc.name = 'Drink'), i as (
  insert into public.menu_items (restaurant_id, category_id, slug, name, description, image_url, price_kobo, rating, review_count, tags, nutrition, ingredients)
  select r.id, c.id, 'kiwi-shake', 'Kiwi Shake', 'Kiwi blended shake', 'https://images.unsplash.com/photo-1577805947697-89e18249d767?w=400&h=300&fit=crop', 510000, 3.9, 112, array['Smoothie', 'Healthy']::text[], '{}'::jsonb, '{}'::text[]
  from r, c returning id
)
select 1 from i;
with r as (select id from public.restaurants where slug = 'sushi-bar'), c as (select mc.id from public.menu_categories mc join r on mc.restaurant_id = r.id where mc.name = 'Drink'), i as (
  insert into public.menu_items (restaurant_id, category_id, slug, name, description, image_url, price_kobo, rating, review_count, tags, nutrition, ingredients)
  select r.id, c.id, 'apple-juice', 'Apple Juice', 'Fresh apple juice', 'https://images.unsplash.com/photo-1615478503562-ec2d8aa0e24e?w=400&h=300&fit=crop', 450000, 3, 67, array['Juice', 'Natural']::text[], '{}'::jsonb, '{}'::text[]
  from r, c returning id
)
select 1 from i;
with r as (select id from public.restaurants where slug = 'sushi-bar'), c as (select mc.id from public.menu_categories mc join r on mc.restaurant_id = r.id where mc.name = 'Drink'), i as (
  insert into public.menu_items (restaurant_id, category_id, slug, name, description, image_url, price_kobo, rating, review_count, tags, nutrition, ingredients)
  select r.id, c.id, 'blueberry-smoothie', 'Blueberry Smoothie', 'Blueberry blended smoothie', 'https://images.unsplash.com/photo-1551024506-0bccd828d307?w=400&h=300&fit=crop', 550000, 4.4, 189, array['Smoothie', 'Antioxidant']::text[], '{}'::jsonb, '{}'::text[]
  from r, c returning id
)
select 1 from i;

-- A public promo code for testing checkout discounts.
insert into public.coupons (code, kind, description, percent_off, max_discount_kobo, expires_at) values ('EATEASY10', 'promo', '10% off (max ₦5,000)', 10, 500000, now() + interval '1 year');
