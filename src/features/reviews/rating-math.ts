import { z } from "zod";

export const reviewInputSchema = z.object({
  menuItemId: z.uuid(),
  rating: z.number().int().min(1, "Pick a star rating").max(5),
  comment: z
    .string()
    .trim()
    .max(400, "Comment must be 400 characters or fewer")
    .optional()
    .transform((v) => (v && v.length > 0 ? v : undefined)),
});

export type ReviewDistribution = {
  average: number;
  total: number;
  counts: Record<1 | 2 | 3 | 4 | 5, number>;
};

export function computeReviewDistribution(ratings: readonly number[]): ReviewDistribution {
  const counts: Record<1 | 2 | 3 | 4 | 5, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  let sum = 0;
  let total = 0;

  for (const r of ratings) {
    if (r >= 1 && r <= 5 && Number.isInteger(r)) {
      counts[r as 1 | 2 | 3 | 4 | 5]++;
      sum += r;
      total++;
    }
  }

  return {
    average: total === 0 ? 0 : Math.round((sum / total) * 10) / 10,
    total,
    counts,
  };
}

/** Matches Postgres `recompute_menu_item_rating()` trigger arithmetic cleanly. */
export function computeWeightedRating(
  seedRating: number,
  seedCount: number,
  verifiedRatings: readonly number[],
): { rating: number; reviewCount: number } {
  const safeSeedCount = Math.max(0, Math.floor(seedCount));
  let verifiedSum = 0;
  let verifiedCount = 0;

  for (const r of verifiedRatings) {
    if (r >= 1 && r <= 5) {
      verifiedSum += r;
      verifiedCount++;
    }
  }

  const totalCount = safeSeedCount + verifiedCount;
  if (totalCount === 0) return { rating: 0, reviewCount: 0 };

  const weighted = (seedRating * safeSeedCount + verifiedSum) / totalCount;
  return {
    rating: Math.round(weighted * 10) / 10,
    reviewCount: totalCount,
  };
}

