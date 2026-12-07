import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";
import { z } from "zod";

const API = "https://api.paystack.co";

function secretKey() {
  const key = process.env.PAYSTACK_SECRET_KEY;
  if (!key) throw new PaystackNotConfiguredError();
  return key;
}

export class PaystackNotConfiguredError extends Error {
  constructor() {
    super("PAYSTACK_SECRET_KEY is not set");
  }
}

export function isPaystackConfigured() {
  return Boolean(process.env.PAYSTACK_SECRET_KEY);
}

async function call<T extends z.ZodType>(path: string, schema: T, init?: RequestInit): Promise<z.infer<T>> {
  const res = await fetch(`${API}${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${secretKey()}`, "Content-Type": "application/json", ...init?.headers },
    cache: "no-store",
  });
  const body = await res.json().catch(() => null);
  const parsed = z.object({ status: z.boolean(), message: z.string(), data: schema.optional() }).safeParse(body);
  if (!res.ok || !parsed.success || !parsed.data.status || parsed.data.data === undefined) {
    const message = parsed.success ? parsed.data.message : `HTTP ${res.status}`;
    throw new Error(`Paystack ${path} failed: ${message}`);
  }
  return parsed.data.data;
}

/** Starts a hosted-checkout transaction. Amount is in kobo (minor units). */
export function initializeTransaction(input: {
  email: string;
  amountKobo: number;
  currency: string;
  reference: string;
  callbackUrl: string;
  metadata?: Record<string, unknown>;
}) {
  return call(
    "/transaction/initialize",
    z.object({ authorization_url: z.url(), access_code: z.string(), reference: z.string() }),
    {
      method: "POST",
      body: JSON.stringify({
        email: input.email,
        amount: input.amountKobo,
        currency: input.currency,
        reference: input.reference,
        callback_url: input.callbackUrl,
        metadata: input.metadata,
      }),
    },
  );
}

const verifiedTransaction = z.object({
  status: z.string(), // success | failed | abandoned | ongoing | pending | reversed | queued
  reference: z.string(),
  amount: z.number().int(),
  currency: z.string(),
  channel: z.string().nullish(),
  authorization: z.object({ last4: z.string().nullish(), card_type: z.string().nullish() }).partial().nullish(),
});

export type VerifiedTransaction = z.infer<typeof verifiedTransaction>;

/** Asks Paystack directly for the transaction's true state. Never trust the browser redirect alone. */
export function verifyTransaction(reference: string) {
  return call(`/transaction/verify/${encodeURIComponent(reference)}`, verifiedTransaction);
}

/** Webhooks are signed with HMAC-SHA512 of the raw body using the secret key. */
export function isValidWebhookSignature(rawBody: string, signature: string | null) {
  if (!signature) return false;
  const expected = createHmac("sha512", secretKey()).update(rawBody).digest("hex");
  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(signature, "utf8");
  return a.length === b.length && timingSafeEqual(a, b);
}
