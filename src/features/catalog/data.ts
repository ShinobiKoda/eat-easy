import "server-only";

import { cacheLife, cacheTag } from "next/cache";
import { createPublicClient } from "@/lib/supabase/public";

export const CATALOG_TAG = "catalog";

export type Restaurant = {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  address: string;
  latitude: number | null;
  longitude: number | null;
  imageUrl: string | null;
  currency: string;
};

export type MenuOption = { id: string; name: string; priceKobo: number };

export type MenuItem = {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  imageUrl: string | null;
  priceKobo: number;
  rating: number;
  reviewCount: number;
  tags: string[];
  nutrition: { kcal?: number; grams?: number; protein?: number; carbs?: number; fat?: number };
  /** Measured lines, e.g. "3/4 cup soy sauce". */
  ingredients: string[];
  cuisine: string | null;
  /** Cooking steps in order. */
  method: string[];
  sourceUrl: string | null;
  isAvailable: boolean;
  categoryId: string | null;
  options: MenuOption[];
};

export type Menu = {
  restaurant: Restaurant;
  categories: { id: string; name: string }[];
  items: MenuItem[];
};

export async function getRestaurants(): Promise<Restaurant[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(CATALOG_TAG);

  const { data, error } = await createPublicClient()
    .from("restaurants")
    .select("id, slug, name, description, address, latitude, longitude, image_url, currency")
    .eq("is_active", true)
    .order("name");
  if (error) throw error;

  return data.map((r) => ({
    id: r.id,
    slug: r.slug,
    name: r.name,
    description: r.description,
    address: r.address,
    latitude: r.latitude,
    longitude: r.longitude,
    imageUrl: r.image_url,
    currency: r.currency,
  }));
}

export async function getMenu(slug: string): Promise<Menu | null> {
  "use cache";
  cacheLife("hours");
  cacheTag(CATALOG_TAG, `${CATALOG_TAG}:${slug}`);

  const supabase = createPublicClient();
  const { data: r, error } = await supabase
    .from("restaurants")
    .select(
      `id, slug, name, description, address, latitude, longitude, image_url, currency,
       menu_categories (id, name, sort_order),
       menu_items (id, slug, name, description, image_url, price_kobo, rating, review_count, tags,
                   nutrition, ingredients, cuisine, method, source_url, is_available, category_id,
                   menu_item_options (id, name, price_kobo, is_available, sort_order))`,
    )
    .eq("slug", slug)
    .eq("is_active", true)
    .maybeSingle();
  if (error) throw error;
  if (!r) return null;

  return {
    restaurant: {
      id: r.id,
      slug: r.slug,
      name: r.name,
      description: r.description,
      address: r.address,
      latitude: r.latitude,
      longitude: r.longitude,
      imageUrl: r.image_url,
      currency: r.currency,
    },
    categories: [...r.menu_categories]
      .sort((a, b) => a.sort_order - b.sort_order)
      .map((c) => ({ id: c.id, name: c.name })),
    items: [...r.menu_items]
      .sort((a, b) => Number(b.rating) - Number(a.rating) || a.name.localeCompare(b.name))
      .map((i) => ({
        id: i.id,
        slug: i.slug,
        name: i.name,
        description: i.description,
        imageUrl: i.image_url,
        priceKobo: i.price_kobo,
        rating: Number(i.rating),
        reviewCount: i.review_count,
        tags: i.tags,
        nutrition: (i.nutrition ?? {}) as MenuItem["nutrition"],
        ingredients: i.ingredients,
        cuisine: i.cuisine,
        method: i.method,
        sourceUrl: i.source_url,
        isAvailable: i.is_available,
        categoryId: i.category_id,
        options: [...i.menu_item_options]
          .filter((o) => o.is_available)
          .sort((a, b) => a.sort_order - b.sort_order)
          .map((o) => ({ id: o.id, name: o.name, priceKobo: o.price_kobo })),
      })),
  };
}

export type DishDetail = {
  restaurant: Restaurant;
  item: MenuItem;
  categoryName: string | null;
  related: MenuItem[];
};

export async function getDish(restaurantSlug: string, dishSlug: string): Promise<DishDetail | null> {
  const menu = await getMenu(restaurantSlug);
  if (!menu) return null;

  const item = menu.items.find((i) => i.slug === dishSlug);
  if (!item) return null;

  const categoryName = item.categoryId
    ? (menu.categories.find((c) => c.id === item.categoryId)?.name ?? null)
    : null;

  const itemTags = new Set(item.tags);
  const related = menu.items
    .filter((other) => other.id !== item.id && other.isAvailable)
    .map((other) => {
      let score = other.rating;
      if (item.categoryId && other.categoryId === item.categoryId) score += 3;
      for (const t of other.tags) {
        if (itemTags.has(t)) score += 1.5;
      }
      return { other, score };
    })
    .sort((a, b) => b.score - a.score || b.other.reviewCount - a.other.reviewCount)
    .slice(0, 4)
    .map((entry) => entry.other);

  return {
    restaurant: menu.restaurant,
    item,
    categoryName,
    related,
  };
}

export type CatalogDish = {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  imageUrl: string | null;
  priceKobo: number;
  rating: number;
  reviewCount: number;
  tags: string[];
  ingredients: string[];
  cuisine: string | null;
  isAvailable: boolean;
  categoryId: string | null;
  categoryName?: string | null;
  restaurant: {
    id: string;
    slug: string;
    name: string;
    currency: string;
    latitude: number | null;
    longitude: number | null;
  };
};

export type CatalogIndex = {
  restaurants: Restaurant[];
  restaurantById: Map<string, Restaurant>;
  allDishes: CatalogDish[];
  dishById: Map<string, CatalogDish>;
};

/** Loads all active restaurants and their cached menus for server-side search, favorites, and assistant matching. */
export async function getCatalogIndex(): Promise<CatalogIndex> {
  const restaurants = await getRestaurants();
  const menus = (await Promise.all(restaurants.map((r) => getMenu(r.slug)))).filter((m) => m !== null);

  const allDishes: CatalogDish[] = [];
  const dishById = new Map<string, CatalogDish>();
  const restaurantById = new Map(restaurants.map((r) => [r.id, r]));

  for (const menu of menus) {
    const catNameById = new Map(menu.categories.map((c) => [c.id, c.name]));
    for (const item of menu.items) {
      const dish: CatalogDish = {
        id: item.id,
        slug: item.slug,
        name: item.name,
        description: item.description,
        imageUrl: item.imageUrl,
        priceKobo: item.priceKobo,
        rating: item.rating,
        reviewCount: item.reviewCount,
        tags: item.tags,
        ingredients: item.ingredients,
        cuisine: item.cuisine,
        isAvailable: item.isAvailable,
        categoryId: item.categoryId,
        categoryName: item.categoryId ? (catNameById.get(item.categoryId) ?? null) : null,
        restaurant: {
          id: menu.restaurant.id,
          slug: menu.restaurant.slug,
          name: menu.restaurant.name,
          currency: menu.restaurant.currency,
          latitude: menu.restaurant.latitude,
          longitude: menu.restaurant.longitude,
        },
      };
      allDishes.push(dish);
      dishById.set(dish.id, dish);
    }
  }

  return { restaurants, restaurantById, allDishes, dishById };
}

export type SitemapCatalogEntry = {
  slug: string;
  updatedAt: string;
  dishes: { slug: string; updatedAt: string }[];
};

export async function getSitemapCatalog(): Promise<SitemapCatalogEntry[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(CATALOG_TAG);

  const { data, error } = await createPublicClient()
    .from("restaurants")
    .select("slug, updated_at, menu_items (slug, updated_at)")
    .eq("is_active", true)
    .order("name");
  if (error) throw error;

  return data.map((r) => ({
    slug: r.slug,
    updatedAt: r.updated_at,
    dishes: r.menu_items.map((d) => ({ slug: d.slug, updatedAt: d.updated_at })),
  }));
}
