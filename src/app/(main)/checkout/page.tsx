import type { Metadata } from "next";
import { Suspense } from "react";
import { getRestaurants } from "@/features/catalog/data";
import { CheckoutView } from "@/features/checkout/components/checkout-view";
import { getMyAddresses } from "@/features/profile/data";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Checkout" };

export default function CheckoutPage({ searchParams }: PageProps<"/checkout">) {
  return (
    <main className="mx-auto w-full max-w-6xl px-5 py-10">
      <h1 className="mb-8 font-display text-3xl font-bold tracking-tight text-fg">Checkout</h1>
      <Suspense fallback={<div className="h-96 animate-pulse rounded-3xl bg-fill" />}>
        <Checkout searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function Checkout({ searchParams }: Pick<PageProps<"/checkout">, "searchParams">) {
  const user = await requireUser();
  const supabase = await createClient();
  const sp = await searchParams;

  const rawCoupon = typeof sp.coupon === "string" ? sp.coupon.trim().toUpperCase() : "";
  const initialCoupon = /^[A-Z0-9-]{4,32}$/.test(rawCoupon) ? rawCoupon : undefined;

  const [couponsRes, redemptionsRes, addresses, restaurants] = await Promise.all([
    supabase
      .from("coupons")
      .select("id, code, description, expires_at, usage_limit, used_count, min_subtotal_kobo")
      .eq("user_id", user.id)
      .gt("expires_at", new Date().toISOString())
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

  return (
    <CheckoutView
      coupons={coupons}
      addresses={addresses}
      restaurantAddresses={restaurantAddresses}
      initialCoupon={initialCoupon}
    />
  );
}
