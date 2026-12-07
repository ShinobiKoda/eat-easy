"use server";

import { refresh, updateTag } from "next/cache";
import { z } from "zod";
import { CATALOG_TAG } from "@/features/catalog/data";
import { getCurrentUser } from "@/lib/auth";
import { byUser, rateLimit } from "@/lib/rate-limit";
import { createClient } from "@/lib/supabase/server";
import type { DishReviewItem } from "./data";
import { reviewInputSchema } from "./rating-math";

export type SubmitReviewResult =
  | { ok: true; review: DishReviewItem }
  | { ok: false; error: string };

export async function submitDishReview(input: {
  menuItemId: string;
  rating: number;
  comment?: string;
}): Promise<SubmitReviewResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Please log in to leave a review." };

  const parsed = reviewInputSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Check your review details." };
  }

  const limit = await rateLimit("reviews.submit", [byUser(user.id)], {
    limit: 20,
    windowSeconds: 10 * 60,
  });
  if (!limit.ok) return { ok: false, error: limit.message };

  try {
    const supabase = await createClient();
    const { data, error } = await supabase.rpc("upsert_dish_review", {
      p_menu_item_id: parsed.data.menuItemId,
      p_rating: parsed.data.rating,
      p_comment: parsed.data.comment ?? undefined,
    });

    if (error) {
      if (error.code === "P0001") return { ok: false, error: error.message };
      console.error("[reviews] upsert failed", error);
      return { ok: false, error: "Couldn't save your review. Please try again." };
    }

    updateTag(CATALOG_TAG);
    refresh();
    return {
      ok: true,
      review: {
        id: data.id,
        userId: data.user_id,
        reviewerName: data.reviewer_name,
        rating: data.rating,
        comment: data.comment,
        createdAt: data.created_at,
        updatedAt: data.updated_at,
      },
    };
  } catch (err) {
    console.error("[reviews] unexpected error", err);
    return { ok: false, error: "Couldn't save your review. Please try again." };
  }
}

export async function deleteDishReview(reviewId: string): Promise<{ ok: true } | { ok: false; error: string }> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Please log in to continue." };

  const id = z.uuid().safeParse(reviewId);
  if (!id.success) return { ok: false, error: "Invalid review." };

  const limit = await rateLimit("reviews.delete", [byUser(user.id)], {
    limit: 20,
    windowSeconds: 10 * 60,
  });
  if (!limit.ok) return { ok: false, error: limit.message };

  try {
    const supabase = await createClient();
    const { error } = await supabase
      .from("dish_reviews")
      .delete()
      .eq("id", id.data)
      .eq("user_id", user.id);

    if (error) {
      console.error("[reviews] delete failed", error);
      return { ok: false, error: "Couldn't delete that review. Please try again." };
    }

    updateTag(CATALOG_TAG);
    refresh();
    return { ok: true };
  } catch (err) {
    console.error("[reviews] unexpected delete error", err);
    return { ok: false, error: "Couldn't delete that review. Please try again." };
  }
}

