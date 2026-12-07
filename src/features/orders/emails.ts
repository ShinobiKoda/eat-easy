import "server-only";

import { EmailNotConfiguredError, sendEmail } from "@/lib/email/send";
import { orderReady, orderReceipt } from "@/lib/email/templates";
import { env } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/server";

/**
 * Atomically claims and sends the order receipt email once per order.
 * Supports both signed-in users and guest checkout orders.
 */
export async function sendOrderReceiptEmail(orderId: string): Promise<void> {
  const admin = createAdminClient();
  const claimedAt = new Date().toISOString();

  const { data: claimed, error: claimError } = await admin
    .from("orders")
    .update({ receipt_email_sent_at: claimedAt })
    .eq("id", orderId)
    .is("receipt_email_sent_at", null)
    .select(
      `id, user_id, guest_email, guest_name, guest_token, reference, currency,
       subtotal_kobo, discount_kobo, tax_kobo, tip_kobo, total_kobo,
       delivery_address, scheduled_for,
       restaurants (name),
       profiles (email, full_name),
       order_items (name, quantity, line_total_kobo, options)`,
    )
    .maybeSingle();

  if (claimError || !claimed) return;
  const email = claimed.profiles?.email ?? claimed.guest_email;
  if (!email) return;

  const customerName = claimed.profiles?.full_name ?? claimed.guest_name;
  const trackPath = claimed.guest_token
    ? `/orders/${claimed.id}?t=${encodeURIComponent(claimed.guest_token)}`
    : `/orders/${claimed.id}`;

  try {
    let pointsEarned = 0;
    if (claimed.user_id) {
      const { data: rewardTx } = await admin
        .from("reward_transactions")
        .select("points")
        .eq("order_id", claimed.id)
        .in("kind", ["order_earned", "adjustment"]);
      pointsEarned = (rewardTx ?? []).reduce((sum, tx) => sum + Math.max(0, tx.points), 0);
    }

    const payload = orderReceipt({
      to: email,
      siteUrl: env.NEXT_PUBLIC_SITE_URL,
      customerName,
      orderId: claimed.id,
      reference: claimed.reference,
      restaurantName: claimed.restaurants?.name ?? "Eat Easy Kitchen",
      currency: claimed.currency,
      items: claimed.order_items.map((item) => ({
        name: item.name,
        quantity: item.quantity,
        lineTotalKobo: item.line_total_kobo,
        options: ((item.options as { name: string }[] | null) ?? []).map((o) => o.name),
      })),
      subtotalKobo: claimed.subtotal_kobo,
      discountKobo: claimed.discount_kobo,
      taxKobo: claimed.tax_kobo,
      tipKobo: claimed.tip_kobo,
      totalKobo: claimed.total_kobo,
      deliveryAddress: claimed.delivery_address,
      scheduledFor: claimed.scheduled_for,
      pointsEarned,
      trackPath,
    });

    await sendEmail(payload);
  } catch (err) {
    await admin
      .from("orders")
      .update({ receipt_email_sent_at: null })
      .eq("id", orderId)
      .eq("receipt_email_sent_at", claimedAt);
    if (!(err instanceof EmailNotConfiguredError)) {
      console.error("[orders] receipt email send failed", orderId, err);
    }
  }
}

/**
 * Atomically claims and sends the order-ready email once when the kitchen marks an order ready.
 */
export async function sendOrderReadyEmail(orderId: string): Promise<void> {
  const admin = createAdminClient();
  const claimedAt = new Date().toISOString();

  const { data: claimed, error: claimError } = await admin
    .from("orders")
    .update({ ready_email_sent_at: claimedAt })
    .eq("id", orderId)
    .is("ready_email_sent_at", null)
    .select(
      "id, user_id, guest_email, guest_name, guest_token, reference, delivery_address, restaurants (name), profiles (email, full_name)",
    )
    .maybeSingle();

  if (claimError || !claimed) return;
  const email = claimed.profiles?.email ?? claimed.guest_email;
  if (!email) return;

  const customerName = claimed.profiles?.full_name ?? claimed.guest_name;
  const trackPath = claimed.guest_token
    ? `/orders/${claimed.id}?t=${encodeURIComponent(claimed.guest_token)}`
    : `/orders/${claimed.id}`;

  try {
    await sendEmail(
      orderReady({
        to: email,
        siteUrl: env.NEXT_PUBLIC_SITE_URL,
        customerName,
        orderId: claimed.id,
        reference: claimed.reference,
        restaurantName: claimed.restaurants?.name ?? "Eat Easy Kitchen",
        deliveryAddress: claimed.delivery_address,
        trackPath,
      }),
    );
  } catch (err) {
    await admin
      .from("orders")
      .update({ ready_email_sent_at: null })
      .eq("id", orderId)
      .eq("ready_email_sent_at", claimedAt);
    if (!(err instanceof EmailNotConfiguredError)) {
      console.error("[orders] ready email send failed", orderId, err);
    }
  }
}
