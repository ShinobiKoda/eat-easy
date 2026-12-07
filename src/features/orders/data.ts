import "server-only";

import type { Database } from "@/lib/supabase/database.types";
import { createClient } from "@/lib/supabase/server";

export type OrderStatus = Database["public"]["Enums"]["order_status"];

export const STATUS_LABEL: Record<OrderStatus, string> = {
  pending_payment: "Awaiting payment",
  paid: "Order received",
  preparing: "Preparing",
  ready: "Ready",
  completed: "Completed",
  cancelled: "Cancelled",
  payment_failed: "Payment failed",
};

const ORDER_SELECT = `id, reference, status, currency, subtotal_kobo, discount_kobo, tax_kobo, tip_kobo, total_kobo,
  delivery_address, notes, payment_url, paid_at, created_at,
  restaurants (name, slug),
  order_items (id, name, image_url, unit_price_kobo, quantity, options, line_total_kobo),
  order_events (status, created_at)`;

/** RLS guarantees users only ever get their own orders. */
export async function getMyOrders() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("orders")
    .select("id, reference, status, currency, total_kobo, created_at, restaurants (name, slug), order_items (quantity)")
    .order("created_at", { ascending: false })
    .limit(50);
  if (error) throw error;
  return data;
}

export async function getMyOrder(id: string) {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const supabase = await createClient();
  const { data, error } = await supabase.from("orders").select(ORDER_SELECT).eq("id", id).maybeSingle();
  if (error) throw error;
  return data;
}

export type OrderDetail = NonNullable<Awaited<ReturnType<typeof getMyOrder>>>;
