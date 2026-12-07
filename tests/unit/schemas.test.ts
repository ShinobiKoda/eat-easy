import { describe, expect, it } from "vitest";
import { assistantRequestSchema } from "@/features/assistant/schemas";
import { passwordSchema, phoneSchema, safeNext } from "@/features/auth/schemas";
import { addressSchema } from "@/features/profile/schemas";

describe("safeNext", () => {
  it("allows valid relative app paths with query strings", () => {
    expect(safeNext("/checkout?coupon=WELCOME-123")).toBe("/checkout?coupon=WELCOME-123");
  });

  it("rejects protocol-relative external URLs", () => {
    expect(safeNext("//evil.example/phish")).toBe("/home");
  });

  it("rejects backslash-prefixed open redirects", () => {
    expect(safeNext("/\\evil.example")).toBe("/home");
  });

  it("rejects absolute external URLs", () => {
    expect(safeNext("https://evil.example/login")).toBe("/home");
  });

  it("falls back when input is empty or non-string", () => {
    expect(safeNext(null, "/restaurants")).toBe("/restaurants");
  });
});

describe("passwordSchema and phoneSchema", () => {
  it("accepts a strong password with letters and numbers", () => {
    expect(passwordSchema.safeParse("Jollof123").success).toBe(true);
  });

  it("rejects passwords without a digit", () => {
    expect(passwordSchema.safeParse("JollofRice").success).toBe(false);
  });

  it("accepts formatted international phone numbers", () => {
    expect(phoneSchema.safeParse("+234 801 234 5678").success).toBe(true);
  });

  it("rejects alphabetic phone numbers", () => {
    expect(phoneSchema.safeParse("call-me-now").success).toBe(false);
  });
});

describe("addressSchema", () => {
  it("collapses extra whitespace and newlines in the address line", () => {
    const parsed = addressSchema.parse({
      label: "  Home ",
      line: "14  Adeola Odeku\nVictoria   Island, Lagos",
      isDefault: "on",
    });

    expect(parsed.label).toBe("Home");
    expect(parsed.line).toBe("14 Adeola Odeku Victoria Island, Lagos");
    expect(parsed.isDefault).toBe(true);
  });

  it("rejects addresses shorter than 3 characters", () => {
    const res = addressSchema.safeParse({ label: "Home", line: "ab" });
    expect(res.success).toBe(false);
  });
});

describe("assistantRequestSchema", () => {
  it("requires at least one mood", () => {
    const res = assistantRequestSchema.safeParse({
      moods: [],
      budget: "under_10k",
      partySize: "solo",
      preferences: [],
    });
    expect(res.success).toBe(false);
  });

  it("rejects more than 4 moods", () => {
    const res = assistantRequestSchema.safeParse({
      moods: ["Hungry", "Tired", "Stressed", "Bored", "Celebrating"],
      budget: "any",
      partySize: "partner",
      preferences: ["Spicy"],
    });
    expect(res.success).toBe(false);
  });
});

