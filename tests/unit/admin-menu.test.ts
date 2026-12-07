import { describe, expect, it } from "vitest";
import {
  categoryInputSchema,
  DISH_SLUG_REGEX,
  dishInputSchema,
  extractMenuImageStoragePath,
  optionInputSchema,
  parseLineList,
  parseTagList,
  slugifyDishName,
} from "@/features/admin/menu-utils";

const RESTAURANT_ID = "11111111-1111-4111-8111-111111111111";
const CATEGORY_ID = "22222222-2222-4222-8222-222222222222";
const MENU_ITEM_ID = "33333333-3333-4333-8333-333333333333";

describe("slugifyDishName", () => {
  it("normalizes accents, symbols, and spaces into database-safe slugs", () => {
    const slug = slugifyDishName("Sautéed Jollof & Peppered Gizzard (Large!)");
    expect(slug).toBe("sauteed-jollof-peppered-gizzard-large");
    expect(DISH_SLUG_REGEX.test(slug)).toBe(true);
  });

  it("caps slug length cleanly without trailing dashes and falls back on empty input", () => {
    const longSlug = slugifyDishName("A ".repeat(50));
    expect(longSlug.length).toBeLessThanOrEqual(64);
    expect(DISH_SLUG_REGEX.test(longSlug)).toBe(true);
    expect(slugifyDishName("   !!!   ")).toBe("dish");
  });
});

describe("parseTagList & parseLineList", () => {
  it("deduplicates lowercase tags and converts spaces to dashes", () => {
    expect(parseTagList("Spicy, chef special, HALAL, spicy\nVegetarian")).toEqual([
      "spicy",
      "chef-special",
      "halal",
      "vegetarian",
    ]);
  });

  it("strips bullet and numbered list prefixes per line", () => {
    expect(parseLineList("- Tomatoes\n* Onions\n1. Scotch bonnet\n2) Palm oil\n\n")).toEqual([
      "Tomatoes",
      "Onions",
      "Scotch bonnet",
      "Palm oil",
    ]);
  });
});

describe("extractMenuImageStoragePath", () => {
  it("extracts paths inside menu-images and rejects traversal or foreign URLs", () => {
    const valid = `https://abc.supabase.co/storage/v1/object/public/menu-images/${RESTAURANT_ID}/dish-1.webp`;
    expect(extractMenuImageStoragePath(valid)).toBe(`${RESTAURANT_ID}/dish-1.webp`);
    expect(extractMenuImageStoragePath(valid, RESTAURANT_ID)).toBe(`${RESTAURANT_ID}/dish-1.webp`);
    expect(extractMenuImageStoragePath(valid, "99999999-9999-4999-8999-999999999999")).toBeNull();

    expect(
      extractMenuImageStoragePath(
        `https://abc.supabase.co/storage/v1/object/public/avatars/${RESTAURANT_ID}/pic.webp`,
      ),
    ).toBeNull();
    expect(
      extractMenuImageStoragePath(
        `https://abc.supabase.co/storage/v1/object/public/menu-images/${RESTAURANT_ID}/../secret.webp`,
      ),
    ).toBeNull();
    expect(extractMenuImageStoragePath("https://images.unsplash.com/photo-123")).toBeNull();
  });
});

describe("admin menu Zod schemas", () => {
  it("accepts valid dish payloads and cleans optional nutrition keys", () => {
    const parsed = dishInputSchema.safeParse({
      restaurantId: RESTAURANT_ID,
      categoryId: CATEGORY_ID,
      name: "  Smoky Party Jollof  ",
      slug: "smoky-party-jollof",
      description: "Firewood smoky jollof rice.",
      priceNaira: 4500,
      cuisine: "Nigerian",
      isAvailable: true,
      imageUrl: "https://abc.supabase.co/storage/v1/object/public/menu-images/x/y.webp",
      tags: ["spicy", "halal"],
      ingredients: ["Rice", "Tomatoes"],
      method: ["Roast peppers"],
      nutrition: { kcal: 620, protein: "28", carbs: "", fat: undefined },
    });

    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.name).toBe("Smoky Party Jollof");
      expect(parsed.data.nutrition).toEqual({ kcal: 620, protein: 28 });
    }
  });

  it("rejects negative prices, invalid slugs, and unsafe image URL schemes", () => {
    expect(
      dishInputSchema.safeParse({
        restaurantId: RESTAURANT_ID,
        name: "Test Dish",
        priceNaira: -10,
      }).success,
    ).toBe(false);

    expect(
      dishInputSchema.safeParse({
        restaurantId: RESTAURANT_ID,
        name: "Test Dish",
        slug: "Bad_Slug!",
        priceNaira: 1000,
      }).success,
    ).toBe(false);

    expect(
      dishInputSchema.safeParse({
        restaurantId: RESTAURANT_ID,
        name: "Test Dish",
        priceNaira: 1000,
        imageUrl: "javascript:alert(1)",
      }).success,
    ).toBe(false);
  });

  it("validates category and add-on option schemas", () => {
    expect(
      categoryInputSchema.safeParse({ restaurantId: RESTAURANT_ID, name: "Swallow & Soups" }).success,
    ).toBe(true);
    expect(categoryInputSchema.safeParse({ restaurantId: RESTAURANT_ID, name: "A" }).success).toBe(false);

    expect(
      optionInputSchema.safeParse({
        menuItemId: MENU_ITEM_ID,
        name: "Extra Fried Plantain",
        priceNaira: 800,
      }).success,
    ).toBe(true);
    expect(
      optionInputSchema.safeParse({
        menuItemId: MENU_ITEM_ID,
        name: "Negative Extra",
        priceNaira: -50,
      }).success,
    ).toBe(false);
  });
});

