import { createHmac } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { isValidWebhookSignature } from "@/lib/paystack";

describe("isValidWebhookSignature", () => {
  const originalKey = process.env.PAYSTACK_SECRET_KEY;

  beforeEach(() => {
    process.env.PAYSTACK_SECRET_KEY = "sk_test_paystack_unit_key";
  });

  afterEach(() => {
    if (originalKey === undefined) delete process.env.PAYSTACK_SECRET_KEY;
    else process.env.PAYSTACK_SECRET_KEY = originalKey;
  });

  it("accepts a matching HMAC-SHA512 signature", () => {
    const payload = JSON.stringify({ event: "charge.success", data: { reference: "EE-123" } });
    const sig = createHmac("sha512", "sk_test_paystack_unit_key").update(payload).digest("hex");

    expect(isValidWebhookSignature(payload, sig)).toBe(true);
  });

  it("rejects a tampered payload", () => {
    const payload = JSON.stringify({ event: "charge.success", data: { reference: "EE-123" } });
    const sig = createHmac("sha512", "sk_test_paystack_unit_key").update(payload).digest("hex");

    expect(isValidWebhookSignature(payload.replace("EE-123", "EE-999"), sig)).toBe(false);
  });

  it("rejects a signature with the wrong length without throwing", () => {
    expect(isValidWebhookSignature("{}", "short-sig")).toBe(false);
  });

  it("rejects a missing signature header", () => {
    expect(isValidWebhookSignature("{}", null)).toBe(false);
  });
});

