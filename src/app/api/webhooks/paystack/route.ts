import { confirmPayment } from "@/features/orders/confirm-payment";
import { isValidWebhookSignature } from "@/lib/paystack";

/**
 * Paystack webhook. Set this URL in Paystack → Settings → API Keys & Webhooks:
 *   https://<your-domain>/api/webhooks/paystack
 * The signature proves the request came from Paystack; we still re-verify the
 * transaction with the API before marking anything paid.
 */
export async function POST(request: Request) {
  const raw = await request.text();
  if (!isValidWebhookSignature(raw, request.headers.get("x-paystack-signature"))) {
    return new Response("Invalid signature", { status: 401 });
  }

  let event: { event?: string; data?: { reference?: string } };
  try {
    event = JSON.parse(raw);
  } catch {
    return new Response("Bad payload", { status: 400 });
  }

  const reference = event.data?.reference;
  if ((event.event === "charge.success" || event.event === "charge.failed") && reference) {
    try {
      await confirmPayment(reference);
    } catch (err) {
      // Non-2xx makes Paystack retry the webhook later.
      console.error("[paystack webhook] reconcile failed", reference, err);
      return new Response("Retry later", { status: 500 });
    }
  }

  return new Response("ok");
}
