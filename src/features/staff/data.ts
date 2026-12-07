import "server-only";

import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

/** Orders the kitchen is working on, plus today's completed count. Staff/admin only (RLS + role check). */
export async function getKitchenOrders() {
  await requireRole("staff", "admin");
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("orders")
    .select(
      `id, reference, status, delivery_address, notes, scheduled_for, paid_at, created_at, total_kobo, currency,
       guest_name, guest_email,
       restaurants (id, name),
       profiles (full_name, phone),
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
    scheduledFor: o.scheduled_for,
    paidAt: o.paid_at ?? o.created_at,
    totalKobo: o.total_kobo,
    currency: o.currency,
    restaurant: o.restaurants ? { id: o.restaurants.id, name: o.restaurants.name } : null,
    customer:
      o.profiles?.full_name ??
      (o.guest_name
        ? `${o.guest_name} (Guest)`
        : o.guest_email
          ? `${o.guest_email} (Guest)`
          : "Customer"),
    customerPhone: o.profiles?.phone ?? null,
    items: o.order_items.map((i) => ({
      id: i.id,
      name: i.name,
      quantity: i.quantity,
      options: ((i.options as { name: string }[] | null) ?? []).map((x) => x.name),
    })),
  }));
}

export async function getKitchenBoardData() {
  const orders = await getKitchenOrders();
  const supabase = await createClient();
  const now = new Date();
  const todayUtc = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())).toISOString();

  const { count, error } = await supabase
    .from("orders")
    .select("id", { count: "exact", head: true })
    .eq("status", "completed")
    .gte("updated_at", todayUtc);

  if (error) throw error;

  return { orders, completedToday: count ?? 0 };
}

export type KitchenOrder = Awaited<ReturnType<typeof getKitchenOrders>>[number];
