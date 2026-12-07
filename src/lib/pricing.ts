export type PricingLine = {
  unitPriceKobo: number;
  quantity: number;
};

export type CouponRule = {
  percentOff?: number;
  amountOffKobo?: number;
  maxDiscountKobo?: number | null;
};

export type OrderTotals = {
  subtotalKobo: number;
  discountKobo: number;
  taxKobo: number;
  tipKobo: number;
  totalKobo: number;
};

/** Computes coupon discount in kobo, matching Postgres `evaluate_coupon`. */
export function calculateCouponDiscount(
  subtotalKobo: number,
  { percentOff = 0, amountOffKobo = 0, maxDiscountKobo = null }: CouponRule,
): number {
  if (subtotalKobo <= 0) return 0;
  let discount = Math.trunc((subtotalKobo * percentOff) / 100) + amountOffKobo;
  if (maxDiscountKobo !== null && maxDiscountKobo !== undefined) {
    discount = Math.min(discount, maxDiscountKobo);
  }
  return Math.max(0, Math.min(discount, subtotalKobo));
}

/** Computes subtotal, discount, VAT (on discounted subtotal), tip, and total in integer kobo. */
export function calculateOrderTotals({
  lines,
  taxRateBps,
  tipKobo = 0,
  coupon,
}: {
  lines: PricingLine[];
  taxRateBps: number;
  tipKobo?: number;
  coupon?: CouponRule;
}): OrderTotals {
  const subtotalKobo = lines.reduce((sum, l) => sum + l.unitPriceKobo * l.quantity, 0);
  const discountKobo = coupon ? calculateCouponDiscount(subtotalKobo, coupon) : 0;
  const taxKobo = Math.trunc(((subtotalKobo - discountKobo) * taxRateBps) / 10000);
  const totalKobo = subtotalKobo - discountKobo + taxKobo + tipKobo;

  return { subtotalKobo, discountKobo, taxKobo, tipKobo, totalKobo };
}

/** Computes reward points earned on a paid order (1 pt per ₦100 spent on food, min 1 pt if paid > ₦0). */
export function calculateEarnedPoints({
  subtotalKobo,
  discountKobo,
  totalKobo,
}: {
  subtotalKobo: number;
  discountKobo: number;
  totalKobo: number;
}): number {
  const eligible = Math.max(subtotalKobo - discountKobo, 0);
  return Math.max(Math.trunc(eligible / 10000), totalKobo > 0 ? 1 : 0);
}

