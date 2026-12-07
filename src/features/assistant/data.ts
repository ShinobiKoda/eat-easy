import "server-only";

import { getCatalogIndex, type CatalogDish } from "@/features/catalog/data";
import { requireUser } from "@/lib/auth";
import { paginateMeta } from "@/lib/pagination";
import { createClient } from "@/lib/supabase/server";

export { getCatalogIndex };

export const HISTORY_PAGE_SIZE = 6;

export type RecommendedDish = Pick<
  CatalogDish,
  "id" | "slug" | "name" | "description" | "imageUrl" | "priceKobo" | "rating" | "tags" | "cuisine" | "isAvailable" | "restaurant"
>;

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

export async function getAssistantPageData({
  historyPage = 1,
  pageSize = HISTORY_PAGE_SIZE,
}: {
  historyPage?: number;
  pageSize?: number;
} = {}): Promise<{
  restaurants: AssistantRestaurantOption[];
  history: SavedRecommendation[];
  historyTotal: number;
  historyPage: number;
  historyTotalPages: number;
  historyPageSize: number;
}> {
  const user = await requireUser();
  const supabase = await createClient();
  const initialFrom = (Math.max(1, historyPage) - 1) * pageSize;
  const initialTo = initialFrom + pageSize - 1;

  const [catalog, recsRes] = await Promise.all([
    getCatalogIndex(),
    supabase
      .from("recommendations")
      .select("id, restaurant_id, moods, budget, party_size, preferences, menu_item_ids, reasoning, created_at", {
        count: "exact",
      })
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .range(initialFrom, initialTo),
  ]);

  if (recsRes.error) throw recsRes.error;

  const historyTotal = recsRes.count ?? 0;
  const meta = paginateMeta(historyTotal, historyPage, pageSize);
  let rows = recsRes.data;

  if (historyTotal > 0 && meta.page !== Math.max(1, historyPage)) {
    const clamped = await supabase
      .from("recommendations")
      .select("id, restaurant_id, moods, budget, party_size, preferences, menu_item_ids, reasoning, created_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .range(meta.from, meta.to);
    if (clamped.error) throw clamped.error;
    rows = clamped.data;
  }

  const history: SavedRecommendation[] = rows.map((row) => ({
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
      .filter((d): d is CatalogDish => Boolean(d)),
  }));

  return {
    restaurants: catalog.restaurants.map((r) => ({ id: r.id, name: r.name, slug: r.slug })),
    history,
    historyTotal: meta.total,
    historyPage: meta.page,
    historyTotalPages: meta.totalPages,
    historyPageSize: meta.pageSize,
  };
}

