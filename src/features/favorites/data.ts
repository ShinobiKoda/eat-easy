import "server-only";

import { getCatalogIndex, type CatalogDish, type Restaurant } from "@/features/catalog/data";
import { getCurrentUser, requireUser } from "@/lib/auth";
import { paginateMeta } from "@/lib/pagination";
import { createClient } from "@/lib/supabase/server";

export const FAVORITES_PAGE_SIZE = 12;

export type FavoriteFilter = "all" | "dish" | "restaurant";

export type FavoriteEntry =
  | {
      id: string;
      createdAt: string;
      kind: "restaurant";
      restaurant: Restaurant;
    }
  | {
      id: string;
      createdAt: string;
      kind: "dish";
      dish: CatalogDish;
    };

export async function getMyFavoriteIds(): Promise<{
  signedIn: boolean;
  restaurantIds: string[];
  dishIds: string[];
}> {
  const user = await getCurrentUser();
  if (!user) return { signedIn: false, restaurantIds: [], dishIds: [] };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("favorites")
    .select("restaurant_id, menu_item_id")
    .eq("user_id", user.id);

  if (error) throw error;

  const restaurantIds: string[] = [];
  const dishIds: string[] = [];
  for (const row of data) {
    if (row.restaurant_id) restaurantIds.push(row.restaurant_id);
    else if (row.menu_item_id) dishIds.push(row.menu_item_id);
  }

  return { signedIn: true, restaurantIds, dishIds };
}

function hydrateRows(
  rows: { id: string; restaurant_id: string | null; menu_item_id: string | null; created_at: string }[],
  catalog: Awaited<ReturnType<typeof getCatalogIndex>>,
): FavoriteEntry[] {
  const entries: FavoriteEntry[] = [];
  for (const row of rows) {
    if (row.restaurant_id) {
      const restaurant = catalog.restaurantById.get(row.restaurant_id);
      if (restaurant) {
        entries.push({ id: row.id, createdAt: row.created_at, kind: "restaurant", restaurant });
      }
    } else if (row.menu_item_id) {
      const dish = catalog.dishById.get(row.menu_item_id);
      if (dish) {
        entries.push({ id: row.id, createdAt: row.created_at, kind: "dish", dish });
      }
    }
  }
  return entries;
}

export async function getMyFavoritesPage({
  filter = "all",
  page = 1,
  pageSize = FAVORITES_PAGE_SIZE,
}: {
  filter?: FavoriteFilter;
  page?: number;
  pageSize?: number;
} = {}) {
  const user = await requireUser();
  const supabase = await createClient();

  const buildQuery = (from: number, to: number) => {
    let q = supabase
      .from("favorites")
      .select("id, restaurant_id, menu_item_id, created_at", { count: "exact" })
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .range(from, to);

    if (filter === "dish") q = q.not("menu_item_id", "is", null);
    else if (filter === "restaurant") q = q.not("restaurant_id", "is", null);
    return q;
  };

  const initialMeta = paginateMeta(0, page, pageSize);
  const firstFrom = (Math.max(1, page) - 1) * initialMeta.pageSize;
  const firstTo = firstFrom + initialMeta.pageSize - 1;

  const [catalog, firstRes] = await Promise.all([
    getCatalogIndex(),
    buildQuery(firstFrom, firstTo),
  ]);
  if (firstRes.error) throw firstRes.error;

  const total = firstRes.count ?? 0;
  const meta = paginateMeta(total, page, pageSize);

  let rows = firstRes.data;
  if (total > 0 && meta.page !== Math.max(1, page)) {
    const clampedRes = await buildQuery(meta.from, meta.to);
    if (clampedRes.error) throw clampedRes.error;
    rows = clampedRes.data;
  }

  return {
    items: hydrateRows(rows, catalog),
    total: meta.total,
    page: meta.page,
    totalPages: meta.totalPages,
    pageSize: meta.pageSize,
  };
}

export async function getMyFavoritesPreview(limit = 6) {
  const user = await requireUser();
  const supabase = await createClient();

  const [catalog, res] = await Promise.all([
    getCatalogIndex(),
    supabase
      .from("favorites")
      .select("id, restaurant_id, menu_item_id, created_at", { count: "exact" })
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(limit),
  ]);

  if (res.error) throw res.error;

  return {
    items: hydrateRows(res.data, catalog),
    total: res.count ?? 0,
  };
}

