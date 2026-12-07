import { describe, expect, it } from "vitest";
import { buildDeterministicCombo } from "@/features/assistant/combo";
import type { CatalogDish } from "@/features/catalog/data";

function dish(partial: Partial<CatalogDish> & Pick<CatalogDish, "id" | "name" | "priceKobo">): CatalogDish {
  return {
    slug: partial.id,
    description: null,
    imageUrl: null,
    rating: 4.7,
    reviewCount: 15,
    tags: [],
    ingredients: [],
    cuisine: "Nigerian",
    isAvailable: true,
    categoryId: null,
    categoryName: null,
    restaurant: {
      id: "r1",
      slug: "lagos-flame",
      name: "Lagos Flame",
      currency: "NGN",
      latitude: null,
      longitude: null,
    },
    ...partial,
  };
}

describe("buildDeterministicCombo", () => {
  it("builds a single-kitchen multi-course combo within budget", () => {
    const dishes: CatalogDish[] = [
      dish({ id: "m1", name: "Smoky Jollof Chicken", priceKobo: 900_000, categoryName: "Mains" }),
      dish({ id: "s1", name: "Spicy Plantain Side", priceKobo: 300_000, categoryName: "Sides" }),
      dish({ id: "d1", name: "Coconut Tart", priceKobo: 450_000, categoryName: "Desserts" }),
      dish({
        id: "other-m1",
        name: "Wagyu Burger",
        priceKobo: 1_500_000,
        categoryName: "Mains",
        restaurant: { id: "r2", slug: "ember", name: "Ember", currency: "NGN", latitude: null, longitude: null },
      }),
    ];

    const combo = buildDeterministicCombo(dishes, {
      budgetMaxKobo: 1_800_000,
      partySize: "partner",
      moods: ["Hungry"],
      preferences: [],
    });

    expect(combo).not.toBeNull();
    expect(combo!.restaurant.id).toBe("r1");
    expect(combo!.dishes.map((d) => d.id)).toEqual(["m1", "s1", "d1"]);
    expect(combo!.totalKobo).toBe(1_650_000);
    expect(combo!.roles).toEqual({ m1: "main", s1: "side", d1: "dessert" });
  });

  it("respects explicit restaurantId even if another kitchen has more courses", () => {
    const dishes: CatalogDish[] = [
      dish({ id: "m1", name: "Smoky Jollof", priceKobo: 800_000, categoryName: "Mains" }),
      dish({ id: "s1", name: "Slaw Side", priceKobo: 250_000, categoryName: "Sides" }),
      dish({
        id: "r2-1",
        name: "Truffle Steak",
        priceKobo: 1_400_000,
        categoryName: "Mains",
        restaurant: { id: "r2", slug: "ember", name: "Ember", currency: "NGN", latitude: null, longitude: null },
      }),
      dish({
        id: "r2-2",
        name: "Garlic Fries",
        priceKobo: 400_000,
        categoryName: "Sides",
        restaurant: { id: "r2", slug: "ember", name: "Ember", currency: "NGN", latitude: null, longitude: null },
      }),
    ];

    const combo = buildDeterministicCombo(dishes, {
      budgetMaxKobo: Infinity,
      partySize: "solo",
      moods: ["Celebrating"],
      preferences: [],
      restaurantId: "r2",
    });

    expect(combo).not.toBeNull();
    expect(combo!.restaurant.id).toBe("r2");
    expect(combo!.dishes.every((d) => d.restaurant.id === "r2")).toBe(true);
  });

  it("returns null when no dishes match", () => {
    const combo = buildDeterministicCombo([], {
      budgetMaxKobo: Infinity,
      partySize: "solo",
      moods: ["Hungry"],
      preferences: [],
    });
    expect(combo).toBeNull();
  });
});

