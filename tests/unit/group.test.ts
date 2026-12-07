import { describe, expect, it } from "vitest";
import type { Menu } from "@/features/catalog/data";
import { normalizeGroupCode, summarizeGroupBag } from "@/features/group/group-utils";

const sampleMenu: Menu = {
  restaurant: {
    id: "11111111-1111-1111-1111-111111111111",
    slug: "lagos-flame",
    name: "Lagos Flame",
    description: null,
    address: "VI",
    latitude: null,
    longitude: null,
    imageUrl: null,
    currency: "NGN",
  },
  categories: [],
  items: [
    {
      id: "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa",
      slug: "jollof",
      name: "Smoky Jollof",
      description: null,
      imageUrl: null,
      priceKobo: 400_000,
      rating: 4.8,
      reviewCount: 10,
      tags: [],
      nutrition: {},
      ingredients: [],
      cuisine: "Nigerian",
      method: [],
      sourceUrl: null,
      isAvailable: true,
      categoryId: null,
      options: [
        { id: "opt11111-1111-1111-1111-111111111111", name: "Extra Plantain", priceKobo: 80_000 },
      ],
    },
    {
      id: "bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb",
      slug: "suya",
      name: "Beef Suya",
      description: null,
      imageUrl: null,
      priceKobo: 300_000,
      rating: 4.6,
      reviewCount: 8,
      tags: [],
      nutrition: {},
      ingredients: [],
      cuisine: "Nigerian",
      method: [],
      sourceUrl: null,
      isAvailable: false,
      categoryId: null,
      options: [],
    },
  ],
};

describe("normalizeGroupCode", () => {
  it("strips spaces/hyphens and uppercases invite codes", () => {
    expect(normalizeGroupCode("  ab-12 c9 ")).toBe("AB12C9");
  });
});

describe("summarizeGroupBag", () => {
  it("groups items per member, computes live subtotals, and skips sold-out dishes from cart lines", () => {
    const summary = summarizeGroupBag(
      [
        {
          id: "row-1",
          userId: "u1",
          memberName: "Ada",
          menuItemId: "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa",
          quantity: 2,
          optionIds: ["opt11111-1111-1111-1111-111111111111"],
          note: "Extra smoky",
        },
        {
          id: "row-2",
          userId: "u2",
          memberName: "Tunde",
          menuItemId: "bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb",
          quantity: 1,
          optionIds: [],
          note: null,
        },
      ],
      sampleMenu,
    );

    // Ada: 2 * (400,000 + 80,000) = 960,000; Tunde's dish is sold out -> 0
    expect(summary.totalItems).toBe(2);
    expect(summary.totalKobo).toBe(960_000);
    expect(summary.unavailableCount).toBe(1);
    expect(summary.byMember).toHaveLength(2);
    expect(summary.byMember[0].subtotalKobo).toBe(960_000);
    expect(summary.byMember[1].subtotalKobo).toBe(0);
    expect(summary.cartLines).toHaveLength(1);
    expect(summary.cartLines[0].unitPriceKobo).toBe(480_000);
  });
});

