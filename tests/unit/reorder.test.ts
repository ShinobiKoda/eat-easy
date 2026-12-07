import { describe, expect, it } from "vitest";
import type { Menu } from "@/features/catalog/data";
import { reconcileReorder } from "@/features/orders/reorder";

const baseMenu: Menu = {
  restaurant: {
    id: "11111111-1111-1111-1111-111111111111",
    slug: "lagos-flame",
    name: "Lagos Flame",
    description: null,
    address: "VI, Lagos",
    latitude: null,
    longitude: null,
    imageUrl: null,
    currency: "NGN",
  },
  categories: [],
  items: [
    {
      id: "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa",
      slug: "jollof-bowl",
      name: "Smoky Jollof Bowl",
      description: null,
      imageUrl: "https://example.com/jollof.jpg",
      priceKobo: 400_000,
      rating: 4.8,
      reviewCount: 18,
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
      slug: "suya-wrap",
      name: "Beef Suya Wrap",
      description: null,
      imageUrl: null,
      priceKobo: 300_000,
      rating: 4.6,
      reviewCount: 9,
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

describe("reconcileReorder", () => {
  it("re-computes current live prices when menu prices changed cleanly", () => {
    const result = reconcileReorder(
      [
        {
          menu_item_id: "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa",
          name: "Smoky Jollof Bowl",
          quantity: 2,
          unit_price_kobo: 420_000, // historical price (base 350k + 70k plantain)
          options: [{ id: "opt11111-1111-1111-1111-111111111111", name: "Extra Plantain", price_kobo: 70_000 }],
        },
      ],
      baseMenu,
    );

    // Live price is 400,000 + 80,000 = 480,000 per item; qty 2 = 960,000
    expect(result.unavailableItems).toEqual([]);
    expect(result.droppedOptions).toEqual([]);
    expect(result.priceChanged).toBe(true);
    expect(result.oldSubtotalKobo).toBe(840_000);
    expect(result.newSubtotalKobo).toBe(960_000);
    expect(result.lines).toHaveLength(1);
    expect(result.lines[0].unitPriceKobo).toBe(480_000);
    expect(result.lines[0].options).toEqual([
      { id: "opt11111-1111-1111-1111-111111111111", name: "Extra Plantain", priceKobo: 80_000 },
    ]);
  });

  it("flags sold-out and removed dishes and drops discontinued add-ons", () => {
    const result = reconcileReorder(
      [
        {
          menu_item_id: "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa",
          name: "Smoky Jollof Bowl",
          quantity: 1,
          unit_price_kobo: 480_000,
          options: [
            { id: "opt11111-1111-1111-1111-111111111111", name: "Extra Plantain", price_kobo: 80_000 },
            { id: "opt22222-2222-2222-2222-222222222222", name: "Discontinued Slaw", price_kobo: 50_000 },
          ],
        },
        {
          menu_item_id: "bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb",
          name: "Beef Suya Wrap",
          quantity: 1,
          unit_price_kobo: 300_000,
          options: [],
        },
        {
          menu_item_id: null,
          name: "Deleted Seasonal Salad",
          quantity: 1,
          unit_price_kobo: 250_000,
          options: [],
        },
      ],
      baseMenu,
    );

    expect(result.lines).toHaveLength(1);
    expect(result.lines[0].unitPriceKobo).toBe(480_000);
    expect(result.unavailableItems).toEqual([
      { name: "Beef Suya Wrap", reason: "sold_out" },
      { name: "Deleted Seasonal Salad", reason: "removed" },
    ]);
    expect(result.droppedOptions).toEqual([
      { itemName: "Smoky Jollof Bowl", optionName: "Discontinued Slaw" },
    ]);
  });
});

