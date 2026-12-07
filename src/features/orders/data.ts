import "server-only";

import { paginateMeta } from "@/lib/pagination";
import type { GuestOrderGrant } from "@/lib/guest-utils";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import { STATUS_LABEL, type OrderStatus } from "./status";

export { STATUS_LABEL, type OrderStatus };

export const ORDERS_PAGE_SIZE = 10;
export type OrderListFilter = "all" | "active" | "completed" | "cancelled";

const ORDER_SELECT = `id, reference, status, currency, subtotal_kobo, discount_kobo, tax_kobo, tip_kobo, total_kobo,
  delivery_address, notes, scheduled_for, payment_url, paid_at, created_at,
  guest_email, guest_name, guest_token,
  restaurants (name, slug),
  order_items (id, menu_item_id, name, image_url, unit_price_kobo, quantity, options, line_total_kobo),
  order_events (status, created_at)`;

const SUMMARY_SELECT =
  "id, reference, status, currency, total_kobo, scheduled_for, created_at, restaurants (name, slug), order_items (quantity, name)";

/** RLS guarantees users only ever get their own orders. */
export async function getMyOrders(limit = 20) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("orders")
    .select(SUMMARY_SELECT)
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) throw error;
  return data;
}

export async function getMyOrdersPage({
  filter = "all",
  page = 1,
  pageSize = ORDERS_PAGE_SIZE,
}: {
  filter?: OrderListFilter;
  page?: number;
  pageSize?: number;
} = {}) {
  const supabase = await createClient();

  const buildQuery = (from: number, to: number) => {
    let q = supabase
      .from("orders")
      .select(SUMMARY_SELECT, { count: "exact" })
      .order("created_at", { ascending: false })
      .range(from, to);

    if (filter === "active") {
      q = q.in("status", ["pending_payment", "paid", "preparing", "ready"]);
    } else if (filter === "completed") {
      q = q.eq("status", "completed");
    } else if (filter === "cancelled") {
      q = q.in("status", ["cancelled", "payment_failed"]);
    }
    return q;
  };

  const initialFrom = (Math.max(1, page) - 1) * pageSize;
  const initialTo = initialFrom + pageSize - 1;
  const firstRes = await buildQuery(initialFrom, initialTo);
  if (firstRes.error) throw firstRes.error;

  const total = firstRes.count ?? 0;
  const meta = paginateMeta(total, page, pageSize);

  let orders = firstRes.data;
  if (total > 0 && meta.page !== Math.max(1, page)) {
    const clampedRes = await buildQuery(meta.from, meta.to);
    if (clampedRes.error) throw clampedRes.error;
    orders = clampedRes.data;
  }

  return {
    orders,
    total: meta.total,
    page: meta.page,
    totalPages: meta.totalPages,
    pageSize: meta.pageSize,
  };
}

export async function getMyOrder(id: string) {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const supabase = await createClient();
  const { data, error } = await supabase.from("orders").select(ORDER_SELECT).eq("id", id).maybeSingle();
  if (error) throw error;
  return data;
}

export async function getGuestOrder(id: string, token: string) {
  if (!/^[0-9a-f-]{36}$/i.test(id) || !token) return null;
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("orders")
    .select(ORDER_SELECT)
    .eq("id", id)
    .is("user_id", null)
    .eq("guest_token", token)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function getGuestOrdersFromGrants(grants: GuestOrderGrant[]) {
  if (grants.length === 0) return [];
  const tokenById = new Map(grants.map((g) => [g.id, g.token]));
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("orders")
    .select(`${SUMMARY_SELECT}, guest_email, guest_token`)
    .is("user_id", null)
    .in("id", [...tokenById.keys()])
    .order("created_at", { ascending: false });
  if (error) throw error;

  return data.filter((o) => Boolean(o.guest_token) && o.guest_token === tokenById.get(o.id));
}

export type OrderDetail = NonNullable<Awaited<ReturnType<typeof getMyOrder>>>;
