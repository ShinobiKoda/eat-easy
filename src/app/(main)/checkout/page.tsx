import type { Metadata } from "next";
import { Suspense } from "react";
import { CheckoutView } from "@/features/checkout/components/checkout-view";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Checkout" };

export default function CheckoutPage() {
  return (
    <main className="mx-auto w-full max-w-6xl px-5 py-10">
      <h1 className="mb-8 font-display text-3xl font-bold tracking-tight text-ink-900 dark:text-white">Checkout</h1>
      <Suspense fallback={<div className="h-96 animate-pulse rounded-3xl bg-ink-100 dark:bg-ink-800" />}>
        <Checkout />
      </Suspense>
    </main>
  );
}

async function Checkout() {
  const user = await requireUser();
  const supabase = await createClient();
  const { data } = await supabase
    .from("coupons")
    .select("code, description, expires_at, usage_limit, used_count")
    .eq("user_id", user.id)
    .gt("expires_at", new Date().toISOString())
    .order("expires_at");

  const coupons = (data ?? [])
    .filter((c) => c.usage_limit === null || c.used_count < c.usage_limit)
    .map((c) => ({ code: c.code, description: c.description, expiresAt: c.expires_at }));

  return <CheckoutView coupons={coupons} />;
}
