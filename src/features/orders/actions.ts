"use server";

import { refresh } from "next/cache";
import { isPaystackConfigured } from "@/lib/paystack";
import { createClient } from "@/lib/supabase/server";
import { confirmPayment } from "./confirm-payment";
import { getMyOrder, type OrderStatus } from "./data";

/**
 * Asks Paystack about a pending order and updates it. Used by the order page while
 * it waits after the customer returns from checkout. Only works on the caller's own
 * orders (getMyOrder runs under RLS).
 */
export async function checkPayment(orderId: string): Promise<{ status: OrderStatus }> {
  const order = await getMyOrder(orderId);
  if (!order) return { status: "cancelled" };
  if (order.status !== "pending_payment" || !isPaystackConfigured()) return { status: order.status };
  try {
    const result = await confirmPayment(order.reference);
    if (result !== "pending") {
      refresh();
      return { status: result === "paid" ? "paid" : "payment_failed" };
    }
  } catch (err) {
    console.error("[orders] payment check failed", err);
  }
  return { status: "pending_payment" };
}

/**
 * "Complete payment": checks with Paystack first, because a finished checkout link can't
 * be reopened. Paid already → the page refreshes; still open → back to Paystack.
 */
export async function resumePayment(orderId: string): Promise<{ status: OrderStatus; url?: string; error?: string }> {
  const { status } = await checkPayment(orderId);
  if (status !== "pending_payment") return { status };
  const order = await getMyOrder(orderId);
  if (!order?.payment_url) return { status, error: "This payment link has expired. Cancel the order and check out again." };
  return { status, url: order.payment_url };
}

export async function cancelOrder(orderId: string): Promise<{ error?: string }> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("cancel_my_order", { p_order_id: orderId });
  if (error) return { error: error.code === "P0001" ? error.message : "Couldn't cancel this order." };
  refresh();
  return {};
}
