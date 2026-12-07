import "server-only";

import { requireUser } from "@/lib/auth";
import { paginateMeta } from "@/lib/pagination";
import type { Database } from "@/lib/supabase/database.types";
import { createClient } from "@/lib/supabase/server";

export const TX_PAGE_SIZE = 10;

export const WEEKLY_MILESTONES = [
  { threshold: 15, percent: 5 },
  { threshold: 30, percent: 10 },
  { threshold: 50, percent: 15 },
] as const;

export type CouponKind = Database["public"]["Enums"]["coupon_kind"];

export type WelcomeOffer = {
  code: string;
  description: string;
  percentOff: number;
  expiresAt: string;
} | null;

export type RewardTier = {
  id: string;
  name: string;
  description: string;
  pointsCost: number;
  amountOffKobo: number;
  minSubtotalKobo: number;
  validDays: number;
};

export type RewardCoupon = {
  id: string;
  code: string;
  kind: CouponKind;
  description: string;
  percentOff: number;
  amountOffKobo: number;
  maxDiscountKobo: number | null;
  minSubtotalKobo: number;
  expiresAt: string;
  createdAt: string;
  status: "active" | "used" | "expired";
};

export type RewardTransaction = {
  id: string;
  kind: "order_earned" | "coupon_redeemed" | "adjustment";
  points: number;
  description: string;
  orderId: string | null;
  createdAt: string;
};

export type RewardsPageData = {
  balance: number;
  lifetimePoints: number;
  weeklyOrders: number;
  currentStreakWeeks: number;
  longestStreakWeeks: number;
  luckyDayOfWeek: number | null;
  luckyDayUpdatedAt: string | null;
  serverNowMs: number;
  tiers: RewardTier[];
  activeCoupons: RewardCoupon[];
  pastCoupons: RewardCoupon[];
  transactions: RewardTransaction[];
  txTotal: number;
  txPage: number;
  txTotalPages: number;
  txPageSize: number;
};

/** Matches Postgres `date_trunc('week', now())` (Monday 00:00 UTC). */
function currentIsoWeekStartUtc(): Date {
  const now = new Date();
  const day = now.getUTCDay() || 7;
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - (day - 1)));
}

export async function getWelcomeOffer(): Promise<WelcomeOffer> {
  const user = await requireUser();
  const supabase = await createClient();
  const nowIso = new Date().toISOString();

  const [accountRes, couponsRes, redemptionsRes] = await Promise.all([
    supabase.from("reward_accounts").select("welcome_seen_at").eq("user_id", user.id).maybeSingle(),
    supabase
      .from("coupons")
      .select("id, code, description, percent_off, expires_at, usage_limit, used_count")
      .eq("user_id", user.id)
      .eq("kind", "welcome")
      .gt("expires_at", nowIso)
      .order("created_at", { ascending: false }),
    supabase.from("coupon_redemptions").select("coupon_id").eq("user_id", user.id),
  ]);

  if (accountRes.error) throw accountRes.error;
  if (couponsRes.error) throw couponsRes.error;
  if (redemptionsRes.error) throw redemptionsRes.error;

  if (accountRes.data?.welcome_seen_at) return null;

  const redeemedIds = new Set(redemptionsRes.data.map((r) => r.coupon_id));
  const offer = couponsRes.data.find(
    (c) => !redeemedIds.has(c.id) && (c.usage_limit === null || c.used_count < c.usage_limit),
  );

  if (!offer) return null;

  return {
    code: offer.code,
    description: offer.description,
    percentOff: offer.percent_off,
    expiresAt: offer.expires_at,
  };
}

export async function getRewardsPageData({ txPage = 1 }: { txPage?: number } = {}): Promise<RewardsPageData> {
  const user = await requireUser();
  const supabase = await createClient();
  const serverNowMs = Date.now();
  const weekStartIso = currentIsoWeekStartUtc().toISOString();
  const initialFrom = (Math.max(1, txPage) - 1) * TX_PAGE_SIZE;
  const initialTo = initialFrom + TX_PAGE_SIZE - 1;

  const [accountRes, tiersRes, txRes, couponsRes, redemptionsRes, weeklyRes] = await Promise.all([
    supabase
      .from("reward_accounts")
      .select(
        "points_balance, lifetime_points, current_streak_weeks, longest_streak_weeks, lucky_day_of_week, lucky_day_updated_at",
      )
      .eq("user_id", user.id)
      .maybeSingle(),
    supabase
      .from("reward_tiers")
      .select("id, name, description, points_cost, amount_off_kobo, min_subtotal_kobo, valid_days")
      .eq("is_active", true)
      .order("sort_order"),
    supabase
      .from("reward_transactions")
      .select("id, kind, points, description, order_id, created_at", { count: "exact" })
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .range(initialFrom, initialTo),
    supabase
      .from("coupons")
      .select(
        "id, code, kind, description, percent_off, amount_off_kobo, max_discount_kobo, min_subtotal_kobo, expires_at, usage_limit, used_count, created_at",
      )
      .eq("user_id", user.id)
      .order("created_at", { ascending: false }),
    supabase.from("coupon_redemptions").select("coupon_id").eq("user_id", user.id),
    supabase
      .from("orders")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id)
      .gte("paid_at", weekStartIso)
      .in("status", ["paid", "preparing", "ready", "completed"]),
  ]);

  if (accountRes.error) throw accountRes.error;
  if (tiersRes.error) throw tiersRes.error;
  if (txRes.error) throw txRes.error;
  if (couponsRes.error) throw couponsRes.error;
  if (redemptionsRes.error) throw redemptionsRes.error;
  if (weeklyRes.error) throw weeklyRes.error;

  const txTotal = txRes.count ?? 0;
  const txMeta = paginateMeta(txTotal, txPage, TX_PAGE_SIZE);
  let txRows = txRes.data;
  if (txTotal > 0 && txMeta.page !== Math.max(1, txPage)) {
    const clamped = await supabase
      .from("reward_transactions")
      .select("id, kind, points, description, order_id, created_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .range(txMeta.from, txMeta.to);
    if (clamped.error) throw clamped.error;
    txRows = clamped.data;
  }

  const redeemedIds = new Set(redemptionsRes.data.map((r) => r.coupon_id));

  const activeCoupons: RewardCoupon[] = [];
  const pastCoupons: RewardCoupon[] = [];

  for (const c of couponsRes.data) {
    const isUsed = redeemedIds.has(c.id) || (c.usage_limit !== null && c.used_count >= c.usage_limit);
    const isExpired = Date.parse(c.expires_at) <= serverNowMs;
    const status: RewardCoupon["status"] = isUsed ? "used" : isExpired ? "expired" : "active";

    const mapped: RewardCoupon = {
      id: c.id,
      code: c.code,
      kind: c.kind,
      description: c.description,
      percentOff: c.percent_off,
      amountOffKobo: c.amount_off_kobo,
      maxDiscountKobo: c.max_discount_kobo,
      minSubtotalKobo: c.min_subtotal_kobo,
      expiresAt: c.expires_at,
      createdAt: c.created_at,
      status,
    };

    if (status === "active") activeCoupons.push(mapped);
    else pastCoupons.push(mapped);
  }

  return {
    balance: accountRes.data?.points_balance ?? 0,
    lifetimePoints: accountRes.data?.lifetime_points ?? 0,
    weeklyOrders: weeklyRes.count ?? 0,
    currentStreakWeeks: accountRes.data?.current_streak_weeks ?? 0,
    longestStreakWeeks: accountRes.data?.longest_streak_weeks ?? 0,
    luckyDayOfWeek: accountRes.data?.lucky_day_of_week ?? null,
    luckyDayUpdatedAt: accountRes.data?.lucky_day_updated_at ?? null,
    serverNowMs,
    tiers: tiersRes.data.map((t) => ({
      id: t.id,
      name: t.name,
      description: t.description,
      pointsCost: t.points_cost,
      amountOffKobo: t.amount_off_kobo,
      minSubtotalKobo: t.min_subtotal_kobo,
      validDays: t.valid_days,
    })),
    activeCoupons,
    pastCoupons,
    transactions: txRows.map((tx) => ({
      id: tx.id,
      kind: tx.kind as RewardTransaction["kind"],
      points: tx.points,
      description: tx.description,
      orderId: tx.order_id,
      createdAt: tx.created_at,
    })),
    txTotal: txMeta.total,
    txPage: txMeta.page,
    txTotalPages: txMeta.totalPages,
    txPageSize: txMeta.pageSize,
  };
}

