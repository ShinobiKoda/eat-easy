import type { CatalogDish } from "@/features/catalog/data";
import { MOOD_OPTIONS, type PartyId } from "./schemas";

export type ComboRole = "main" | "side" | "dessert" | "drink";

export const COMBO_BUDGET_OPTIONS = [
  {
    id: "combo_under_20k",
    label: "Value combo",
    description: "Under ₦20,000 total",
    emoji: "💰",
    maxKobo: 2_000_000,
  },
  {
    id: "combo_20k_35k",
    label: "Balanced feast",
    description: "₦20,000 – ₦35,000 total",
    emoji: "💵",
    maxKobo: 3_500_000,
  },
  {
    id: "combo_over_35k",
    label: "Chef's spread",
    description: "₦35,000+ total",
    emoji: "💎",
    maxKobo: Infinity,
  },
  {
    id: "any",
    label: "No limit",
    description: "Best balance regardless of price",
    emoji: "🍽️",
    maxKobo: Infinity,
  },
] as const;

export type ComboBudgetId = (typeof COMBO_BUDGET_OPTIONS)[number]["id"];

const DESSERT_KEYWORDS = ["dessert", "cake", "tart", "pie", "pudding", "ice cream", "tiramisu", "brownie", "sweet", "cheesecake", "mousse", "cookie", "baklava", "pastry"];
const DRINK_KEYWORDS = ["drink", "juice", "smoothie", "shake", "tea", "coffee", "soda", "lemonade", "cocktail", "mocktail", "water", "lassi"];
const SIDE_KEYWORDS = ["starter", "side", "salad", "soup", "snack", "bread", "fries", "wing", "skewers", "small plate", "appetizer", "samosa", "spring roll", "coleslaw"];

/** Infers whether a dish acts as a main, side/starter, dessert, or drink inside a meal combo. */
export function classifyDishRole(dish: {
  name: string;
  categoryName?: string | null;
  tags: string[];
}): ComboRole {
  const haystack = [dish.categoryName ?? "", dish.name, ...dish.tags].join(" ").toLowerCase();
  if (DRINK_KEYWORDS.some((kw) => haystack.includes(kw))) return "drink";
  if (DESSERT_KEYWORDS.some((kw) => haystack.includes(kw))) return "dessert";
  if (SIDE_KEYWORDS.some((kw) => haystack.includes(kw))) return "side";
  return "main";
}

export type ComboResult<T extends Pick<CatalogDish, "id" | "name" | "priceKobo" | "rating" | "tags" | "cuisine" | "restaurant"> & { categoryName?: string | null }> = {
  restaurant: T["restaurant"];
  dishes: T[];
  roles: Record<string, ComboRole>;
  totalKobo: number;
};

type MoodTagMap = Record<(typeof MOOD_OPTIONS)[number]["id"], string[]>;
const COMBO_MOOD_AFFINITY: Partial<MoodTagMap> = {
  Hungry: ["Comfort", "Protein", "Beef", "Chicken", "Pasta"],
  Tired: ["Comfort", "Pasta", "Breakfast", "Sweet"],
  Stressed: ["Comfort", "Sweet", "Pasta", "Warm"],
  Bored: ["Spicy", "Indian", "Seafood", "Grill"],
  "Post-gym": ["Grill", "Protein", "Chicken", "Beef", "Seafood"],
  Celebrating: ["Grill", "Seafood", "Italian", "Indian"],
  "Under the weather": ["Comfort", "Vegetarian", "Breakfast", "Chicken"],
  Adventurous: ["Spicy", "Indian", "Seafood", "Grill"],
};

function scoreDishForCombo<
  T extends Pick<CatalogDish, "id" | "name" | "priceKobo" | "rating" | "tags" | "cuisine"> & { categoryName?: string | null },
>(dish: T, moods: readonly string[], preferences: readonly string[]): number {
  const prefSet = new Set(preferences.map((p) => p.toLowerCase()));
  const moodSet = new Set(
    moods.flatMap((m) => (COMBO_MOOD_AFFINITY[m as keyof MoodTagMap] ?? []).map((t) => t.toLowerCase())),
  );

  let score = dish.rating;
  const labels = [...dish.tags, ...(dish.cuisine ? [dish.cuisine] : [])].map((l) => l.toLowerCase());
  for (const label of labels) {
    if (prefSet.has(label)) score += 3;
    if (moodSet.has(label)) score += 2;
  }
  return score;
}

/**
 * Builds a single-kitchen multi-dish meal combo from candidate dishes.
 * Prioritizes role diversity (main + side/dessert/drink) and respects the combined budget ceiling when finite.
 */
export function buildDeterministicCombo<
  T extends Pick<CatalogDish, "id" | "name" | "priceKobo" | "rating" | "tags" | "cuisine" | "restaurant"> & {
    categoryName?: string | null;
  },
>(
  dishes: readonly T[],
  options: {
    budgetMaxKobo: number;
    partySize: PartyId;
    moods: readonly string[];
    preferences: readonly string[];
    restaurantId?: string;
  },
): ComboResult<T> | null {
  if (dishes.length === 0) return null;

  const byKitchen = new Map<string, T[]>();
  for (const dish of dishes) {
    if (options.restaurantId && dish.restaurant.id !== options.restaurantId) continue;
    const list = byKitchen.get(dish.restaurant.id) ?? [];
    list.push(dish);
    byKitchen.set(dish.restaurant.id, list);
  }

  if (byKitchen.size === 0) return null;

  const targetCount = options.partySize === "family" || options.partySize === "group" ? 4 : options.partySize === "partner" ? 3 : 2;
  const budgetCap = Number.isFinite(options.budgetMaxKobo) ? options.budgetMaxKobo : Infinity;

  let bestKitchenDishes: T[] | null = null;
  let bestKitchenScore = -Infinity;

  for (const kitchenDishes of byKitchen.values()) {
    const sorted = [...kitchenDishes].sort(
      (a, b) =>
        scoreDishForCombo(b, options.moods, options.preferences) -
          scoreDishForCombo(a, options.moods, options.preferences) || a.priceKobo - b.priceKobo,
    );
    const hasPair = sorted.length >= 2 ? 10 : 0;
    const topScore = sorted
      .slice(0, Math.min(3, sorted.length))
      .reduce((sum, d) => sum + scoreDishForCombo(d, options.moods, options.preferences), 0);
    const roleCount = new Set(sorted.map((d) => classifyDishRole(d))).size;
    const candidateScore = hasPair + roleCount * 2 + topScore;

    if (candidateScore > bestKitchenScore) {
      bestKitchenScore = candidateScore;
      bestKitchenDishes = sorted;
    }
  }

  if (!bestKitchenDishes || bestKitchenDishes.length === 0) return null;

  // Pick role-diverse dishes first within the total combo budget.
  const roleOrder: ComboRole[] =
    options.partySize === "family" || options.partySize === "group"
      ? ["main", "main", "side", "dessert"]
      : ["main", "side", "dessert", "drink"];

  const chosen: T[] = [];
  const chosenIds = new Set<string>();
  const roles: Record<string, ComboRole> = {};
  let runningTotal = 0;

  // Prefer affordable options when budgetCap is tight.
  const scoredPool = bestKitchenDishes.map((dish) => ({
    dish,
    role: classifyDishRole(dish),
    score: scoreDishForCombo(dish, options.moods, options.preferences),
  }));

  for (const desiredRole of roleOrder) {
    if (chosen.length >= targetCount) break;
    const candidate = scoredPool.find(
      (entry) =>
        !chosenIds.has(entry.dish.id) &&
        entry.role === desiredRole &&
        runningTotal + entry.dish.priceKobo <= budgetCap,
    );
    if (candidate) {
      chosen.push(candidate.dish);
      chosenIds.add(candidate.dish.id);
      roles[candidate.dish.id] = candidate.role;
      runningTotal += candidate.dish.priceKobo;
    }
  }

  // Fill remaining slots with top scoring items that fit budgetCap.
  for (const entry of scoredPool) {
    if (chosen.length >= targetCount) break;
    if (chosenIds.has(entry.dish.id)) continue;
    if (runningTotal + entry.dish.priceKobo <= budgetCap) {
      chosen.push(entry.dish);
      chosenIds.add(entry.dish.id);
      roles[entry.dish.id] = entry.role;
      runningTotal += entry.dish.priceKobo;
    }
  }

  // Fallback if tight budget prevented picking anything or left only 1 item when ≥2 exist: pick cheapest 2.
  if (chosen.length === 0 || (chosen.length === 1 && scoredPool.length >= 2)) {
    const byCheapest = [...scoredPool].sort((a, b) => a.dish.priceKobo - b.dish.priceKobo);
    chosen.length = 0;
    chosenIds.clear();
    runningTotal = 0;
    for (const entry of byCheapest.slice(0, Math.min(targetCount, byCheapest.length))) {
      chosen.push(entry.dish);
      chosenIds.add(entry.dish.id);
      roles[entry.dish.id] = entry.role;
      runningTotal += entry.dish.priceKobo;
    }
  }

  return {
    restaurant: chosen[0].restaurant,
    dishes: chosen,
    roles,
    totalKobo: runningTotal,
  };
}

