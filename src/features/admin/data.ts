import "server-only";

import { z } from "zod";
import { requireRole } from "@/lib/auth";
import { paginateMeta } from "@/lib/pagination";
import type { Database } from "@/lib/supabase/database.types";
import { createClient } from "@/lib/supabase/server";
import type { AdminMenuCategory, AdminMenuItem, AdminMenuStats } from "./menu-types";
import { ADMIN_MENU_ITEM_SELECT, toAdminMenuItem } from "./menu-utils";

type OrderStatus = Database["public"]["Enums"]["order_status"];

export type DashboardStats = {
  days: number;
  currency: string;
  revenue_kobo: number;
  revenue_prev_kobo: number;
  orders: number;
  orders_prev: number;
  avg_order_kobo: number;
  new_customers: number;
  new_customers_prev: number;
  active_orders: number;
  daily: { day: string; revenue_kobo: number; orders: number }[];
  top_items: { name: string; quantity: number; revenue_kobo: number }[];
  by_restaurant: { name: string; orders: number; revenue_kobo: number }[];
  status_counts: Partial<Record<OrderStatus, number>>;
  fulfillment: {
    deliveryOrders: number;
    pickupOrders: number;
  };
  economics: {
    totalDiscountsKobo: number;
    totalTipsKobo: number;
    pointsEarned: number;
    pointsRedeemed: number;
  };
  hourly: { hour: number; orders: number; revenueKobo: number }[];
};

export async function getDashboardStats(days: number): Promise<DashboardStats> {
  await requireRole("admin");
  const safeDays = Math.min(Math.max(days || 30, 1), 365);
  const now = new Date();
  const since = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - (safeDays - 1)),
  ).toISOString();

  const supabase = await createClient();
  const [rpcRes, paidOrdersRes, rewardTxRes] = await Promise.all([
    supabase.rpc("admin_dashboard", { p_days: safeDays }),
    supabase
      .from("orders")
      .select("delivery_address, discount_kobo, tip_kobo, total_kobo, paid_at")
      .gte("paid_at", since)
      .in("status", ["paid", "preparing", "ready", "completed"]),
    supabase
      .from("reward_transactions")
      .select("kind, points")
      .gte("created_at", since),
  ]);

  if (rpcRes.error) throw rpcRes.error;
  if (paidOrdersRes.error) throw paidOrdersRes.error;
  if (rewardTxRes.error) throw rewardTxRes.error;

  const base = rpcRes.data as unknown as Omit<DashboardStats, "fulfillment" | "economics" | "hourly">;

  let deliveryOrders = 0;
  let pickupOrders = 0;
  let totalDiscountsKobo = 0;
  let totalTipsKobo = 0;
  const hourly = Array.from({ length: 24 }, (_, hour) => ({ hour, orders: 0, revenueKobo: 0 }));

  for (const o of paidOrdersRes.data) {
    if (o.delivery_address) deliveryOrders++;
    else pickupOrders++;
    totalDiscountsKobo += o.discount_kobo;
    totalTipsKobo += o.tip_kobo;
    if (o.paid_at) {
      // Nigeria (WAT) is UTC+1 year-round.
      const hour = (new Date(o.paid_at).getUTCHours() + 1) % 24;
      hourly[hour].orders += 1;
      hourly[hour].revenueKobo += o.total_kobo;
    }
  }

  let pointsEarned = 0;
  let pointsRedeemed = 0;
  for (const tx of rewardTxRes.data) {
    if (tx.kind === "order_earned" && tx.points > 0) pointsEarned += tx.points;
    else if (tx.kind === "coupon_redeemed" && tx.points < 0) pointsRedeemed += Math.abs(tx.points);
  }

  return {
    ...base,
    fulfillment: { deliveryOrders, pickupOrders },
    economics: { totalDiscountsKobo, totalTipsKobo, pointsEarned, pointsRedeemed },
    hourly,
  };
}

export const ORDERS_PAGE_SIZE = 25;
export const ORDER_STATUSES: OrderStatus[] = ["pending_payment", "paid", "preparing", "ready", "completed", "cancelled", "payment_failed"];

export async function getAdminOrders({ status, q, page }: { status?: OrderStatus; q?: string; page: number }) {
  await requireRole("admin");
  const supabase = await createClient();
  let query = supabase
    .from("orders")
    .select(
      "id, reference, status, total_kobo, currency, created_at, guest_name, guest_email, restaurants (name), profiles (full_name, email)",
      { count: "exact" },
    )
    .order("created_at", { ascending: false })
    .range((page - 1) * ORDERS_PAGE_SIZE, page * ORDERS_PAGE_SIZE - 1);
  if (status) query = query.eq("status", status);
  if (q) query = query.ilike("reference", `%${q.replace(/[%_]/g, "")}%`);
  const { data, error, count } = await query;
  if (error) throw error;
  return { orders: data, total: count ?? 0 };
}

export const ADMIN_MENU_PAGE_SIZE = 15;

export type AdminMenuAvailabilityFilter = "all" | "available" | "sold_out";

export async function getAdminMenu({
  slug,
  q,
  categoryId,
  availability = "all",
  page = 1,
}: {
  slug?: string;
  q?: string;
  categoryId?: string;
  availability?: AdminMenuAvailabilityFilter;
  page?: number;
} = {}): Promise<{
  restaurants: { id: string; slug: string; name: string; currency: string; is_active: boolean }[];
  current: { id: string; slug: string; name: string; currency: string; is_active: boolean } | null;
  categories: AdminMenuCategory[];
  items: AdminMenuItem[];
  stats: AdminMenuStats;
  total: number;
  page: number;
  totalPages: number;
}> {
  await requireRole("admin");
  const supabase = await createClient();
  const { data: restaurants, error } = await supabase
    .from("restaurants")
    .select("id, slug, name, currency, is_active")
    .order("name");
  if (error) throw error;
  const current = restaurants.find((r) => r.slug === slug) ?? restaurants[0] ?? null;
  if (!current) {
    return {
      restaurants,
      current: null,
      categories: [],
      items: [],
      stats: { totalDishes: 0, availableDishes: 0, soldOutDishes: 0 },
      total: 0,
      page: 1,
      totalPages: 1,
    };
  }

  const trimmedQ = q?.trim() ?? "";
  const safeQ = trimmedQ.replace(/[%_,()]/g, "");
  const validCategoryUuid = categoryId && z.uuid().safeParse(categoryId).success ? categoryId : null;
  const uncategorizedOnly = categoryId === "uncategorized";

  const buildItemsQuery = (from: number, to: number) => {
    let query = supabase
      .from("menu_items")
      .select(ADMIN_MENU_ITEM_SELECT, { count: "exact" })
      .eq("restaurant_id", current.id)
      .order("name")
      .range(from, to);

    if (safeQ) {
      query = query.or(`name.ilike.%${safeQ}%,cuisine.ilike.%${safeQ}%`);
    }
    if (uncategorizedOnly) {
      query = query.is("category_id", null);
    } else if (validCategoryUuid) {
      query = query.eq("category_id", validCategoryUuid);
    }
    if (availability === "available") {
      query = query.eq("is_available", true);
    } else if (availability === "sold_out") {
      query = query.eq("is_available", false);
    }
    return query;
  };

  const initialFrom = (Math.max(1, page) - 1) * ADMIN_MENU_PAGE_SIZE;
  const initialTo = initialFrom + ADMIN_MENU_PAGE_SIZE - 1;

  const [catsRes, countsRes, firstItemsRes] = await Promise.all([
    supabase
      .from("menu_categories")
      .select("id, restaurant_id, name, sort_order")
      .eq("restaurant_id", current.id)
      .order("sort_order")
      .order("name"),
    supabase.from("menu_items").select("category_id, is_available").eq("restaurant_id", current.id),
    buildItemsQuery(initialFrom, initialTo),
  ]);

  if (catsRes.error) throw catsRes.error;
  if (countsRes.error) throw countsRes.error;
  if (firstItemsRes.error) throw firstItemsRes.error;

  const categoryCounts = new Map<string, number>();
  let availableDishes = 0;
  let soldOutDishes = 0;
  for (const row of countsRes.data) {
    if (row.is_available) availableDishes++;
    else soldOutDishes++;
    if (row.category_id) {
      categoryCounts.set(row.category_id, (categoryCounts.get(row.category_id) ?? 0) + 1);
    }
  }

  const categories: AdminMenuCategory[] = catsRes.data.map((c) => ({
    ...c,
    item_count: categoryCounts.get(c.id) ?? 0,
  }));

  const total = firstItemsRes.count ?? 0;
  const meta = paginateMeta(total, page, ADMIN_MENU_PAGE_SIZE);
  let itemRows = firstItemsRes.data;
  if (total > 0 && meta.page !== Math.max(1, page)) {
    const clampedRes = await buildItemsQuery(meta.from, meta.to);
    if (clampedRes.error) throw clampedRes.error;
    itemRows = clampedRes.data;
  }

  return {
    restaurants,
    current,
    categories,
    items: itemRows.map(toAdminMenuItem),
    stats: {
      totalDishes: countsRes.data.length,
      availableDishes,
      soldOutDishes,
    },
    total: meta.total,
    page: meta.page,
    totalPages: meta.totalPages,
  };
}

export const USERS_PAGE_SIZE = 25;

export async function getAdminUsers({ q, page = 1 }: { q?: string; page?: number } = {}) {
  const me = await requireRole("admin");
  const supabase = await createClient();
  const buildQuery = (from: number, to: number) => {
    let query = supabase
      .from("profiles")
      .select("id, email, full_name, phone, role, created_at", { count: "exact" })
      .order("created_at", { ascending: false })
      .range(from, to);
    if (q) {
      const term = q.replace(/[%_,()]/g, "");
      query = query.or(`email.ilike.%${term}%,full_name.ilike.%${term}%`);
    }
    return query;
  };

  const initialFrom = (Math.max(1, page) - 1) * USERS_PAGE_SIZE;
  const initialTo = initialFrom + USERS_PAGE_SIZE - 1;
  const firstRes = await buildQuery(initialFrom, initialTo);
  if (firstRes.error) throw firstRes.error;

  const total = firstRes.count ?? 0;
  const meta = paginateMeta(total, page, USERS_PAGE_SIZE);
  let users = firstRes.data;
  if (total > 0 && meta.page !== Math.max(1, page)) {
    const clampedRes = await buildQuery(meta.from, meta.to);
    if (clampedRes.error) throw clampedRes.error;
    users = clampedRes.data;
  }

  return { users, meId: me.id, total: meta.total, page: meta.page, totalPages: meta.totalPages };
}

export async function getAdminCoupons() {
  await requireRole("admin");
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("coupons")
    .select("id, code, kind, description, percent_off, amount_off_kobo, max_discount_kobo, min_subtotal_kobo, expires_at, usage_limit, used_count, user_id, created_at")
    .is("user_id", null)
    .order("created_at", { ascending: false });
  if (error) throw error;

  const { count: personal } = await supabase.from("coupons").select("id", { count: "exact", head: true }).not("user_id", "is", null);
  return { promos: data, personalCount: personal ?? 0 };
}
