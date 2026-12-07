import "server-only";

import { getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import {
  sanitizeAllergens,
  sanitizeDietaryTags,
  type AllergenId,
  type DietaryId,
} from "./constants";

export async function getMyDietaryPreferences(): Promise<{
  signedIn: boolean;
  allergens: AllergenId[];
  dietaryTags: DietaryId[];
}> {
  const user = await getCurrentUser();
  if (!user) return { signedIn: false, allergens: [], dietaryTags: [] };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("profiles")
    .select("allergens, dietary_tags")
    .eq("id", user.id)
    .maybeSingle();

  if (error) throw error;

  return {
    signedIn: true,
    allergens: sanitizeAllergens(data?.allergens),
    dietaryTags: sanitizeDietaryTags(data?.dietary_tags),
  };
}

