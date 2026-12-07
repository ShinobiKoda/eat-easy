import { describe, expect, it } from "vitest";
import { analyzeDishSafety, filterSafeDishes } from "@/features/dietary/matcher";

describe("analyzeDishSafety", () => {
  it("detects allergen matches in ingredients and records exact ingredient indexes", () => {
    const analysis = analyzeDishSafety(
      {
        name: "Satay Chicken Bowl",
        description: "Grilled skewers with aromatic rice",
        ingredients: [
          "300g chicken thighs",
          "2 tbsp roasted peanuts",
          "1 cup jasmine rice",
          "1 tbsp heavy cream",
        ],
        tags: ["Grill"],
      },
      { allergens: ["peanuts", "dairy"], dietaryTags: [] },
    );

    expect(analysis.hasAllergenRisk).toBe(true);
    expect(analysis.matchedAllergens.map((a) => a.id)).toEqual(["peanuts", "dairy"]);
    expect(analysis.matchedIngredientIndexes).toEqual([1, 3]);
  });

  it("avoids false positives for eggplant vs egg and coconut milk / peanut butter vs dairy", () => {
    const analysis = analyzeDishSafety(
      {
        name: "Thai Eggplant & Coconut Curry",
        description: "Rich curry with peanut butter glaze",
        ingredients: [
          "2 charred eggplants",
          "400ml coconut milk",
          "2 tbsp peanut butter",
          "1/2 tsp grated nutmeg",
          "200g butternut squash",
        ],
        tags: ["Vegan"],
      },
      { allergens: ["eggs", "dairy", "tree_nuts"], dietaryTags: ["vegan", "dairy_free"] },
    );

    expect(analysis.hasAllergenRisk).toBe(false);
    expect(analysis.matchedAllergens).toEqual([]);
    expect(analysis.matchedIngredientIndexes).toEqual([]);
    expect(analysis.hasDietaryConflict).toBe(false);
  });

  it("flags vegetarian, halal, and low-spice conflicts accurately", () => {
    const analysis = analyzeDishSafety(
      {
        name: "Crispy Pork & Chili Ramen",
        description: "Slow-cooked belly with fiery chili oil",
        ingredients: ["150g pork belly", "2 red chilies", "100ml rice wine"],
        tags: ["Spicy"],
      },
      { allergens: [], dietaryTags: ["vegetarian", "halal", "low_spice"] },
    );

    expect(analysis.hasDietaryConflict).toBe(true);
    expect(analysis.dietaryConflicts.map((c) => c.id)).toEqual(["vegetarian", "halal", "low_spice"]);
  });
});

describe("filterSafeDishes", () => {
  it("excludes dishes matching saved allergens and reports exclusion counts", () => {
    const dishes = [
      {
        id: "1",
        name: "Garlic Herb Chicken",
        ingredients: ["chicken breast", "garlic", "olive oil"],
        tags: ["Grill"],
      },
      {
        id: "2",
        name: "Spicy Tiger Prawns",
        ingredients: ["king prawns", "scotch bonnet"],
        tags: ["Seafood", "Spicy"],
      },
      {
        id: "3",
        name: "Creamy Alfredo",
        ingredients: ["pasta", "parmesan cheese", "butter"],
        tags: ["Pasta"],
      },
    ];

    const res = filterSafeDishes(dishes, {
      allergens: ["shellfish", "dairy"],
      dietaryTags: ["low_spice"],
    });

    expect(res.excludedAllergenCount).toBe(2);
    expect(res.excludedDietaryCount).toBe(0);
    expect(res.safe.map((d) => d.id)).toEqual(["1"]);
  });
});

