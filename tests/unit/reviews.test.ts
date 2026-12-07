import { describe, expect, it } from "vitest";
import {
  computeReviewDistribution,
  computeWeightedRating,
  reviewInputSchema,
} from "@/features/reviews/rating-math";

describe("computeReviewDistribution", () => {
  it("counts stars 1..5 and computes 1-decimal average", () => {
    const dist = computeReviewDistribution([5, 4, 5, 3, 5]);
    expect(dist).toEqual({
      average: 4.4,
      total: 5,
      counts: { 1: 0, 2: 0, 3: 1, 4: 1, 5: 3 },
    });
  });

  it("handles empty rating lists safely", () => {
    expect(computeReviewDistribution([])).toEqual({
      average: 0,
      total: 0,
      counts: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
    });
  });
});

describe("computeWeightedRating", () => {
  it("blends seed baseline ratings with verified reviews and reverts cleanly", () => {
    // Seed: 4.0 across 4 reviews (sum = 16.0); add verified 5 -> 21 / 5 = 4.2
    expect(computeWeightedRating(4.0, 4, [5])).toEqual({ rating: 4.2, reviewCount: 5 });
    // Remove verified review -> restores baseline 4.0 across 4 reviews
    expect(computeWeightedRating(4.0, 4, [])).toEqual({ rating: 4.0, reviewCount: 4 });
  });
});

describe("reviewInputSchema", () => {
  it("trims optional comments and rejects out-of-range star ratings", () => {
    const valid = reviewInputSchema.safeParse({
      menuItemId: "11111111-1111-4111-8111-111111111111",
      rating: 5,
      comment: "  Fresh and hot!  ",
    });
    expect(valid.success).toBe(true);
    if (valid.success) expect(valid.data.comment).toBe("Fresh and hot!");

    const invalid = reviewInputSchema.safeParse({
      menuItemId: "11111111-1111-4111-8111-111111111111",
      rating: 6,
    });
    expect(invalid.success).toBe(false);
  });
});

