import "server-only";

import { getCatalogIndex, type CatalogDish } from "@/features/catalog/data";
import {
  sanitizeAllergens,
  sanitizeDietaryTags,
  type AllergenId,
  type DietaryId,
} from "@/features/dietary/constants";
import { getCurrentUser } from "@/lib/auth";
import { hasUsedGuestAiTrial } from "@/lib/guest";
import { paginateMeta } from "@/lib/pagination";
import { createClient } from "@/lib/supabase/server";

export { getCatalogIndex };

export const HISTORY_PAGE_SIZE = 6;

export type RecommendedDish = Pick<
  CatalogDish,
  | "id"
  | "slug"
  | "name"
  | "description"
  | "imageUrl"
  | "priceKobo"
  | "rating"
  | "tags"
  | "ingredients"
  | "cuisine"
  | "categoryName"
  | "isAvailable"
  | "restaurant"
>;

export type SavedRecommendation = {
  id: string;
  mode: "picks" | "combo";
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
  isGuest: boolean;
  guestTrialUsed: boolean;
  history: SavedRecommendation[];
  historyTotal: number;
  historyPage: number;
  historyTotalPages: number;
  historyPageSize: number;
  allergens: AllergenId[];
  dietaryTags: DietaryId[];
}> {
  const user = await getCurrentUser();
  if (!user) {
    const [catalog, guestTrialUsed] = await Promise.all([getCatalogIndex(), hasUsedGuestAiTrial()]);
    return {
      restaurants: catalog.restaurants.map((r) => ({ id: r.id, name: r.name, slug: r.slug })),
      isGuest: true,
      guestTrialUsed,
      history: [],
      historyTotal: 0,
      historyPage: 1,
      historyTotalPages: 1,
      historyPageSize: pageSize,
      allergens: [],
      dietaryTags: [],
    };
  }

  const supabase = await createClient();
  const initialFrom = (Math.max(1, historyPage) - 1) * pageSize;
  const initialTo = initialFrom + pageSize - 1;

  const [catalog, recsRes, profileRes] = await Promise.all([
    getCatalogIndex(),
    supabase
      .from("recommendations")
      .select("id, mode, restaurant_id, moods, budget, party_size, preferences, menu_item_ids, reasoning, created_at", {
        count: "exact",
      })
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .range(initialFrom, initialTo),
    supabase.from("profiles").select("allergens, dietary_tags").eq("id", user.id).maybeSingle(),
  ]);

  if (recsRes.error) throw recsRes.error;
  if (profileRes.error) throw profileRes.error;

  const historyTotal = recsRes.count ?? 0;
  const meta = paginateMeta(historyTotal, historyPage, pageSize);
  let rows = recsRes.data;

  if (historyTotal > 0 && meta.page !== Math.max(1, historyPage)) {
    const clamped = await supabase
      .from("recommendations")
      .select("id, mode, restaurant_id, moods, budget, party_size, preferences, menu_item_ids, reasoning, created_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .range(meta.from, meta.to);
    if (clamped.error) throw clamped.error;
    rows = clamped.data;
  }

  const history: SavedRecommendation[] = rows.map((row) => ({
    id: row.id,
    mode: row.mode === "combo" ? "combo" : "picks",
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
    isGuest: false,
    guestTrialUsed: false,
    history,
    historyTotal: meta.total,
    historyPage: meta.page,
    historyTotalPages: meta.totalPages,
    historyPageSize: meta.pageSize,
    allergens: sanitizeAllergens(profileRes.data?.allergens),
    dietaryTags: sanitizeDietaryTags(profileRes.data?.dietary_tags),
  };
}

