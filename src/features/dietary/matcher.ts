import {
  ALLERGEN_OPTIONS,
  DIETARY_OPTIONS,
  sanitizeAllergens,
  sanitizeDietaryTags,
  type AllergenId,
  type DietaryId,
} from "./constants";

export type DishDietaryInput = {
  name: string;
  description?: string | null;
  ingredients: string[];
  tags: string[];
};

export type AllergenMatch = {
  id: AllergenId;
  label: string;
  emoji: string;
  evidence: string[];
};

export type DietaryConflict = {
  id: DietaryId;
  label: string;
  emoji: string;
  evidence: string[];
};

export type DishSafetyAnalysis = {
  matchedAllergens: AllergenMatch[];
  dietaryConflicts: DietaryConflict[];
  matchedIngredientIndexes: number[];
  hasAllergenRisk: boolean;
  hasDietaryConflict: boolean;
};

const DAIRY_SAFE_PHRASES = [
  "peanut butter",
  "almond butter",
  "cashew butter",
  "cocoa butter",
  "shea butter",
  "coconut milk",
  "almond milk",
  "oat milk",
  "soy milk",
  "rice milk",
  "coconut cream",
  "coconut yogurt",
  "vegan butter",
  "vegan cheese",
];

const TREE_NUT_SAFE_PHRASES = ["coconut", "nutmeg", "butternut", "peanut", "groundnut"];

const MEAT_KEYWORDS = [
  "beef",
  "steak",
  "pork",
  "bacon",
  "ham",
  "lamb",
  "mutton",
  "goat",
  "chicken",
  "turkey",
  "duck",
  "poultry",
  "sausage",
  "chorizo",
  "pepperoni",
  "salami",
  "prosciutto",
  "veal",
  "venison",
  "suya",
  "meatball",
  "meatballs",
  "mince",
];

const PORK_ALCOHOL_KEYWORDS = [
  "pork",
  "bacon",
  "ham",
  "prosciutto",
  "pancetta",
  "chorizo",
  "pepperoni",
  "lard",
  "wine",
  "beer",
  "ale",
  "lager",
  "vodka",
  "rum",
  "whiskey",
  "whisky",
  "brandy",
  "cognac",
  "sherry",
  "bourbon",
  "mirin",
  "sake",
];

const SPICY_KEYWORDS = [
  "chili",
  "chilli",
  "chilies",
  "chillies",
  "cayenne",
  "jalapeno",
  "jalapeño",
  "habanero",
  "scotch bonnet",
  "bird's eye",
  "birds eye",
  "sriracha",
  "tabasco",
  "pepper flakes",
  "red pepper flakes",
  "hot sauce",
  "spicy",
  "peri peri",
  "peri-peri",
];

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function stripSafePhrases(text: string, safePhrases: readonly string[]): string {
  let out = text.toLowerCase();
  for (const phrase of safePhrases) {
    out = out.replace(new RegExp(`\\b${escapeRegex(phrase)}\\b`, "gi"), " ");
  }
  return out;
}

function textHasKeyword(rawText: string, keywords: readonly string[], safePhrases: readonly string[] = []): string | null {
  const cleaned = safePhrases.length > 0 ? stripSafePhrases(rawText, safePhrases) : rawText.toLowerCase();
  for (const kw of keywords) {
    const pattern = new RegExp(`\\b${escapeRegex(kw)}\\b`, "i");
    if (pattern.test(cleaned)) return kw;
  }
  return null;
}

const ALLERGEN_MAP = new Map(ALLERGEN_OPTIONS.map((a) => [a.id, a]));
const DIETARY_MAP = new Map(DIETARY_OPTIONS.map((d) => [d.id, d]));

function findAllergenEvidence(
  dish: DishDietaryInput,
  allergenId: AllergenId,
): { evidence: string[]; ingredientIndexes: number[] } {
  const option = ALLERGEN_MAP.get(allergenId);
  if (!option) return { evidence: [], ingredientIndexes: [] };

  const safePhrases =
    allergenId === "dairy" ? DAIRY_SAFE_PHRASES : allergenId === "tree_nuts" ? TREE_NUT_SAFE_PHRASES : [];

  const evidence: string[] = [];
  const ingredientIndexes: number[] = [];

  for (let i = 0; i < dish.ingredients.length; i++) {
    const line = dish.ingredients[i];
    if (textHasKeyword(line, option.keywords, safePhrases)) {
      ingredientIndexes.push(i);
      if (evidence.length < 3) evidence.push(line);
    }
  }

  // Fallback check on dish name/tags/description when ingredients match or aren't exhaustive.
  const metaChunks = [dish.name, ...dish.tags, dish.description ?? ""].filter(Boolean);
  for (const chunk of metaChunks) {
    const matched = textHasKeyword(chunk, option.keywords, safePhrases);
    if (matched && !evidence.some((e) => e.toLowerCase() === matched.toLowerCase())) {
      if (evidence.length < 3) evidence.push(matched);
    }
  }

  return { evidence, ingredientIndexes };
}

function collectKeywordEvidence(dish: DishDietaryInput, keywords: readonly string[], safePhrases: readonly string[] = []): string[] {
  const evidence: string[] = [];
  for (const line of dish.ingredients) {
    if (textHasKeyword(line, keywords, safePhrases)) {
      evidence.push(line);
      if (evidence.length >= 3) return evidence;
    }
  }
  for (const chunk of [dish.name, ...dish.tags, dish.description ?? ""]) {
    if (!chunk) continue;
    const hit = textHasKeyword(chunk, keywords, safePhrases);
    if (hit) {
      evidence.push(hit);
      if (evidence.length >= 3) return evidence;
    }
  }
  return evidence;
}

/**
 * Inspects a dish's ingredients, name, tags, and description against a user's saved
 * allergens and dietary preferences. Uses word boundaries and safe-phrase filtering
 * (e.g. "eggplant" vs "egg", "coconut milk" vs "dairy") to minimize false positives.
 */
export function analyzeDishSafety(
  dish: DishDietaryInput,
  prefs: { allergens: readonly string[]; dietaryTags: readonly string[] },
): DishSafetyAnalysis {
  const allergens = sanitizeAllergens(prefs.allergens);
  const dietaryTags = sanitizeDietaryTags(prefs.dietaryTags);

  const matchedAllergens: AllergenMatch[] = [];
  const ingredientIndexSet = new Set<number>();

  for (const allergenId of allergens) {
    const meta = ALLERGEN_MAP.get(allergenId);
    if (!meta) continue;
    const { evidence, ingredientIndexes } = findAllergenEvidence(dish, allergenId);
    if (evidence.length > 0) {
      matchedAllergens.push({
        id: meta.id,
        label: meta.label,
        emoji: meta.emoji,
        evidence,
      });
      for (const idx of ingredientIndexes) ingredientIndexSet.add(idx);
    }
  }

  const dietaryConflicts: DietaryConflict[] = [];
  const fishKeywords = ALLERGEN_MAP.get("fish")?.keywords ?? [];
  const shellfishKeywords = ALLERGEN_MAP.get("shellfish")?.keywords ?? [];
  const dairyKeywords = ALLERGEN_MAP.get("dairy")?.keywords ?? [];
  const eggKeywords = ALLERGEN_MAP.get("eggs")?.keywords ?? [];
  const glutenKeywords = ALLERGEN_MAP.get("gluten")?.keywords ?? [];

  for (const tagId of dietaryTags) {
    const meta = DIETARY_MAP.get(tagId);
    if (!meta) continue;

    let evidence: string[] = [];
    if (tagId === "vegetarian") {
      evidence = collectKeywordEvidence(dish, [...MEAT_KEYWORDS, ...fishKeywords, ...shellfishKeywords]);
    } else if (tagId === "vegan") {
      evidence = collectKeywordEvidence(
        dish,
        [...MEAT_KEYWORDS, ...fishKeywords, ...shellfishKeywords, ...dairyKeywords, ...eggKeywords, "honey"],
        DAIRY_SAFE_PHRASES,
      );
    } else if (tagId === "halal") {
      evidence = collectKeywordEvidence(dish, PORK_ALCOHOL_KEYWORDS);
    } else if (tagId === "dairy_free") {
      evidence = collectKeywordEvidence(dish, dairyKeywords, DAIRY_SAFE_PHRASES);
    } else if (tagId === "gluten_free") {
      evidence = collectKeywordEvidence(dish, glutenKeywords);
    } else if (tagId === "low_spice") {
      evidence = collectKeywordEvidence(dish, SPICY_KEYWORDS);
    }

    if (evidence.length > 0) {
      dietaryConflicts.push({
        id: meta.id,
        label: meta.label,
        emoji: meta.emoji,
        evidence,
      });
    }
  }

  return {
    matchedAllergens,
    dietaryConflicts,
    matchedIngredientIndexes: [...ingredientIndexSet].sort((a, b) => a - b),
    hasAllergenRisk: matchedAllergens.length > 0,
    hasDietaryConflict: dietaryConflicts.length > 0,
  };
}

/** Filters a dish list against allergens (and optionally dietary conflicts), tracking exclusion counts. */
export function filterSafeDishes<T extends DishDietaryInput>(
  dishes: readonly T[],
  prefs: { allergens: readonly string[]; dietaryTags: readonly string[] },
  options: { excludeDietaryConflicts?: boolean } = {},
): { safe: T[]; excludedAllergenCount: number; excludedDietaryCount: number } {
  const safe: T[] = [];
  let excludedAllergenCount = 0;
  let excludedDietaryCount = 0;

  for (const dish of dishes) {
    const safety = analyzeDishSafety(dish, prefs);
    if (safety.hasAllergenRisk) {
      excludedAllergenCount++;
      continue;
    }
    if (options.excludeDietaryConflicts && safety.hasDietaryConflict) {
      excludedDietaryCount++;
      continue;
    }
    safe.push(dish);
  }

  return { safe, excludedAllergenCount, excludedDietaryCount };
}

