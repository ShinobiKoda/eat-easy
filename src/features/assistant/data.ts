import "server-only";

import { getMenu, getRestaurants } from "@/features/catalog/data";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export type RecommendedDish = {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  imageUrl: string | null;
  priceKobo: number;
  rating: number;
  tags: string[];
  cuisine: string | null;
  isAvailable: boolean;
  restaurant: {
    id: string;
    slug: string;
    name: string;
    currency: string;
  };
};

export type SavedRecommendation = {
  id: string;
  moods: string[];
  budget: string;
  partySize: string;
  preferences: string[];
  reasoning: string | null;
  createdAt: string;
  restaurantName: string | null;
  dishes: RecommendedDish[];
};

export type AssistantRestaurantOption = {
  id: string;
  name: string;
  slug: string;
};

/** Loads all active restaurants and their cached menus for server-side recommendation matching. */
export async function getCatalogIndex() {
  const restaurants = await getRestaurants();
  const menus = (await Promise.all(restaurants.map((r) => getMenu(r.slug)))).filter((m) => m !== null);

  const allDishes: RecommendedDish[] = [];
  const dishById = new Map<string, RecommendedDish>();
  const restaurantById = new Map(restaurants.map((r) => [r.id, r]));

  for (const menu of menus) {
    for (const item of menu.items) {
      const dish: RecommendedDish = {
        id: item.id,
        slug: item.slug,
        name: item.name,
        description: item.description,
        imageUrl: item.imageUrl,
        priceKobo: item.priceKobo,
        rating: item.rating,
        tags: item.tags,
        cuisine: item.cuisine,
        isAvailable: item.isAvailable,
        restaurant: {
          id: menu.restaurant.id,
          slug: menu.restaurant.slug,
          name: menu.restaurant.name,
          currency: menu.restaurant.currency,
        },
      };
      allDishes.push(dish);
      dishById.set(dish.id, dish);
    }
  }

  return { restaurants, restaurantById, allDishes, dishById };
}

export async function getAssistantPageData(): Promise<{
  restaurants: AssistantRestaurantOption[];
  history: SavedRecommendation[];
}> {
  const user = await requireUser();
  const supabase = await createClient();

  const [catalog, recsRes] = await Promise.all([
    getCatalogIndex(),
    supabase
      .from("recommendations")
      .select("id, restaurant_id, moods, budget, party_size, preferences, menu_item_ids, reasoning, created_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(15),
  ]);

  if (recsRes.error) throw recsRes.error;

  const history: SavedRecommendation[] = recsRes.data.map((row) => ({
    id: row.id,
    moods: row.moods,
    budget: row.budget,
    partySize: row.party_size,
    preferences: row.preferences,
    reasoning: row.reasoning,
    createdAt: row.created_at,
    restaurantName: row.restaurant_id ? (catalog.restaurantById.get(row.restaurant_id)?.name ?? null) : null,
    dishes: row.menu_item_ids
      .map((id) => catalog.dishById.get(id))
      .filter((d): d is RecommendedDish => Boolean(d)),
  }));

  return {
    restaurants: catalog.restaurants.map((r) => ({ id: r.id, name: r.name, slug: r.slug })),
    history,
  };
}

