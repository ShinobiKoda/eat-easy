import "server-only";

import { getRestaurants } from "@/features/catalog/data";
import { getMyAddresses } from "@/features/profile/data";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export async function getCheckoutPageData() {
  const user = await requireUser();
  const supabase = await createClient();
  const serverNowMs = Date.now();
  const nowIso = new Date(serverNowMs).toISOString();

  const [couponsRes, redemptionsRes, addresses, restaurants] = await Promise.all([
    supabase
      .from("coupons")
      .select("id, code, description, expires_at, usage_limit, used_count, min_subtotal_kobo")
      .eq("user_id", user.id)
      .gt("expires_at", nowIso)
      .order("expires_at"),
    supabase.from("coupon_redemptions").select("coupon_id").eq("user_id", user.id),
    getMyAddresses(),
    getRestaurants(),
  ]);

  if (couponsRes.error) throw couponsRes.error;
  if (redemptionsRes.error) throw redemptionsRes.error;

  const redeemedIds = new Set(redemptionsRes.data.map((r) => r.coupon_id));
  const coupons = couponsRes.data
    .filter((c) => !redeemedIds.has(c.id) && (c.usage_limit === null || c.used_count < c.usage_limit))
    .map((c) => ({
      code: c.code,
      description: c.description,
      expiresAt: c.expires_at,
      minSubtotalKobo: c.min_subtotal_kobo,
    }));

  const restaurantAddresses = Object.fromEntries(restaurants.map((r) => [r.id, r.address]));
  const restaurantCoords = Object.fromEntries(
    restaurants.map((r) => [r.id, { latitude: r.latitude, longitude: r.longitude }]),
  );

  return {
    coupons,
    addresses,
    restaurantAddresses,
    restaurantCoords,
    serverNowMs,
  };
}

