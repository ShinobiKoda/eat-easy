import "server-only";

import {
  sanitizeAllergens,
  sanitizeDietaryTags,
  type AllergenId,
  type DietaryId,
} from "@/features/dietary/constants";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export type SavedAddress = {
  id: string;
  label: string;
  line: string;
  isDefault: boolean;
  latitude: number | null;
  longitude: number | null;
};

export type ProfilePageData = {
  profile: {
    id: string;
    email: string;
    fullName: string | null;
    phone: string | null;
    avatarUrl: string | null;
    role: "customer" | "staff" | "admin";
    createdAt: string;
    allergens: AllergenId[];
    dietaryTags: DietaryId[];
  };
  hasPassword: boolean;
  providers: string[];
  addresses: SavedAddress[];
  stats: {
    orderCount: number;
    totalSpentKobo: number;
    currency: string;
    activeCoupons: number;
  };
};

export async function getMyAddresses(): Promise<SavedAddress[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("addresses")
    .select("id, label, line, is_default, latitude, longitude")
    .order("is_default", { ascending: false })
    .order("updated_at", { ascending: false })
    .order("created_at", { ascending: false });

  if (error) throw error;
  return data.map((a) => ({
    id: a.id,
    label: a.label,
    line: a.line,
    isDefault: a.is_default,
    latitude: a.latitude,
    longitude: a.longitude,
  }));
}

export async function getProfilePageData(): Promise<ProfilePageData> {
  const user = await requireUser();
  const supabase = await createClient();
  const nowIso = new Date().toISOString();

  const [profileRes, authRes, addresses, ordersRes, couponsRes, redemptionsRes] = await Promise.all([
    supabase
      .from("profiles")
      .select("id, email, full_name, phone, avatar_url, role, created_at, allergens, dietary_tags")
      .eq("id", user.id)
      .single(),
    supabase.auth.getUser(),
    getMyAddresses(),
    supabase
      .from("orders")
      .select("total_kobo, currency")
      .eq("user_id", user.id)
      .in("status", ["paid", "preparing", "ready", "completed"]),
    supabase
      .from("coupons")
      .select("id, usage_limit, used_count")
      .eq("user_id", user.id)
      .gt("expires_at", nowIso),
    supabase.from("coupon_redemptions").select("coupon_id").eq("user_id", user.id),
  ]);

  if (profileRes.error) throw profileRes.error;
  if (ordersRes.error) throw ordersRes.error;
  if (couponsRes.error) throw couponsRes.error;
  if (redemptionsRes.error) throw redemptionsRes.error;

  const p = profileRes.data;
  const identities = authRes.data.user?.identities ?? [];
  const providers = [...new Set(identities.map((i) => i.provider).filter(Boolean))];
  const hasPassword = providers.includes("email");

  const redeemedIds = new Set(redemptionsRes.data.map((r) => r.coupon_id));
  const activeCoupons = couponsRes.data.filter(
    (c) => !redeemedIds.has(c.id) && (c.usage_limit === null || c.used_count < c.usage_limit),
  ).length;

  const paidOrders = ordersRes.data;
  const totalSpentKobo = paidOrders.reduce((sum, o) => sum + o.total_kobo, 0);
  const currency = paidOrders[0]?.currency ?? "NGN";

  return {
    profile: {
      id: p.id,
      email: p.email,
      fullName: p.full_name,
      phone: p.phone,
      avatarUrl: p.avatar_url,
      role: p.role,
      createdAt: p.created_at,
      allergens: sanitizeAllergens(p.allergens),
      dietaryTags: sanitizeDietaryTags(p.dietary_tags),
    },
    hasPassword,
    providers,
    addresses,
    stats: {
      orderCount: paidOrders.length,
      totalSpentKobo,
      currency,
      activeCoupons,
    },
  };
}

