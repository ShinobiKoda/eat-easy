import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { RestaurantCard } from "@/features/catalog/components/restaurant-card";
import { getRestaurants } from "@/features/catalog/data";
import { StatusBadge } from "@/features/orders/components/status-badge";
import { getMyOrders } from "@/features/orders/data";
import { requireUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Home" };

export default async function HomePage() {
  const restaurants = await getRestaurants();
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-10 px-5 py-10">
      <Suspense fallback={<div className="h-24 animate-pulse rounded-3xl bg-ink-100 dark:bg-ink-800" />}>
        <Welcome />
      </Suspense>
      <section>
        <h2 className="mb-5 font-display text-2xl font-bold text-ink-900 dark:text-white">Where are we eating?</h2>
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {restaurants.map((r) => <RestaurantCard key={r.id} restaurant={r} />)}
        </div>
      </section>
    </main>
  );
}

async function Welcome() {
  const user = await requireUser();
  const active = (await getMyOrders()).filter((o) => ["paid", "preparing", "ready"].includes(o.status));
  const name = user.fullName?.split(" ")[0] ?? "there";

  return (
    <section className="flex flex-col gap-4">
      <h1 className="font-display text-3xl font-bold tracking-tight text-ink-900 dark:text-white">Hi {name} 👋</h1>
      {active.map((o) => (
        <Link key={o.id} href={`/orders/${o.id}`} className="flex items-center justify-between gap-4 rounded-3xl bg-gradient-to-r from-plum-500 to-plum-700 p-5 text-white shadow-lg">
          <div>
            <p className="text-sm text-plum-100">Your order from {o.restaurants?.name}</p>
            <p className="font-semibold">Track it live →</p>
          </div>
          <StatusBadge status={o.status} />
        </Link>
      ))}
    </section>
  );
}
