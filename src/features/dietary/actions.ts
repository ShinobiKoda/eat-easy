"use server";

import { refresh } from "next/cache";
import { getCurrentUser } from "@/lib/auth";
import { byUser, rateLimit } from "@/lib/rate-limit";
import { createClient } from "@/lib/supabase/server";
import {
  dietaryPreferencesSchema,
  type AllergenId,
  type DietaryId,
} from "./constants";

export type UpdateDietaryResult =
  | { ok: true; allergens: AllergenId[]; dietaryTags: DietaryId[] }
  | { ok: false; error: string };

export async function updateDietaryPreferences(input: {
  allergens: string[];
  dietaryTags: string[];
}): Promise<UpdateDietaryResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Please log in to continue." };

  const parsed = dietaryPreferencesSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid dietary preferences." };
  }

  const limit = await rateLimit("profile.dietary", [byUser(user.id)], {
    limit: 30,
    windowSeconds: 10 * 60,
  });
  if (!limit.ok) return { ok: false, error: limit.message };

  try {
    const supabase = await createClient();
    const { error } = await supabase
      .from("profiles")
      .update({
        allergens: parsed.data.allergens,
        dietary_tags: parsed.data.dietaryTags,
      })
      .eq("id", user.id);

    if (error) {
      console.error("[dietary] profile update failed", error);
      return { ok: false, error: "Couldn't save your dietary preferences. Please try again." };
    }

    refresh();
    return {
      ok: true,
      allergens: parsed.data.allergens,
      dietaryTags: parsed.data.dietaryTags,
    };
  } catch (err) {
    console.error("[dietary] unexpected error", err);
    return { ok: false, error: "Couldn't save your dietary preferences. Please try again." };
  }
}

