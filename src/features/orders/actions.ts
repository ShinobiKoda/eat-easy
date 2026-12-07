"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { getMenu } from "@/features/catalog/data";
import { getCurrentUser } from "@/lib/auth";
import { resolveGuestOrderToken } from "@/lib/guest";
import { isPaystackConfigured } from "@/lib/paystack";
import { byIp, byUser, rateLimit } from "@/lib/rate-limit";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import { confirmPayment } from "./confirm-payment";
import { getGuestOrder, getMyOrder, type OrderStatus } from "./data";
import { reconcileReorder, type ReorderReconciliation, type ReorderUnavailableItem } from "./reorder";

async function loadAuthorizedOrder(orderId: string, guestToken?: string) {
  const user = await getCurrentUser();
  if (user) {
    const order = await getMyOrder(orderId);
    if (order) return { order, user, token: null as string | null };
  }
  const token = await resolveGuestOrderToken(orderId, guestToken);
  if (!token) return { order: null, user: null, token: null as string | null };
  const order = await getGuestOrder(orderId, token);
  return { order, user: null, token };
}

/**
 * Asks Paystack about a pending order and updates it. Works for both the signed-in owner
 * (under RLS) and a guest presenting a valid guest_token / cookie grant.
 */
export async function checkPayment(orderId: string, guestToken?: string): Promise<{ status: OrderStatus }> {
  const { order } = await loadAuthorizedOrder(orderId, guestToken);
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
 * be reopened. Paid already -> page refreshes; still open -> back to Paystack.
 */
export async function resumePayment(
  orderId: string,
  guestToken?: string,
): Promise<{ status: OrderStatus; url?: string; error?: string }> {
  const { status } = await checkPayment(orderId, guestToken);
  if (status !== "pending_payment") return { status };
  const { order } = await loadAuthorizedOrder(orderId, guestToken);
  if (!order?.payment_url) return { status, error: "This payment link has expired. Cancel the order and check out again." };
  return { status, url: order.payment_url };
}

export async function cancelOrder(orderId: string, guestToken?: string): Promise<{ error?: string }> {
  const user = await getCurrentUser();
  if (user && (await getMyOrder(orderId))) {
    const supabase = await createClient();
    const { error } = await supabase.rpc("cancel_my_order", { p_order_id: orderId });
    if (error) return { error: error.code === "P0001" ? error.message : "Couldn't cancel this order." };
    refresh();
    return {};
  }

  const token = await resolveGuestOrderToken(orderId, guestToken);
  if (!token) return { error: "This order can no longer be cancelled." };

  const admin = createAdminClient();
  const { error } = await admin.rpc("cancel_guest_order", { p_order_id: orderId, p_guest_token: token });
  if (error) return { error: error.code === "P0001" ? error.message : "Couldn't cancel this order." };
  refresh();
  return {};
}

export type PrepareReorderResult =
  | ({ ok: true } & ReorderReconciliation)
  | {
      ok: false;
      code: "unauthenticated" | "not_found" | "inactive" | "all_unavailable" | "rate_limited" | "error";
      error: string;
      unavailableItems?: ReorderUnavailableItem[];
    };

/**
 * Validates a past order against the live menu, computing current prices and flagging any
 * sold-out dishes or discontinued add-ons before adding items to the cart.
 */
export async function prepareReorder(orderId: string, guestToken?: string): Promise<PrepareReorderResult> {
  if (!z.uuid().safeParse(orderId).success) {
    return { ok: false, code: "not_found", error: "Order not found." };
  }

  const user = await getCurrentUser();
  const limit = user
    ? await rateLimit("orders.reorder", [byUser(user.id)], { limit: 30, windowSeconds: 60 })
    : await rateLimit("orders.guest-reorder", [byIp()], { limit: 30, windowSeconds: 60 });
  if (!limit.ok) {
    return { ok: false, code: "rate_limited", error: limit.message };
  }

  try {
    const { order } = await loadAuthorizedOrder(orderId, guestToken);
    if (!order) {
      return { ok: false, code: "not_found", error: "We couldn't find that order." };
    }

    const slug = order.restaurants?.slug;
    if (!slug) {
      return { ok: false, code: "inactive", error: "This kitchen is no longer available on Eat Easy." };
    }

    const menu = await getMenu(slug);
    if (!menu) {
      return {
        ok: false,
        code: "inactive",
        error: `${order.restaurants?.name ?? "This kitchen"} is not accepting orders right now.`,
      };
    }

    const reconciled = reconcileReorder(order.order_items, menu);
    if (reconciled.lines.length === 0) {
      return {
        ok: false,
        code: "all_unavailable",
        error: "None of the dishes from this order are currently available.",
        unavailableItems: reconciled.unavailableItems,
      };
    }

    return { ok: true, ...reconciled };
  } catch (err) {
    console.error("[orders] prepareReorder failed", err);
    return { ok: false, code: "error", error: "Couldn't check live menu availability. Please try again." };
  }
}
