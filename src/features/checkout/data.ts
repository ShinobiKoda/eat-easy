import "server-only";

import { getRestaurants } from "@/features/catalog/data";
import { getMyAddresses } from "@/features/profile/data";
import { getCurrentUser } from "@/lib/auth";
import { createAdminClient, createClient } from "@/lib/supabase/server";

export async function getPublicPromoCoupons(nowIso: string) {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("coupons")
    .select(
      "id, user_id, code, kind, description, percent_off, amount_off_kobo, max_discount_kobo, min_subtotal_kobo, starts_at, expires_at, usage_limit, used_count",
    )
    .is("user_id", null)
    .lte("starts_at", nowIso)
    .gt("expires_at", nowIso)
    .order("expires_at", { ascending: true });
  if (error) throw error;
  return data;
}

export async function getCheckoutPageData() {
  const user = await getCurrentUser();
  const serverNowMs = Date.now();
  const nowIso = new Date(serverNowMs).toISOString();
  const isPaystackTestMode =
    (process.env.NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY ?? "").startsWith("pk_test_") ||
    (process.env.PAYSTACK_SECRET_KEY ?? "").startsWith("sk_test_");

  const restaurantsPromise = getRestaurants();

  if (!user) {
    const [publicCoupons, restaurants] = await Promise.all([
      getPublicPromoCoupons(nowIso),
      restaurantsPromise,
    ]);

    const coupons = publicCoupons
      .filter((c) => c.usage_limit === null || c.used_count < c.usage_limit)
      .map((c) => ({
        code: c.code,
        description: c.description,
        expiresAt: c.expires_at,
        minSubtotalKobo: c.min_subtotal_kobo,
      }));

    return {
      isGuest: true,
      isPaystackTestMode,
      coupons,
      addresses: [],
      restaurantAddresses: Object.fromEntries(restaurants.map((r) => [r.id, r.address])),
      restaurantCoords: Object.fromEntries(
        restaurants.map((r) => [r.id, { latitude: r.latitude, longitude: r.longitude }]),
      ),
      serverNowMs,
    };
  }

  const supabase = await createClient();
  const [couponsRes, publicPromos, redemptionsRes, addresses, restaurants] = await Promise.all([
    supabase
      .from("coupons")
      .select("id, code, description, expires_at, usage_limit, used_count, min_subtotal_kobo")
      .eq("user_id", user.id)
      .gt("expires_at", nowIso)
      .order("expires_at"),
    getPublicPromoCoupons(nowIso),
    supabase.from("coupon_redemptions").select("coupon_id").eq("user_id", user.id),
    getMyAddresses(),
    restaurantsPromise,
  ]);

  if (couponsRes.error) throw couponsRes.error;
  if (redemptionsRes.error) throw redemptionsRes.error;

  const redeemedIds = new Set(redemptionsRes.data.map((r) => r.coupon_id));
  const seenCodes = new Set<string>();
  const coupons: { code: string; description: string; expiresAt: string; minSubtotalKobo: number }[] = [];

  for (const c of [...couponsRes.data, ...publicPromos]) {
    if (redeemedIds.has(c.id)) continue;
    if (c.usage_limit !== null && c.used_count >= c.usage_limit) continue;
    if (seenCodes.has(c.code)) continue;
    seenCodes.add(c.code);
    coupons.push({
      code: c.code,
      description: c.description,
      expiresAt: c.expires_at,
      minSubtotalKobo: c.min_subtotal_kobo,
    });
  }

  return {
    isGuest: false,
    isPaystackTestMode,
    coupons,
    addresses,
    restaurantAddresses: Object.fromEntries(restaurants.map((r) => [r.id, r.address])),
    restaurantCoords: Object.fromEntries(
      restaurants.map((r) => [r.id, { latitude: r.latitude, longitude: r.longitude }]),
    ),
    serverNowMs,
  };
}
