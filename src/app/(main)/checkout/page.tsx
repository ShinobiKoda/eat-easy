import type { Metadata } from "next";
import { Suspense } from "react";
import { CheckoutView } from "@/features/checkout/components/checkout-view";
import { getCheckoutPageData } from "@/features/checkout/data";

export const metadata: Metadata = {
  title: "Checkout",
  robots: { index: false, follow: false },
};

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
  const [sp, data] = await Promise.all([searchParams, getCheckoutPageData()]);

  const rawCoupon = typeof sp.coupon === "string" ? sp.coupon.trim().toUpperCase() : "";
  const initialCoupon = /^[A-Z0-9-]{4,32}$/.test(rawCoupon) ? rawCoupon : undefined;

  return (
    <CheckoutView
      isGuest={data.isGuest}
      isPaystackTestMode={data.isPaystackTestMode}
      coupons={data.coupons}
      addresses={data.addresses}
      restaurantAddresses={data.restaurantAddresses}
      restaurantCoords={data.restaurantCoords}
      serverNowMs={data.serverNowMs}
      initialCoupon={initialCoupon}
    />
  );
}
