import "server-only";

import { requireRole } from "@/lib/auth";
import type { Database } from "@/lib/supabase/database.types";
import { createClient } from "@/lib/supabase/server";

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
};

export async function getDashboardStats(days: number) {
  await requireRole("admin");
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("admin_dashboard", { p_days: days });
  if (error) throw error;
  return data as unknown as DashboardStats;
}

export const ORDERS_PAGE_SIZE = 25;
export const ORDER_STATUSES: OrderStatus[] = ["pending_payment", "paid", "preparing", "ready", "completed", "cancelled", "payment_failed"];

export async function getAdminOrders({ status, q, page }: { status?: OrderStatus; q?: string; page: number }) {
  await requireRole("admin");
  const supabase = await createClient();
  let query = supabase
    .from("orders")
    .select("id, reference, status, total_kobo, currency, created_at, restaurants (name), profiles (full_name, email)", { count: "exact" })
    .order("created_at", { ascending: false })
    .range((page - 1) * ORDERS_PAGE_SIZE, page * ORDERS_PAGE_SIZE - 1);
  if (status) query = query.eq("status", status);
  if (q) query = query.ilike("reference", `%${q.replace(/[%_]/g, "")}%`);
  const { data, error, count } = await query;
  if (error) throw error;
  return { orders: data, total: count ?? 0 };
}

export async function getAdminMenu(slug?: string) {
  await requireRole("admin");
  const supabase = await createClient();
  const { data: restaurants, error } = await supabase.from("restaurants").select("id, slug, name, currency, is_active").order("name");
  if (error) throw error;
  const current = restaurants.find((r) => r.slug === slug) ?? restaurants[0];
  if (!current) return { restaurants, current: null, items: [] };

  const { data: items, error: itemsError } = await supabase
    .from("menu_items")
    .select("id, name, price_kobo, is_available, image_url, menu_categories (name)")
    .eq("restaurant_id", current.id)
    .order("name");
  if (itemsError) throw itemsError;
  return { restaurants, current, items };
}

export async function getAdminUsers(q?: string) {
  const me = await requireRole("admin");
  const supabase = await createClient();
  let query = supabase.from("profiles").select("id, email, full_name, phone, role, created_at").order("created_at", { ascending: false }).limit(100);
  if (q) {
    const term = q.replace(/[%_,()]/g, "");
    query = query.or(`email.ilike.%${term}%,full_name.ilike.%${term}%`);
  }
  const { data, error } = await query;
  if (error) throw error;
  return { users: data, meId: me.id };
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
