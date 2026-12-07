import { describe, expect, it } from "vitest";
import { calculateCouponDiscount, calculateEarnedPoints, calculateOrderTotals } from "@/lib/pricing";

describe("calculateCouponDiscount", () => {
  it("computes percentage discount in integer kobo", () => {
    // 10% of 1,500,000 kobo = 150,000 kobo
    const discount = calculateCouponDiscount(1_500_000, { percentOff: 10 });
    expect(discount).toBe(150_000);
  });

  it("caps percentage discount at maxDiscountKobo", () => {
    // 30% of 3,000,000 kobo = 900,000, capped at 500,000 kobo
    const discount = calculateCouponDiscount(3_000_000, { percentOff: 30, maxDiscountKobo: 500_000 });
    expect(discount).toBe(500_000);
  });

  it("applies fixed amountOffKobo discount", () => {
    const discount = calculateCouponDiscount(1_000_000, { amountOffKobo: 120_000 });
    expect(discount).toBe(120_000);
  });

  it("clamps discount to subtotal when coupon exceeds order subtotal", () => {
    const discount = calculateCouponDiscount(200_000, { amountOffKobo: 500_000 });
    expect(discount).toBe(200_000);
  });

  it("truncates fractional kobo downwards just like Postgres integer division", () => {
    // 10% of 105 kobo = 10.5 -> 10 kobo
    const discount = calculateCouponDiscount(105, { percentOff: 10 });
    expect(discount).toBe(10);
  });
});

describe("calculateOrderTotals", () => {
  it("sums line totals across quantities and applies 7.5% VAT", () => {
    // (2 * 500,000) + (1 * 250,000) = 1,250,000 subtotal; 7.5% VAT = 93,750; total = 1,343,750
    const totals = calculateOrderTotals({
      lines: [
        { unitPriceKobo: 500_000, quantity: 2 },
        { unitPriceKobo: 250_000, quantity: 1 },
      ],
      taxRateBps: 750,
    });

    expect(totals).toEqual({
      subtotalKobo: 1_250_000,
      discountKobo: 0,
      taxKobo: 93_750,
      tipKobo: 0,
      totalKobo: 1_343_750,
    });
  });

  it("computes VAT after discount and adds tip without taxing the tip", () => {
    // subtotal 1,000,000 - discount 200,000 = 800,000 taxable; 7.5% of 800,000 = 60,000; + 50,000 tip = 910,000
    const totals = calculateOrderTotals({
      lines: [{ unitPriceKobo: 1_000_000, quantity: 1 }],
      taxRateBps: 750,
      tipKobo: 50_000,
      coupon: { percentOff: 20 },
    });

    expect(totals).toEqual({
      subtotalKobo: 1_000_000,
      discountKobo: 200_000,
      taxKobo: 60_000,
      tipKobo: 50_000,
      totalKobo: 910_000,
    });
  });

  it("produces zero total for a 100% off coupon with no tip", () => {
    const totals = calculateOrderTotals({
      lines: [{ unitPriceKobo: 750_000, quantity: 1 }],
      taxRateBps: 750,
      coupon: { percentOff: 100 },
    });

    expect(totals).toEqual({
      subtotalKobo: 750_000,
      discountKobo: 750_000,
      taxKobo: 0,
      tipKobo: 0,
      totalKobo: 0,
    });
  });
});

describe("calculateEarnedPoints", () => {
  it("awards 1 point per 10,000 kobo (₦100) spent after discount", () => {
    // (1,500,000 - 250,000) / 10,000 = 125 points
    const points = calculateEarnedPoints({
      subtotalKobo: 1_500_000,
      discountKobo: 250_000,
      totalKobo: 1_343_750,
    });
    expect(points).toBe(125);
  });

  it("awards a minimum of 1 point for small paid orders above zero", () => {
    const points = calculateEarnedPoints({
      subtotalKobo: 5_000,
      discountKobo: 0,
      totalKobo: 5_375,
    });
    expect(points).toBe(1);
  });

  it("awards zero points when totalKobo is zero", () => {
    const points = calculateEarnedPoints({
      subtotalKobo: 500_000,
      discountKobo: 500_000,
      totalKobo: 0,
    });
    expect(points).toBe(0);
  });
});

