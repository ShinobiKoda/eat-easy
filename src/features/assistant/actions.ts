"use server";

import { randomUUID } from "node:crypto";
import { refresh } from "next/cache";
import { z } from "zod";
import { sanitizeAllergens, sanitizeDietaryTags } from "@/features/dietary/constants";
import { filterSafeDishes } from "@/features/dietary/matcher";
import { getCurrentUser } from "@/lib/auth";
import { askGeminiJson, isGeminiConfigured } from "@/lib/gemini";
import { hasUsedGuestAiTrial, markGuestAiTrialUsed } from "@/lib/guest";
import { formatMoney } from "@/lib/money";
import { byIp, byUser, rateLimit } from "@/lib/rate-limit";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import { buildDeterministicCombo, COMBO_BUDGET_OPTIONS, classifyDishRole } from "./combo";
import { getCatalogIndex, type RecommendedDish, type SavedRecommendation } from "./data";
import { assistantRequestSchema, BUDGET_OPTIONS, type AssistantRequest } from "./schemas";

const MOOD_TAG_AFFINITY: Record<string, string[]> = {
  Hungry: ["Comfort", "Protein", "Beef", "Chicken", "Pasta"],
  Tired: ["Comfort", "Pasta", "Breakfast", "Sweet"],
  Stressed: ["Comfort", "Sweet", "Pasta", "Warm"],
  Bored: ["Spicy", "Indian", "Seafood", "Grill"],
  "Post-gym": ["Grill", "Protein", "Chicken", "Beef", "Seafood"],
  Celebrating: ["Grill", "Seafood", "Italian", "Indian"],
  "Under the weather": ["Comfort", "Vegetarian", "Breakfast", "Chicken"],
  Adventurous: ["Spicy", "Indian", "Seafood", "Grill"],
};

const geminiPickSchema = z.object({
  item_ids: z.array(z.string()).min(1).max(8),
  reasoning: z.string().trim().min(4).max(400),
});

const GEMINI_RESPONSE_SCHEMA = {
  type: "OBJECT",
  properties: {
    item_ids: {
      type: "ARRAY",
      items: { type: "STRING" },
    },
    reasoning: { type: "STRING" },
  },
  required: ["item_ids", "reasoning"],
};

function scoreDishes(dishes: RecommendedDish[], input: AssistantRequest): RecommendedDish[] {
  const budget = BUDGET_OPTIONS.find((b) => b.id === input.budget) ?? BUDGET_OPTIONS[3];
  const prefSet = new Set(input.preferences.map((p) => p.toLowerCase()));
  const moodTags = new Set(
    input.moods.flatMap((m) => (MOOD_TAG_AFFINITY[m] ?? []).map((t) => t.toLowerCase())),
  );

  return [...dishes]
    .map((d) => {
      let score = d.rating;
      if (d.priceKobo >= budget.minKobo && d.priceKobo <= budget.maxKobo) {
        score += 4;
      } else if (budget.maxKobo !== Infinity && d.priceKobo <= budget.maxKobo * 1.15) {
        score += 1;
      }

      const dishLabels = [...d.tags, ...(d.cuisine ? [d.cuisine] : [])].map((t) => t.toLowerCase());
      for (const label of dishLabels) {
        if (prefSet.has(label)) score += 3;
        if (moodTags.has(label)) score += 2;
      }

      if ((input.partySize === "family" || input.partySize === "group") && d.priceKobo >= 1_100_000) {
        score += 1;
      }
      return { dish: d, score };
    })
    .sort((a, b) => b.score - a.score || b.dish.rating - a.dish.rating)
    .map((entry) => entry.dish);
}

function buildFallbackReasoning(
  input: AssistantRequest,
  picked: RecommendedDish[],
  excludedAllergenCount: number,
): string {
  const moodText = input.moods.slice(0, 2).join(" and ").toLowerCase();
  const budgetLabel = BUDGET_OPTIONS.find((b) => b.id === input.budget)?.description.toLowerCase() ?? "your budget";
  const prefText =
    input.preferences.length > 0 ? ` leaning toward ${input.preferences.slice(0, 3).join(", ")}` : "";
  const restaurants = [...new Set(picked.map((d) => d.restaurant.name))].slice(0, 2).join(" & ");
  const safetyNote = excludedAllergenCount > 0 ? " Screened to avoid your saved allergens." : "";
  return `Top-rated picks from ${restaurants} for when you're feeling ${moodText}${prefText}, matched to ${budgetLabel}.${safetyNote}`;
}

function buildPicksPrompt(
  input: AssistantRequest,
  candidates: RecommendedDish[],
  dietaryTags: readonly string[],
): string {
  const budgetLabel = BUDGET_OPTIONS.find((b) => b.id === input.budget)?.description ?? "any budget";
  const menu = candidates.map((d) => ({
    id: d.id,
    name: d.name,
    kitchen: d.restaurant.name,
    price_ngn: Math.round(d.priceKobo / 100),
    rating: d.rating,
    cuisine: d.cuisine,
    tags: d.tags.slice(0, 5),
  }));

  return [
    "You are Eat Easy's food recommender. Pick 4 to 6 dishes strictly from MENU using their exact id strings.",
    `Customer: moods=[${input.moods.join(", ")}], budget=${budgetLabel}, party=${input.partySize}, preferences=[${input.preferences.join(", ") || "none"}], dietary=[${dietaryTags.join(", ") || "none"}].`,
    "Write a concise, warm 1-2 sentence reasoning mentioning why these dishes fit.",
    `MENU: ${JSON.stringify(menu)}`,
  ].join("\n");
}

function buildComboPrompt(
  input: AssistantRequest,
  kitchenName: string,
  candidates: RecommendedDish[],
  budgetDescription: string,
  dietaryTags: readonly string[],
): string {
  const menu = candidates.map((d) => ({
    id: d.id,
    name: d.name,
    role: classifyDishRole(d),
    category: d.categoryName ?? undefined,
    price_ngn: Math.round(d.priceKobo / 100),
    rating: d.rating,
    tags: d.tags.slice(0, 4),
  }));

  return [
    `You are Eat Easy's meal combo planner. Build a balanced full meal combo (2 to 4 complementary dishes: main + side/dessert/drink) strictly from ${kitchenName}'s MENU using exact id strings.`,
    `Customer: moods=[${input.moods.join(", ")}], total_combo_budget=${budgetDescription}, party=${input.partySize}, preferences=[${input.preferences.join(", ") || "none"}], dietary=[${dietaryTags.join(", ") || "none"}].`,
    "Keep the combined price reasonable for the combo budget and explain how the courses complement each other in 1-2 sentences.",
    `MENU: ${JSON.stringify(menu)}`,
  ].join("\n");
}

export type GenerateRecommendationResult =
  | { ok: true; recommendation: SavedRecommendation; isGuestTrial?: boolean }
  | { ok: false; error: string; code?: "guest_limit_reached" };

export async function generateRecommendation(rawInput: AssistantRequest): Promise<GenerateRecommendationResult> {
  const user = await getCurrentUser();
  const parsed = assistantRequestSchema.safeParse(rawInput);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Check your selections and try again." };
  }
  const input = parsed.data;

  if (!user) {
    if (await hasUsedGuestAiTrial()) {
      return {
        ok: false,
        code: "guest_limit_reached",
        error: "You've used your 1 free AI trial! Create a free account to keep getting unlimited picks and saved history.",
      };
    }
    const guestLimit = await rateLimit("assistant.guest-trial", [byIp()], { limit: 2, windowSeconds: 24 * 60 * 60 });
    if (!guestLimit.ok) {
      return {
        ok: false,
        code: "guest_limit_reached",
        error: "Free guest trial limit reached. Sign up free for unlimited AI picks & combos!",
      };
    }
  } else {
    // Enforce both burst and daily limits per signed-in user before touching Gemini.
    const [burstLimit, dailyLimit] = await Promise.all([
      rateLimit("assistant.recommend.burst", [byUser(user.id)], { limit: 5, windowSeconds: 10 * 60 }),
      rateLimit("assistant.recommend.daily", [byUser(user.id)], { limit: 15, windowSeconds: 24 * 60 * 60 }),
    ]);
    if (!burstLimit.ok) return { ok: false, error: burstLimit.message };
    if (!dailyLimit.ok) return { ok: false, error: dailyLimit.message };
  }

  let catalog: Awaited<ReturnType<typeof getCatalogIndex>>;
  let userAllergens: ReturnType<typeof sanitizeAllergens> = [];
  let userDietaryTags: ReturnType<typeof sanitizeDietaryTags> = [];

  if (user) {
    const supabase = await createClient();
    const [cat, profileRes] = await Promise.all([
      getCatalogIndex(),
      supabase.from("profiles").select("allergens, dietary_tags").eq("id", user.id).maybeSingle(),
    ]);
    catalog = cat;
    userAllergens = sanitizeAllergens(profileRes.data?.allergens);
    userDietaryTags = sanitizeDietaryTags(profileRes.data?.dietary_tags);
  } else {
    catalog = await getCatalogIndex();
  }

  if (input.restaurantId && !catalog.restaurantById.has(input.restaurantId)) {
    return { ok: false, error: "Selected restaurant not found." };
  }

  const available = catalog.allDishes.filter(
    (d) => d.isAvailable && (!input.restaurantId || d.restaurant.id === input.restaurantId),
  );
  if (available.length === 0) {
    return { ok: false, error: "No available dishes match right now." };
  }

  let pool = available;
  let excludedAllergenCount = 0;
  if (user && input.applyAllergens && userAllergens.length > 0) {
    const filtered = filterSafeDishes(available, { allergens: userAllergens, dietaryTags: userDietaryTags });
    pool = filtered.safe;
    excludedAllergenCount = filtered.excludedAllergenCount;

    if (pool.length === 0) {
      return {
        ok: false,
        error:
          "All available dishes here conflict with your saved allergens. Try another kitchen or update your dietary guardrails.",
      };
    }
  }

  let chosenDishes: RecommendedDish[] = [];
  let reasoning = "";
  let savedRestaurantId: string | null = input.restaurantId ?? null;

  if (input.mode === "combo") {
    const comboBudget =
      COMBO_BUDGET_OPTIONS.find((b) => b.id === input.budget) ?? COMBO_BUDGET_OPTIONS[3];
    const fallbackCombo = buildDeterministicCombo(pool, {
      budgetMaxKobo: comboBudget.maxKobo,
      partySize: input.partySize,
      moods: input.moods,
      preferences: input.preferences,
      restaurantId: input.restaurantId,
    });

    if (!fallbackCombo) {
      return { ok: false, error: "We couldn't assemble a combo right now. Try selecting All kitchens." };
    }

    const kitchenPool = pool
      .filter((d) => d.restaurant.id === fallbackCombo.restaurant.id)
      .slice(0, 45);
    const kitchenById = new Map(kitchenPool.map((d) => [d.id, d]));
    savedRestaurantId = fallbackCombo.restaurant.id;

    if (isGeminiConfigured() && kitchenPool.length >= 2) {
      try {
        const ai = await askGeminiJson(
          buildComboPrompt(
            input,
            fallbackCombo.restaurant.name,
            kitchenPool,
            comboBudget.description,
            userDietaryTags,
          ),
          GEMINI_RESPONSE_SCHEMA,
          geminiPickSchema,
        );
        const seen = new Set<string>();
        for (const id of ai.item_ids) {
          const dish = kitchenById.get(id);
          if (dish && !seen.has(id)) {
            seen.add(id);
            chosenDishes.push(dish);
            if (chosenDishes.length >= 4) break;
          }
        }
        if (chosenDishes.length >= 2) {
          reasoning = ai.reasoning;
        } else {
          chosenDishes = [];
        }
      } catch (err) {
        console.warn(
          "[assistant] Gemini combo unavailable, using deterministic combo:",
          err instanceof Error ? err.message : err,
        );
      }
    }

    if (chosenDishes.length === 0) {
      chosenDishes = fallbackCombo.dishes;
      const totalFormatted = formatMoney(fallbackCombo.totalKobo, fallbackCombo.restaurant.currency);
      const safetyNote = excludedAllergenCount > 0 ? " Screened for your saved allergens." : "";
      reasoning = `A ${chosenDishes.length}-dish meal combo from ${fallbackCombo.restaurant.name} totalling ${totalFormatted}, balanced across courses for ${input.moods.slice(0, 2).join(" & ").toLowerCase()} vibes.${safetyNote}`;
    }
  } else {
    const ranked = scoreDishes(pool, input);
    const candidates = ranked.slice(0, 60);
    const candidateById = new Map(candidates.map((d) => [d.id, d]));

    if (isGeminiConfigured()) {
      try {
        const ai = await askGeminiJson(
          buildPicksPrompt(input, candidates, userDietaryTags),
          GEMINI_RESPONSE_SCHEMA,
          geminiPickSchema,
        );
        const seen = new Set<string>();
        for (const id of ai.item_ids) {
          const dish = candidateById.get(id);
          if (dish && !seen.has(id)) {
            seen.add(id);
            chosenDishes.push(dish);
            if (chosenDishes.length >= 6) break;
          }
        }
        reasoning = ai.reasoning;
      } catch (err) {
        console.warn("[assistant] Gemini unavailable, using deterministic scorer:", err instanceof Error ? err.message : err);
      }
    }

    if (chosenDishes.length === 0) {
      chosenDishes = ranked.slice(0, 6);
      reasoning = buildFallbackReasoning(input, chosenDishes, excludedAllergenCount);
    }
  }

  if (!user) {
    await markGuestAiTrialUsed();
    return {
      ok: true,
      isGuestTrial: true,
      recommendation: {
        id: `guest-${randomUUID()}`,
        mode: input.mode,
        moods: input.moods,
        budget: input.budget,
        partySize: input.partySize,
        preferences: input.preferences,
        reasoning,
        createdAt: new Date().toISOString(),
        restaurantName: savedRestaurantId ? (catalog.restaurantById.get(savedRestaurantId)?.name ?? null) : null,
        dishes: chosenDishes,
      },
    };
  }

  const admin = createAdminClient();
  const { data: saved, error: insertError } = await admin
    .from("recommendations")
    .insert({
      user_id: user.id,
      mode: input.mode,
      restaurant_id: savedRestaurantId,
      moods: input.moods,
      budget: input.budget,
      party_size: input.partySize,
      preferences: input.preferences,
      menu_item_ids: chosenDishes.map((d) => d.id),
      reasoning,
    })
    .select("id, created_at")
    .single();

  if (insertError) {
    console.error("[assistant] failed to save recommendation", insertError);
    return { ok: false, error: "Couldn't save your recommendations. Please try again." };
  }

  refresh();

  return {
    ok: true,
    recommendation: {
      id: saved.id,
      mode: input.mode,
      moods: input.moods,
      budget: input.budget,
      partySize: input.partySize,
      preferences: input.preferences,
      reasoning,
      createdAt: saved.created_at,
      restaurantName: savedRestaurantId ? (catalog.restaurantById.get(savedRestaurantId)?.name ?? null) : null,
      dishes: chosenDishes,
    },
  };
}

export async function deleteRecommendation(id: string): Promise<{ ok: true } | { ok: false; error: string }> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Please log in to continue." };

  const parsed = z.uuid().safeParse(id);
  if (!parsed.success) return { ok: false, error: "Invalid recommendation." };

  const supabase = await createClient();
  const { error } = await supabase.from("recommendations").delete().eq("id", parsed.data);
  if (error) {
    console.error("[assistant] failed to delete recommendation", error);
    return { ok: false, error: "Couldn't delete that recommendation." };
  }

  refresh();
  return { ok: true };
}

