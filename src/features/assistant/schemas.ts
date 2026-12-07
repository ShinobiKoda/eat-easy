import { z } from "zod";

export const MOOD_OPTIONS = [
  { id: "Hungry", label: "Hungry", emoji: "😋" },
  { id: "Tired", label: "Tired", emoji: "😴" },
  { id: "Stressed", label: "Stressed", emoji: "😮‍💨" },
  { id: "Bored", label: "Bored", emoji: "😐" },
  { id: "Post-gym", label: "Post-gym", emoji: "💪" },
  { id: "Celebrating", label: "Celebrating", emoji: "🎉" },
  { id: "Under the weather", label: "Under the weather", emoji: "🤒" },
  { id: "Adventurous", label: "Adventurous", emoji: "🧭" },
] as const;

export const BUDGET_OPTIONS = [
  {
    id: "under_10k",
    label: "Budget friendly",
    description: "Under ₦10,000",
    emoji: "💰",
    minKobo: 0,
    maxKobo: 1_000_000,
  },
  {
    id: "10k_15k",
    label: "Mid-range",
    description: "₦10,000 – ₦15,000",
    emoji: "💵",
    minKobo: 1_000_000,
    maxKobo: 1_500_000,
  },
  {
    id: "over_15k",
    label: "Treat yourself",
    description: "₦15,000+",
    emoji: "💎",
    minKobo: 1_500_000,
    maxKobo: Infinity,
  },
  {
    id: "any",
    label: "No limit",
    description: "Show me the best matches",
    emoji: "🍽️",
    minKobo: 0,
    maxKobo: Infinity,
  },
] as const;

export const PARTY_OPTIONS = [
  { id: "solo", label: "Just me", description: "Meal for one", emoji: "🧑" },
  { id: "partner", label: "With a partner", description: "Dinner for two", emoji: "👫" },
  { id: "family", label: "Family", description: "3 – 4 people", emoji: "👨‍👩‍👧‍👦" },
  { id: "group", label: "Group", description: "5+ people", emoji: "🎉" },
] as const;

export const PREFERENCE_OPTIONS = [
  { id: "Spicy", label: "Spicy", emoji: "🌶️" },
  { id: "Comfort", label: "Comfort", emoji: "🍲" },
  { id: "Grill", label: "Grill", emoji: "🔥" },
  { id: "Chicken", label: "Chicken", emoji: "🍗" },
  { id: "Beef", label: "Beef", emoji: "🥩" },
  { id: "Seafood", label: "Seafood", emoji: "🦐" },
  { id: "Vegetarian", label: "Vegetarian", emoji: "🥗" },
  { id: "Pasta", label: "Pasta", emoji: "🍝" },
  { id: "Breakfast", label: "Breakfast", emoji: "🍳" },
  { id: "Indian", label: "Indian", emoji: "🍛" },
  { id: "Italian", label: "Italian", emoji: "🍕" },
  { id: "Sweet", label: "Sweet", emoji: "🍮" },
] as const;

const moodIds = MOOD_OPTIONS.map((m) => m.id) as [string, ...string[]];

const budgetIds = [
  "under_10k",
  "10k_15k",
  "over_15k",
  "any",
  "combo_under_20k",
  "combo_20k_35k",
  "combo_over_35k",
] as const;

const partyIds = ["solo", "partner", "family", "group"] as const;

const prefIds = PREFERENCE_OPTIONS.map((p) => p.id) as [string, ...string[]];

export const assistantRequestSchema = z.object({
  mode: z.enum(["picks", "combo"]).default("picks"),
  applyAllergens: z.boolean().default(true),
  moods: z.array(z.enum(moodIds)).min(1, "Pick at least one mood").max(4, "Pick up to 4 moods"),
  budget: z.enum(budgetIds),
  partySize: z.enum(partyIds),
  preferences: z.array(z.enum(prefIds)).max(6, "Pick up to 6 preferences").default([]),
  restaurantId: z
    .uuid()
    .optional()
    .or(z.literal("").transform(() => undefined)),
});

export type AssistantRequest = z.infer<typeof assistantRequestSchema>;
export type BudgetId = (typeof BUDGET_OPTIONS)[number]["id"] | "combo_under_20k" | "combo_20k_35k" | "combo_over_35k";
export type PartyId = (typeof PARTY_OPTIONS)[number]["id"];
export type AssistantMode = "picks" | "combo";

