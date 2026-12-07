import { z } from "zod";

export const ALLERGEN_OPTIONS = [
  {
    id: "peanuts",
    label: "Peanuts",
    emoji: "🥜",
    keywords: ["peanut", "peanuts", "groundnut", "groundnuts"],
  },
  {
    id: "tree_nuts",
    label: "Tree nuts",
    emoji: "🌰",
    keywords: ["almond", "almonds", "cashew", "cashews", "walnut", "walnuts", "pecan", "pecans", "pistachio", "pistachios", "hazelnut", "hazelnuts", "macadamia", "pine nut", "pine nuts", "chestnut", "praline"],
  },
  {
    id: "dairy",
    label: "Dairy",
    emoji: "🧀",
    keywords: ["milk", "cheese", "butter", "cream", "yogurt", "yoghurt", "ghee", "whey", "casein", "paneer", "mozzarella", "parmesan", "cheddar", "ricotta", "mascarpone", "brie", "feta", "buttermilk", "custard", "ice cream"],
  },
  {
    id: "gluten",
    label: "Gluten / Wheat",
    emoji: "🌾",
    keywords: ["wheat", "flour", "bread", "pasta", "noodle", "noodles", "spaghetti", "macaroni", "penne", "couscous", "barley", "rye", "semolina", "breadcrumb", "breadcrumbs", "panko", "pastry", "tortilla", "naan", "pita", "brioche", "udon", "ramen", "lasagne", "lasagna"],
  },
  {
    id: "shellfish",
    label: "Shellfish",
    emoji: "🦐",
    keywords: ["shrimp", "prawn", "prawns", "crab", "lobster", "crayfish", "mussel", "mussels", "clam", "clams", "oyster", "oysters", "scallop", "scallops", "calamari", "squid", "octopus"],
  },
  {
    id: "fish",
    label: "Fish",
    emoji: "🐟",
    keywords: ["fish", "salmon", "tuna", "cod", "tilapia", "mackerel", "haddock", "trout", "sardine", "sardines", "anchovy", "anchovies", "catfish", "halibut", "snapper", "seabass", "sea bass", "kipper", "stockfish"],
  },
  {
    id: "eggs",
    label: "Eggs",
    emoji: "🥚",
    keywords: ["egg", "eggs", "egg yolk", "egg white", "mayonnaise", "mayo", "aioli", "meringue", "omelette"],
  },
  {
    id: "soy",
    label: "Soy",
    emoji: "🫘",
    keywords: ["soy", "soya", "soybean", "soybeans", "tofu", "edamame", "tempeh", "miso", "tamari", "teriyaki"],
  },
  {
    id: "sesame",
    label: "Sesame",
    emoji: "🌱",
    keywords: ["sesame", "tahini", "halva"],
  },
] as const;

export const DIETARY_OPTIONS = [
  {
    id: "vegetarian",
    label: "Vegetarian",
    emoji: "🥗",
    description: "No meat, poultry, or seafood",
  },
  {
    id: "vegan",
    label: "Vegan",
    emoji: "🌿",
    description: "No animal products (meat, seafood, dairy, eggs, honey)",
  },
  {
    id: "halal",
    label: "Halal friendly",
    emoji: "🌙",
    description: "Flags pork, bacon, ham, and alcohol ingredients",
  },
  {
    id: "dairy_free",
    label: "Dairy-free",
    emoji: "🥥",
    description: "Flags milk, cheese, cream, and butter",
  },
  {
    id: "gluten_free",
    label: "Gluten-free",
    emoji: "🌾",
    description: "Flags wheat flour, bread, pasta, and gluten grains",
  },
  {
    id: "low_spice",
    label: "Mild / Low spice",
    emoji: "🫑",
    description: "Flags chili, scotch bonnet, cayenne, and spicy tags",
  },
] as const;

export type AllergenId = (typeof ALLERGEN_OPTIONS)[number]["id"];
export type DietaryId = (typeof DIETARY_OPTIONS)[number]["id"];

export type DietaryPreferences = {
  allergens: AllergenId[];
  dietaryTags: DietaryId[];
};

const ALLERGEN_ID_SET = new Set<string>(ALLERGEN_OPTIONS.map((a) => a.id));
const DIETARY_ID_SET = new Set<string>(DIETARY_OPTIONS.map((d) => d.id));

export function sanitizeAllergens(values: readonly string[] | null | undefined): AllergenId[] {
  if (!values) return [];
  const seen = new Set<AllergenId>();
  for (const v of values) {
    if (ALLERGEN_ID_SET.has(v)) seen.add(v as AllergenId);
  }
  return [...seen];
}

export function sanitizeDietaryTags(values: readonly string[] | null | undefined): DietaryId[] {
  if (!values) return [];
  const seen = new Set<DietaryId>();
  for (const v of values) {
    if (DIETARY_ID_SET.has(v)) seen.add(v as DietaryId);
  }
  return [...seen];
}

export const dietaryPreferencesSchema = z.object({
  allergens: z
    .array(z.string())
    .max(15)
    .transform((arr) => sanitizeAllergens(arr)),
  dietaryTags: z
    .array(z.string())
    .max(10)
    .transform((arr) => sanitizeDietaryTags(arr)),
});

