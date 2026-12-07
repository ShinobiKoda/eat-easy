import { describe, expect, it } from "vitest";
import { formatMoney } from "@/lib/money";

describe("formatMoney", () => {
  it("formats whole naira amounts without trailing decimals", () => {
    expect(formatMoney(1_040_000, "NGN")).toBe("₦10,400");
  });

  it("preserves fractional kobo up to two decimals", () => {
    expect(formatMoney(125_050, "NGN")).toBe("₦1,250.5");
  });

  it("formats zero kobo cleanly", () => {
    expect(formatMoney(0, "NGN")).toBe("₦0");
  });

  it("formats negative discount amounts with a leading minus sign", () => {
    expect(formatMoney(-50_000, "NGN")).toBe("-₦500");
  });
});

