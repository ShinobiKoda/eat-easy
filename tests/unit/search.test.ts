import { describe, expect, it } from "vitest";
import type { CatalogDish, CatalogIndex, Restaurant } from "@/features/catalog/data";
import { searchCatalog } from "@/features/search/search-catalog";

function makeIndex(): CatalogIndex {
  const r1: Restaurant = {
    id: "11111111-1111-1111-1111-111111111111",
    slug: "lagos-flame",
    name: "Lagos Flame",
    description: "Wood-fired suya and smokehouse bowls",
    address: "14 Victoria Island, Lagos",
    latitude: null,
    longitude: null,
    imageUrl: null,
    currency: "NGN",
  };
  const r2: Restaurant = {
    id: "22222222-2222-2222-2222-222222222222",
    slug: "noodle-bar",
    name: "Koto Noodle Bar",
    description: "Steaming ramen and wok noodles",
    address: "8 Lekki Phase 1, Lagos",
    latitude: null,
    longitude: null,
    imageUrl: null,
    currency: "NGN",
  };

  const dishes: CatalogDish[] = [
    {
      id: "aaaa1111-1111-1111-1111-111111111111",
      slug: "smoky-jollof-chicken",
      name: "Smoky Jollof Chicken",
      description: "Chargrilled chicken over smoky jollof rice",
      imageUrl: null,
      priceKobo: 450_000,
      rating: 4.9,
      reviewCount: 40,
      tags: ["Spicy", "Rice"],
      ingredients: ["2 cups long-grain rice", "3 scotch bonnet peppers", "1 tbsp thyme"],
      cuisine: "Nigerian",
      isAvailable: true,
      categoryId: null,
      restaurant: { id: r1.id, slug: r1.slug, name: r1.name, currency: r1.currency, latitude: null, longitude: null },
    },
    {
      id: "bbbb2222-2222-2222-2222-222222222222",
      slug: "garlic-tonkotsu-ramen",
      name: "Tonkotsu Ramen",
      description: "Slow-simmered pork broth with soft egg",
      imageUrl: null,
      priceKobo: 620_000,
      rating: 4.7,
      reviewCount: 25,
      tags: ["Noodles", "Warm"],
      ingredients: ["4 cloves roasted garlic", "200g ramen noodles", "1 boiled egg"],
      cuisine: "Japanese",
      isAvailable: true,
      categoryId: null,
      restaurant: { id: r2.id, slug: r2.slug, name: r2.name, currency: r2.currency, latitude: null, longitude: null },
    },
    {
      id: "cccc3333-3333-3333-3333-333333333333",
      slug: "chicken-yakitori",
      name: "Chicken Yakitori",
      description: "Glazed chicken skewers",
      imageUrl: null,
      priceKobo: 320_000,
      rating: 4.5,
      reviewCount: 12,
      tags: ["Grill"],
      ingredients: ["chicken thighs", "soy glaze"],
      cuisine: "Japanese",
      isAvailable: false,
      categoryId: null,
      restaurant: { id: r2.id, slug: r2.slug, name: r2.name, currency: r2.currency, latitude: null, longitude: null },
    },
  ];

  return {
    restaurants: [r1, r2],
    restaurantById: new Map([
      [r1.id, r1],
      [r2.id, r2],
    ]),
    allDishes: dishes,
    dishById: new Map(dishes.map((d) => [d.id, d])),
  };
}

describe("searchCatalog", () => {
  it("matches dishes by ingredient and reports the matched ingredient reason", () => {
    const res = searchCatalog(makeIndex(), { query: "garlic" });
    expect(res.dishes.map((d) => d.slug)).toEqual(["garlic-tonkotsu-ramen"]);
    expect(res.dishes[0].matchReason).toBe("Ingredient: 4 cloves roasted garlic");
    expect(res.restaurants).toEqual([]);
  });

  it("matches kitchens by served cuisine even if the restaurant name differs", () => {
    const res = searchCatalog(makeIndex(), { query: "japanese" });
    expect(res.restaurants.map((r) => r.slug)).toEqual(["noodle-bar"]);
    expect(res.dishes.map((d) => d.slug)).toEqual(["garlic-tonkotsu-ramen", "chicken-yakitori"]);
  });

  it("ranks available matches ahead of sold-out items and supports pagination", () => {
    const index = makeIndex();
    const page1 = searchCatalog(index, { query: "chicken", type: "dishes", page: 1, pageSize: 1 });
    expect(page1.totalDishes).toBe(2);
    expect(page1.totalDishPages).toBe(2);
    expect(page1.dishes.map((d) => d.slug)).toEqual(["smoky-jollof-chicken"]);

    const page2 = searchCatalog(index, { query: "chicken", type: "dishes", page: 2, pageSize: 1 });
    expect(page2.dishes.map((d) => d.slug)).toEqual(["chicken-yakitori"]);
  });

  it("filters out restaurants when type is dishes and vice versa", () => {
    const index = makeIndex();
    const onlyDishes = searchCatalog(index, { query: "lagos", type: "dishes" });
    expect(onlyDishes.restaurants).toEqual([]);
    expect(onlyDishes.dishes.map((d) => d.slug)).toEqual(["smoky-jollof-chicken"]);

    const onlyRestaurants = searchCatalog(index, { query: "lagos", type: "restaurants" });
    expect(onlyRestaurants.dishes).toEqual([]);
    expect(onlyRestaurants.restaurants.map((r) => r.slug)).toEqual(["lagos-flame", "noodle-bar"]);
  });
});

