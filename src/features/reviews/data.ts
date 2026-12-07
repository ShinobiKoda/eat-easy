import "server-only";

import { getCurrentUser } from "@/lib/auth";
import { paginateMeta } from "@/lib/pagination";
import { createPublicClient } from "@/lib/supabase/public";
import { createClient } from "@/lib/supabase/server";
import { computeReviewDistribution, type ReviewDistribution } from "./rating-math";

export const REVIEWS_PAGE_SIZE = 6;

export type DishReviewItem = {
  id: string;
  userId: string;
  reviewerName: string;
  rating: number;
  comment: string | null;
  createdAt: string;
  updatedAt: string;
};

export type DishReviewsPageData = {
  reviews: DishReviewItem[];
  total: number;
  page: number;
  totalPages: number;
  pageSize: number;
  distribution: ReviewDistribution;
  signedIn: boolean;
  currentUserId: string | null;
  canReview: boolean;
  myReview: DishReviewItem | null;
};

export async function getDishReviewsPage({
  menuItemId,
  page = 1,
  pageSize = REVIEWS_PAGE_SIZE,
}: {
  menuItemId: string;
  page?: number;
  pageSize?: number;
}): Promise<DishReviewsPageData> {
  const pub = createPublicClient();
  const initialFrom = (Math.max(1, page) - 1) * pageSize;
  const initialTo = initialFrom + pageSize - 1;

  const [user, listRes, distRes] = await Promise.all([
    getCurrentUser(),
    pub
      .from("dish_reviews")
      .select("id, user_id, reviewer_name, rating, comment, created_at, updated_at", { count: "exact" })
      .eq("menu_item_id", menuItemId)
      .order("created_at", { ascending: false })
      .range(initialFrom, initialTo),
    pub.from("dish_reviews").select("rating").eq("menu_item_id", menuItemId),
  ]);

  if (listRes.error) throw listRes.error;
  if (distRes.error) throw distRes.error;

  const total = listRes.count ?? 0;
  const meta = paginateMeta(total, page, pageSize);
  let rows = listRes.data;

  if (total > 0 && meta.page !== Math.max(1, page)) {
    const clampedRes = await pub
      .from("dish_reviews")
      .select("id, user_id, reviewer_name, rating, comment, created_at, updated_at")
      .eq("menu_item_id", menuItemId)
      .order("created_at", { ascending: false })
      .range(meta.from, meta.to);
    if (clampedRes.error) throw clampedRes.error;
    rows = clampedRes.data;
  }

  let canReview = false;
  let myReview: DishReviewItem | null = null;

  if (user) {
    const supabase = await createClient();
    const [eligibleRes, ownRes] = await Promise.all([
      supabase
        .from("orders")
        .select("id, order_items!inner(menu_item_id)", { count: "exact", head: true })
        .eq("user_id", user.id)
        .eq("status", "completed")
        .eq("order_items.menu_item_id", menuItemId),
      supabase
        .from("dish_reviews")
        .select("id, user_id, reviewer_name, rating, comment, created_at, updated_at")
        .eq("user_id", user.id)
        .eq("menu_item_id", menuItemId)
        .maybeSingle(),
    ]);
    if (!eligibleRes.error) {
      canReview = (eligibleRes.count ?? 0) > 0;
    }
    if (!ownRes.error && ownRes.data) {
      myReview = {
        id: ownRes.data.id,
        userId: ownRes.data.user_id,
        reviewerName: ownRes.data.reviewer_name,
        rating: ownRes.data.rating,
        comment: ownRes.data.comment,
        createdAt: ownRes.data.created_at,
        updatedAt: ownRes.data.updated_at,
      };
    }
  }

  return {
    reviews: rows.map((r) => ({
      id: r.id,
      userId: r.user_id,
      reviewerName: r.reviewer_name,
      rating: r.rating,
      comment: r.comment,
      createdAt: r.created_at,
      updatedAt: r.updated_at,
    })),
    total: meta.total,
    page: meta.page,
    totalPages: meta.totalPages,
    pageSize: meta.pageSize,
    distribution: computeReviewDistribution(distRes.data.map((d) => d.rating)),
    signedIn: Boolean(user),
    currentUserId: user?.id ?? null,
    canReview,
    myReview,
  };
}

export async function getMyReviewsForItems(menuItemIds: readonly string[]): Promise<
  Record<string, { id: string; rating: number; comment: string | null }>
> {
  const uniqueIds = [...new Set(menuItemIds.filter(Boolean))];
  if (uniqueIds.length === 0) return {};

  const user = await getCurrentUser();
  if (!user) return {};

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("dish_reviews")
    .select("id, menu_item_id, rating, comment")
    .eq("user_id", user.id)
    .in("menu_item_id", uniqueIds);

  if (error) {
    console.warn("[reviews] getMyReviewsForItems failed", error.message);
    return {};
  }

  const out: Record<string, { id: string; rating: number; comment: string | null }> = {};
  for (const row of data) {
    out[row.menu_item_id] = { id: row.id, rating: row.rating, comment: row.comment };
  }
  return out;
}

