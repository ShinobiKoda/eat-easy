"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { byUser, rateLimit } from "@/lib/rate-limit";
import { createClient } from "@/lib/supabase/server";

const toggleSchema = z.object({
  kind: z.enum(["restaurant", "dish"]),
  targetId: z.uuid(),
  desired: z.boolean().optional(),
});

export type ToggleFavoriteResult =
  | { ok: true; favorited: boolean }
  | { ok: false; code: "unauthenticated" | "rate_limited" | "invalid" | "error"; error: string };

export async function toggleFavorite(input: {
  kind: "restaurant" | "dish";
  targetId: string;
  desired?: boolean;
}): Promise<ToggleFavoriteResult> {
  const parsed = toggleSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, code: "invalid", error: "Invalid favorite target." };
  }

  const user = await getCurrentUser();
  if (!user) {
    return { ok: false, code: "unauthenticated", error: "Please log in to save favorites." };
  }

  const limit = await rateLimit("favorites.toggle", [byUser(user.id)], { limit: 60, windowSeconds: 60 });
  if (!limit.ok) {
    return { ok: false, code: "rate_limited", error: limit.message };
  }

  const { kind, targetId, desired } = parsed.data;
  const supabase = await createClient();
  const column = kind === "restaurant" ? "restaurant_id" : "menu_item_id";

  try {
    let shouldFavorite = desired;

    if (shouldFavorite === undefined) {
      const { data: existing, error: lookupError } = await supabase
        .from("favorites")
        .select("id")
        .eq("user_id", user.id)
        .eq(column, targetId)
        .maybeSingle();
      if (lookupError) throw lookupError;
      shouldFavorite = !existing;
    }

    if (shouldFavorite) {
      if (kind === "restaurant") {
        const { data: r, error: rErr } = await supabase
          .from("restaurants")
          .select("id")
          .eq("id", targetId)
          .eq("is_active", true)
          .maybeSingle();
        if (rErr) throw rErr;
        if (!r) return { ok: false, code: "invalid", error: "Kitchen is no longer available." };
      } else {
        const { data: dish, error: dErr } = await supabase
          .from("menu_items")
          .select("id")
          .eq("id", targetId)
          .maybeSingle();
        if (dErr) throw dErr;
        if (!dish) return { ok: false, code: "invalid", error: "Dish is no longer available." };
      }

      const payload: {
        user_id: string;
        restaurant_id: string | null;
        menu_item_id: string | null;
      } =
        kind === "restaurant"
          ? { user_id: user.id, restaurant_id: targetId, menu_item_id: null }
          : { user_id: user.id, restaurant_id: null, menu_item_id: targetId };

      const { error: insertError } = await supabase.from("favorites").insert(payload);
      // Ignore duplicate key conflict (23505) so rapid toggles remain idempotent.
      if (insertError && insertError.code !== "23505") throw insertError;

      refresh();
      return { ok: true, favorited: true };
    }

    const { error: deleteError } = await supabase
      .from("favorites")
      .delete()
      .eq("user_id", user.id)
      .eq(column, targetId);
    if (deleteError) throw deleteError;

    refresh();
    return { ok: true, favorited: false };
  } catch (err) {
    console.error("[favorites] toggle failed", err);
    return { ok: false, code: "error", error: "Couldn't update favorite. Please try again." };
  }
}

