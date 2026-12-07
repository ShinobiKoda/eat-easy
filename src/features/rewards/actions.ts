"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { byUser, rateLimit } from "@/lib/rate-limit";
import { createClient } from "@/lib/supabase/server";

export type RedeemResult =
  | { ok: true; coupon: { code: string; description: string; expiresAt: string } }
  | { ok: false; error: string };

export async function redeemPoints(tierId: string): Promise<RedeemResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Please log in to continue." };

  const parsed = z.string().trim().min(1).max(40).safeParse(tierId);
  if (!parsed.success) return { ok: false, error: "Invalid reward selection." };

  const limit = await rateLimit("rewards.redeem", [byUser(user.id)], { limit: 10, windowSeconds: 10 * 60 });
  if (!limit.ok) return { ok: false, error: limit.message };

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("redeem_points_for_coupon", { p_tier_id: parsed.data });

  if (error) {
    if (error.code === "42501") return { ok: false, error: "Please log in to continue." };
    if (error.code === "P0001") return { ok: false, error: error.message };
    console.error("[rewards] redeem failed", error);
    return { ok: false, error: "Couldn't redeem points right now. Please try again." };
  }

  refresh();
  return {
    ok: true,
    coupon: {
      code: data.code,
      description: data.description,
      expiresAt: data.expires_at,
    },
  };
}

export async function dismissWelcomePopup(): Promise<{ ok: boolean }> {
  const user = await getCurrentUser();
  if (!user) return { ok: false };

  const supabase = await createClient();
  const { error } = await supabase.rpc("dismiss_welcome_popup");
  if (error) {
    console.error("[rewards] dismiss welcome popup failed", error);
    return { ok: false };
  }

  refresh();
  return { ok: true };
}

export async function setLuckyDay(
  day: number,
): Promise<
  | { ok: true; luckyDayOfWeek: number; luckyDayUpdatedAt: string | null }
  | { ok: false; error: string }
> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Please log in to continue." };

  const parsed = z.number().int().min(0).max(6).safeParse(day);
  if (!parsed.success) return { ok: false, error: "Choose a valid weekday." };

  const limit = await rateLimit("rewards.lucky-day", [byUser(user.id)], {
    limit: 10,
    windowSeconds: 10 * 60,
  });
  if (!limit.ok) return { ok: false, error: limit.message };

  try {
    const supabase = await createClient();
    const { data, error } = await supabase.rpc("set_lucky_day", { p_day: parsed.data });

    if (error) {
      if (error.code === "P0001") return { ok: false, error: error.message };
      console.error("[rewards] set_lucky_day failed", error);
      return { ok: false, error: "Couldn't update your Lucky Day. Please try again." };
    }

    refresh();
    return {
      ok: true,
      luckyDayOfWeek: data.lucky_day_of_week ?? parsed.data,
      luckyDayUpdatedAt: data.lucky_day_updated_at ?? null,
    };
  } catch (err) {
    console.error("[rewards] unexpected set_lucky_day error", err);
    return { ok: false, error: "Couldn't update your Lucky Day. Please try again." };
  }
}

