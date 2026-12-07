"use server";

import type { PostgrestError } from "@supabase/supabase-js";
import { sendOrderReceiptEmail } from "@/features/orders/emails";
import { getCurrentUser } from "@/lib/auth";
import { rememberGuestOrder } from "@/lib/guest";
import { getRequestOrigin } from "@/lib/request-origin";
import { initializeTransaction, isPaystackConfigured } from "@/lib/paystack";
import { byIp, byUser, rateLimit } from "@/lib/rate-limit";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import { checkoutInputSchema, type CheckoutInput, type Quote } from "./schemas";

type ResultField = "coupon" | "address" | "schedule" | "guestEmail";
type Result<T> = ({ ok: true } & T) | { ok: false; error: string; field?: ResultField };

function toItemsJson(items: CheckoutInput["items"]) {
  return items.map((i) => ({ menu_item_id: i.menuItemId, quantity: i.quantity, option_ids: i.optionIds }));
}

/** Database errors raised with P0001 carry a user-facing message; anything else stays generic. */
function friendly(error: PostgrestError, couponCode?: string): { ok: false; error: string; field?: ResultField } {
  if (error.code === "42501") return { ok: false, error: "Please log in to continue." };
  if (error.code === "P0001") {
    if (/email/i.test(error.message)) {
      return { ok: false, error: error.message, field: "guestEmail" };
    }
    if (/address/i.test(error.message)) {
      return { ok: false, error: error.message, field: "address" };
    }
    if (/schedule/i.test(error.message)) {
      return { ok: false, error: error.message, field: "schedule" };
    }
    const isCoupon = Boolean(couponCode) && /code/i.test(error.message);
    return { ok: false, error: error.message, field: isCoupon ? "coupon" : undefined };
  }
  console.error("[checkout] unexpected database error", error);
  return { ok: false, error: "Something went wrong. Please try again." };
}

export async function getQuote(input: CheckoutInput): Promise<Result<{ quote: Quote }>> {
  const parsed = checkoutInputSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid cart" };
  const { restaurantId, items, couponCode, tipKobo } = parsed.data;

  const user = await getCurrentUser();
  let data: unknown;
  let error: PostgrestError | null;

  if (user) {
    const supabase = await createClient();
    const res = await supabase.rpc("quote_order", {
      p_restaurant_id: restaurantId,
      p_items: toItemsJson(items),
      p_coupon_code: couponCode || undefined,
      p_tip_kobo: tipKobo,
    });
    data = res.data;
    error = res.error;
  } else {
    const limit = await rateLimit("checkout.guest-quote", [byIp()], { limit: 60, windowSeconds: 60 });
    if (!limit.ok) return { ok: false, error: limit.message };

    const admin = createAdminClient();
    const res = await admin.rpc("quote_guest_order", {
      p_restaurant_id: restaurantId,
      p_items: toItemsJson(items),
      p_coupon_code: couponCode || undefined,
      p_tip_kobo: tipKobo,
    });
    data = res.data;
    error = res.error;
  }

  if (error) return friendly(error, couponCode);

  const q = data as Record<string, number | string>;
  return {
    ok: true,
    quote: {
      currency: String(q.currency),
      subtotalKobo: Number(q.subtotal_kobo),
      discountKobo: Number(q.discount_kobo),
      taxKobo: Number(q.tax_kobo),
      tipKobo: Number(q.tip_kobo),
      totalKobo: Number(q.total_kobo),
    },
  };
}

/**
 * Creates the order (priced in the database) and a Paystack transaction for it.
 * Supports both signed-in users and guest visitors (via guest email + private tracking token).
 */
export async function placeOrder(input: CheckoutInput): Promise<Result<{ paymentUrl: string; orderId: string }>> {
  const parsed = checkoutInputSchema.safeParse(input);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    const pathKey = issue?.path[0];
    return {
      ok: false,
      error: issue?.message ?? "Invalid cart",
      field: pathKey === "guestEmail" ? "guestEmail" : undefined,
    };
  }

  const user = await getCurrentUser();
  const { restaurantId, items, couponCode, tipKobo, addressId, guestEmail, guestName, deliveryAddress, notes, scheduledFor } =
    parsed.data;
  const admin = createAdminClient();

  if (!user) {
    if (!guestEmail) {
      return {
        ok: false,
        error: "Enter your email address so we can send your receipt and tracking link.",
        field: "guestEmail",
      };
    }

    const limit = await rateLimit("checkout.guest-place-order", [byIp()], { limit: 10, windowSeconds: 10 * 60 });
    if (!limit.ok) return { ok: false, error: limit.message };

    const { data: order, error } = await admin.rpc("place_guest_order", {
      p_restaurant_id: restaurantId,
      p_items: toItemsJson(items),
      p_guest_email: guestEmail,
      p_guest_name: guestName || undefined,
      p_delivery_address: deliveryAddress || undefined,
      p_coupon_code: couponCode || undefined,
      p_tip_kobo: tipKobo,
      p_notes: notes || undefined,
      p_scheduled_for: scheduledFor || undefined,
    });
    if (error || !order) return friendly(error ?? ({ message: "unknown" } as PostgrestError), couponCode);

    const token = order.guest_token ?? "";
    if (token) {
      await rememberGuestOrder(order.id, token);
    }
    const trackingPath = token ? `/orders/${order.id}?t=${encodeURIComponent(token)}` : `/orders/${order.id}`;

    if (order.total_kobo === 0) {
      const { error: markError } = await admin.rpc("mark_order_paid", {
        p_reference: order.reference,
        p_amount_kobo: 0,
        p_currency: order.currency,
        p_channel: "coupon",
      });
      if (markError) {
        console.error("[checkout] free guest order confirmation failed", markError);
        await admin.rpc("mark_order_payment_failed", { p_reference: order.reference });
        return { ok: false, error: "Couldn't confirm this free order. Please try again." };
      }
      await sendOrderReceiptEmail(order.id);
      return { ok: true, paymentUrl: trackingPath, orderId: order.id };
    }

    if (!isPaystackConfigured()) {
      await admin.rpc("mark_order_payment_failed", { p_reference: order.reference });
      return { ok: false, error: "Payments aren't set up yet. Add your Paystack keys to .env.local." };
    }

    try {
      const origin = await getRequestOrigin();
      const tx = await initializeTransaction({
        email: guestEmail,
        amountKobo: order.total_kobo,
        currency: order.currency,
        reference: order.reference,
        callbackUrl: `${origin}${trackingPath}`,
        metadata: { order_id: order.id, guest_email: guestEmail },
      });
      await admin.from("orders").update({ payment_url: tx.authorization_url }).eq("id", order.id);
      return { ok: true, paymentUrl: tx.authorization_url, orderId: order.id };
    } catch (err) {
      console.error("[checkout] Paystack guest initialize failed", err);
      await admin.rpc("mark_order_payment_failed", { p_reference: order.reference });
      return { ok: false, error: "We couldn't start the payment. Please try again." };
    }
  }

  // Signed-in checkout path
  const limit = await rateLimit("checkout.place-order", [byUser(user.id)], { limit: 10, windowSeconds: 10 * 60 });
  if (!limit.ok) return { ok: false, error: limit.message };

  const supabase = await createClient();
  const { data: order, error } = await supabase.rpc("place_order", {
    p_restaurant_id: restaurantId,
    p_items: toItemsJson(items),
    p_coupon_code: couponCode || undefined,
    p_tip_kobo: tipKobo,
    p_address_id: addressId || undefined,
    p_notes: notes || undefined,
    p_scheduled_for: scheduledFor || undefined,
  });
  if (error) return friendly(error, couponCode);

  if (order.total_kobo === 0) {
    const { error: markError } = await admin.rpc("mark_order_paid", {
      p_reference: order.reference,
      p_amount_kobo: 0,
      p_currency: order.currency,
      p_channel: "coupon",
    });
    if (markError) {
      console.error("[checkout] free order confirmation failed", markError);
      await admin.rpc("mark_order_payment_failed", { p_reference: order.reference });
      return { ok: false, error: "Couldn't confirm this free order. Please try again." };
    }
    await sendOrderReceiptEmail(order.id);
    return { ok: true, paymentUrl: `/orders/${order.id}`, orderId: order.id };
  }

  if (!isPaystackConfigured()) {
    await admin.rpc("mark_order_payment_failed", { p_reference: order.reference });
    return { ok: false, error: "Payments aren't set up yet. Add your Paystack keys to .env.local." };
  }

  try {
    const origin = await getRequestOrigin();
    const tx = await initializeTransaction({
      email: user.email,
      amountKobo: order.total_kobo,
      currency: order.currency,
      reference: order.reference,
      callbackUrl: `${origin}/orders/${order.id}`,
      metadata: { order_id: order.id, user_id: user.id },
    });
    await admin.from("orders").update({ payment_url: tx.authorization_url }).eq("id", order.id);
    return { ok: true, paymentUrl: tx.authorization_url, orderId: order.id };
  } catch (err) {
    console.error("[checkout] Paystack initialize failed", err);
    await admin.rpc("mark_order_payment_failed", { p_reference: order.reference });
    return { ok: false, error: "We couldn't start the payment. Please try again." };
  }
}
