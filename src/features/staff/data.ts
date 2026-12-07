import "server-only";

import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

/** Orders the kitchen is working on. Staff/admin only (RLS + role check). */
export async function getKitchenOrders() {
  await requireRole("staff", "admin");
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("orders")
    .select(
      `id, reference, status, delivery_address, notes, paid_at, created_at, total_kobo, currency,
       restaurants (id, name),
       profiles (full_name),
       order_items (id, name, quantity, options)`,
    )
    .in("status", ["paid", "preparing", "ready"])
    .order("paid_at", { ascending: true })
    .limit(200);
  if (error) throw error;

  return data.map((o) => ({
    id: o.id,
    reference: o.reference,
    status: o.status as "paid" | "preparing" | "ready",
    deliveryAddress: o.delivery_address,
    notes: o.notes,
    paidAt: o.paid_at ?? o.created_at,
    restaurant: o.restaurants ? { id: o.restaurants.id, name: o.restaurants.name } : null,
    customer: o.profiles?.full_name ?? "Customer",
    items: o.order_items.map((i) => ({
      id: i.id,
      name: i.name,
      quantity: i.quantity,
      options: ((i.options as { name: string }[] | null) ?? []).map((x) => x.name),
    })),
  }));
}

export type KitchenOrder = Awaited<ReturnType<typeof getKitchenOrders>>[number];
