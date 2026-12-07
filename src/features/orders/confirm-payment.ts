import "server-only";

import type { Json } from "@/lib/supabase/database.types";
import { createAdminClient } from "@/lib/supabase/server";
import { verifyTransaction } from "@/lib/paystack";
import { sendOrderReceiptEmail } from "./emails";

// "abandoned" is not here on purpose: Paystack reports a started-but-unfinished checkout
// as abandoned, and the customer can still complete it, so the order stays pending.
const FAILED = new Set(["failed", "reversed"]);

/**
 * Reconciles an order with Paystack. Safe to call repeatedly and from anywhere
 * (webhook, payment callback page): it always re-verifies with Paystack first,
 * and mark_order_paid is idempotent and checks the amount.
 */
export async function confirmPayment(reference: string) {
  const tx = await verifyTransaction(reference);
  const admin = createAdminClient();

  if (tx.status === "success") {
    const { data: paidOrder, error } = await admin.rpc("mark_order_paid", {
      p_reference: tx.reference,
      p_amount_kobo: tx.amount,
      p_currency: tx.currency,
      p_channel: tx.channel ?? undefined,
      p_card_last4: tx.authorization?.last4 ?? undefined,
      p_card_brand: tx.authorization?.card_type ?? undefined,
      p_raw: tx as unknown as Json,
    });
    if (error) throw new Error(`mark_order_paid failed for ${reference}: ${error.message}`);
    if (paidOrder?.id) {
      await sendOrderReceiptEmail(paidOrder.id);
    }
    return "paid" as const;
  }

  if (FAILED.has(tx.status)) {
    await admin.rpc("mark_order_payment_failed", { p_reference: tx.reference });
    return "failed" as const;
  }

  return "pending" as const;
}
