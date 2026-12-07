import "server-only";

import { createClient } from "@/lib/supabase/server";
import { STATUS_LABEL, type OrderStatus } from "./status";

export { STATUS_LABEL, type OrderStatus };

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
