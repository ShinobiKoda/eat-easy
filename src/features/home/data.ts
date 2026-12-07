import "server-only";

import { getCatalogIndex, type CatalogDish } from "@/features/catalog/data";
import { getPublicPromoCoupons } from "@/features/checkout/data";
import { sanitizeAllergens, sanitizeDietaryTags, type AllergenId, type DietaryId } from "@/features/dietary/constants";
import { getMyFavoritesPreview, type FavoriteEntry } from "@/features/favorites/data";
import { getGuestOrdersFromGrants, getMyOrders } from "@/features/orders/data";
import type { OrderStatus } from "@/features/orders/status";
import { getMyAddresses, type SavedAddress } from "@/features/profile/data";
import { getWelcomeOffer, WEEKLY_MILESTONES, type WelcomeOffer } from "@/features/rewards/data";
import { getWatDayOfWeek } from "@/features/rewards/streaks";
import { getCurrentUser } from "@/lib/auth";
import type { Coords } from "@/lib/geo";
import { getGuestOrderGrants, hasUsedGuestAiTrial } from "@/lib/guest";
import type { Database } from "@/lib/supabase/database.types";
import { createClient } from "@/lib/supabase/server";

type CouponKind = Database["public"]["Enums"]["coupon_kind"];

export type HomeDeal = {
  id: string;
  code: string;
  kind: CouponKind;
  description: string;
  percentOff: number;
  amountOffKobo: number;
  maxDiscountKobo: number | null;
  minSubtotalKobo: number;
  expiresAt: string;
  isPersonal: boolean;
};

export type HomeActiveOrder = {
  id: string;
  status: OrderStatus;
  restaurantName: string;
  scheduledFor: string | null;
  guestToken?: string;
};

export type HomeReorderOrder = {
  id: string;
  restaurantName: string;
  createdAt: string;
  totalKobo: number;
  currency: string;
  itemCount: number;
  preview: string;
  guestToken?: string;
};

export type HomeDashboardData = {
  isGuest: boolean;
  guestAiTrialUsed: boolean;
  firstName: string;
  serverNowMs: number;
  defaultAddress: SavedAddress | null;
  restaurantCoords: Coords[];
  pointsBalance: number;
  currentStreakWeeks: number;
  isLuckyDayToday: boolean;
  weeklyOrders: number;
  nextMilestone: { threshold: number; percent: number } | null;
  allergens: AllergenId[];
  dietaryTags: DietaryId[];
  welcomeOffer: WelcomeOffer;
  activeOrders: HomeActiveOrder[];
  reorderableOrders: HomeReorderOrder[];
  favorites: FavoriteEntry[];
  favoritesTotal: number;
  deals: HomeDeal[];
  topRatedDishes: CatalogDish[];
  flashSpotlights: CatalogDish[];
  under10kDishes: CatalogDish[];
  cuisines: string[];
};

/** Matches Postgres `date_trunc('week', now())` (Monday 00:00 UTC). */
function currentIsoWeekStartUtc(nowMs: number): string {
  const now = new Date(nowMs);
  const day = now.getUTCDay() || 7;
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - (day - 1))).toISOString();
}

function buildCatalogBuckets(catalog: Awaited<ReturnType<typeof getCatalogIndex>>) {
  const availableDishes = catalog.allDishes.filter((d) => d.isAvailable);
  const topRatedDishes = [...availableDishes]
    .sort((a, b) => b.rating - a.rating || b.reviewCount - a.reviewCount || a.name.localeCompare(b.name))
    .slice(0, 18);

  const flashSpotlights = [...availableDishes]
    .filter((d) => d.priceKobo >= 400_000)
    .sort((a, b) => b.reviewCount - a.reviewCount || b.rating - a.rating)
    .slice(0, 6);

  const under10kDishes = [...availableDishes]
    .filter((d) => d.priceKobo <= 1_000_000)
    .sort((a, b) => b.rating - a.rating || a.priceKobo - b.priceKobo)
    .slice(0, 6);

  const cuisineCounts = new Map<string, number>();
  for (const d of topRatedDishes) {
    if (d.cuisine) cuisineCounts.set(d.cuisine, (cuisineCounts.get(d.cuisine) ?? 0) + 1);
  }
  const cuisines = [...cuisineCounts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 6)
    .map(([c]) => c);

  const restaurantCoords: Coords[] = [];
  for (const r of catalog.restaurants) {
    if (typeof r.latitude === "number" && typeof r.longitude === "number") {
      restaurantCoords.push({ latitude: r.latitude, longitude: r.longitude });
    }
  }

  return { topRatedDishes, flashSpotlights, under10kDishes, cuisines, restaurantCoords };
}

function formatDeals<
  T extends {
    id: string;
    user_id: string | null;
    code: string;
    kind: CouponKind;
    description: string;
    percent_off: number;
    amount_off_kobo: number;
    max_discount_kobo: number | null;
    min_subtotal_kobo: number;
    expires_at: string;
    usage_limit: number | null;
    used_count: number;
  },
>(rows: T[], redeemedIds: Set<string>): HomeDeal[] {
  const seenCodes = new Set<string>();
  const deals: HomeDeal[] = [];

  for (const c of rows) {
    if (redeemedIds.has(c.id)) continue;
    if (c.usage_limit !== null && c.used_count >= c.usage_limit) continue;
    if (seenCodes.has(c.code)) continue;
    seenCodes.add(c.code);

    deals.push({
      id: c.id,
      code: c.code,
      kind: c.kind,
      description: c.description,
      percentOff: c.percent_off,
      amountOffKobo: c.amount_off_kobo,
      maxDiscountKobo: c.max_discount_kobo,
      minSubtotalKobo: c.min_subtotal_kobo,
      expiresAt: c.expires_at,
      isPersonal: Boolean(c.user_id),
    });
  }

  deals.sort((a, b) => {
    const scoreA = a.percentOff * 1000 + Math.round(a.amountOffKobo / 100);
    const scoreB = b.percentOff * 1000 + Math.round(b.amountOffKobo / 100);
    return scoreB - scoreA || Date.parse(a.expiresAt) - Date.parse(b.expiresAt);
  });

  return deals.slice(0, 4);
}

export async function getHomeDashboardData(): Promise<HomeDashboardData> {
  // Always call auth/runtime IO before reading the clock for Next.js 16 cacheComponents.
  const user = await getCurrentUser();
  const serverNowMs = Date.now();
  const nowIso = new Date(serverNowMs).toISOString();

  if (!user) {
    const [catalog, publicCoupons, grants, guestAiTrialUsed] = await Promise.all([
      getCatalogIndex(),
      getPublicPromoCoupons(nowIso),
      getGuestOrderGrants(),
      hasUsedGuestAiTrial(),
    ]);
    const guestOrders = await getGuestOrdersFromGrants(grants);
    const buckets = buildCatalogBuckets(catalog);

    const activeOrders: HomeActiveOrder[] = guestOrders
      .filter((o) => ["paid", "preparing", "ready"].includes(o.status))
      .map((o) => ({
        id: o.id,
        status: o.status as OrderStatus,
        restaurantName: o.restaurants?.name ?? "Restaurant",
        scheduledFor: o.scheduled_for,
        guestToken: o.guest_token ?? undefined,
      }));

    const reorderableOrders: HomeReorderOrder[] = guestOrders
      .filter((o) => ["completed", "ready", "preparing", "paid"].includes(o.status))
      .slice(0, 3)
      .map((o) => ({
        id: o.id,
        restaurantName: o.restaurants?.name ?? "Restaurant",
        createdAt: o.created_at,
        totalKobo: o.total_kobo,
        currency: o.currency,
        itemCount: o.order_items.reduce((sum, i) => sum + i.quantity, 0),
        preview: o.order_items.map((i) => `${i.quantity}× ${i.name}`).join(", "),
        guestToken: o.guest_token ?? undefined,
      }));

    return {
      isGuest: true,
      guestAiTrialUsed,
      firstName: "there",
      serverNowMs,
      defaultAddress: null,
      pointsBalance: 0,
      currentStreakWeeks: 0,
      isLuckyDayToday: false,
      weeklyOrders: 0,
      nextMilestone: null,
      allergens: [],
      dietaryTags: [],
      welcomeOffer: null,
      activeOrders,
      reorderableOrders,
      favorites: [],
      favoritesTotal: 0,
      deals: formatDeals(publicCoupons, new Set()),
      ...buckets,
    };
  }

  const supabase = await createClient();
  const weekStartIso = currentIsoWeekStartUtc(serverNowMs);

  const [
    catalog,
    profileRes,
    rewardRes,
    weeklyRes,
    addresses,
    orders,
    favoritesPreview,
    welcomeOffer,
    couponsRes,
    redemptionsRes,
  ] = await Promise.all([
    getCatalogIndex(),
    supabase.from("profiles").select("allergens, dietary_tags").eq("id", user.id).maybeSingle(),
    supabase
      .from("reward_accounts")
      .select("points_balance, current_streak_weeks, lucky_day_of_week")
      .eq("user_id", user.id)
      .maybeSingle(),
    supabase
      .from("orders")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id)
      .gte("paid_at", weekStartIso)
      .in("status", ["paid", "preparing", "ready", "completed"]),
    getMyAddresses(),
    getMyOrders(10),
    getMyFavoritesPreview(6),
    getWelcomeOffer(),
    supabase
      .from("coupons")
      .select(
        "id, user_id, code, kind, description, percent_off, amount_off_kobo, max_discount_kobo, min_subtotal_kobo, starts_at, expires_at, usage_limit, used_count",
      )
      .or(`user_id.eq.${user.id},user_id.is.null`)
      .lte("starts_at", nowIso)
      .gt("expires_at", nowIso)
      .order("expires_at", { ascending: true }),
    supabase.from("coupon_redemptions").select("coupon_id").eq("user_id", user.id),
  ]);

  if (profileRes.error) throw profileRes.error;
  if (rewardRes.error) throw rewardRes.error;
  if (weeklyRes.error) throw weeklyRes.error;
  if (couponsRes.error) throw couponsRes.error;
  if (redemptionsRes.error) throw redemptionsRes.error;

  const redeemedIds = new Set(redemptionsRes.data.map((r) => r.coupon_id));
  const buckets = buildCatalogBuckets(catalog);

  const weeklyOrders = weeklyRes.count ?? 0;
  const nextMilestone = WEEKLY_MILESTONES.find((m) => weeklyOrders < m.threshold) ?? null;
  const defaultAddress = addresses.find((a) => a.isDefault) ?? addresses[0] ?? null;

  const activeOrders: HomeActiveOrder[] = orders
    .filter((o) => ["paid", "preparing", "ready"].includes(o.status))
    .map((o) => ({
      id: o.id,
      status: o.status as OrderStatus,
      restaurantName: o.restaurants?.name ?? "Restaurant",
      scheduledFor: o.scheduled_for,
    }));

  const reorderableOrders: HomeReorderOrder[] = orders
    .filter((o) => ["completed", "ready", "preparing", "paid"].includes(o.status))
    .slice(0, 3)
    .map((o) => ({
      id: o.id,
      restaurantName: o.restaurants?.name ?? "Restaurant",
      createdAt: o.created_at,
      totalKobo: o.total_kobo,
      currency: o.currency,
      itemCount: o.order_items.reduce((sum, i) => sum + i.quantity, 0),
      preview: o.order_items.map((i) => `${i.quantity}× ${i.name}`).join(", "),
    }));

  const todayWatDow = getWatDayOfWeek(serverNowMs);
  const luckyDay = rewardRes.data?.lucky_day_of_week ?? null;

  return {
    isGuest: false,
    guestAiTrialUsed: false,
    firstName: user.fullName?.split(" ")[0] ?? "there",
    serverNowMs,
    defaultAddress,
    pointsBalance: rewardRes.data?.points_balance ?? 0,
    currentStreakWeeks: rewardRes.data?.current_streak_weeks ?? 0,
    isLuckyDayToday: luckyDay !== null && luckyDay === todayWatDow,
    weeklyOrders,
    nextMilestone: nextMilestone ? { threshold: nextMilestone.threshold, percent: nextMilestone.percent } : null,
    allergens: sanitizeAllergens(profileRes.data?.allergens),
    dietaryTags: sanitizeDietaryTags(profileRes.data?.dietary_tags),
    welcomeOffer,
    activeOrders,
    reorderableOrders,
    favorites: favoritesPreview.items,
    favoritesTotal: favoritesPreview.total,
    deals: formatDeals(couponsRes.data, redeemedIds),
    ...buckets,
  };
}
