import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeletons";
import { StaggerGrid, StaggerItem } from "@/components/ui/stagger";
import { RestaurantCard } from "@/features/catalog/components/restaurant-card";
import { getRestaurants } from "@/features/catalog/data";
import { StatusBadge } from "@/features/orders/components/status-badge";
import { getMyOrders } from "@/features/orders/data";
import { getMyAddresses } from "@/features/profile/data";
import { WelcomeDiscountModal } from "@/features/rewards/components/welcome-discount-modal";
import { getWelcomeOffer } from "@/features/rewards/data";
import { requireUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Home" };

export default async function HomePage() {
  const restaurants = await getRestaurants();
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-10 px-5 py-10">
      <Suspense fallback={<Skeleton className="h-10 w-56 rounded-xl" />}>
        <Welcome />
      </Suspense>
      <section>
        <h2 className="mb-5 font-display text-2xl font-bold text-fg">Where are we eating?</h2>
        <StaggerGrid className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {restaurants.map((r) => (
            <StaggerItem key={r.id}>
              <RestaurantCard restaurant={r} />
            </StaggerItem>
          ))}
        </StaggerGrid>
      </section>
    </main>
  );
}

async function Welcome() {
  const user = await requireUser();
  const [orders, welcomeOffer, addresses] = await Promise.all([
    getMyOrders(),
    getWelcomeOffer(),
    getMyAddresses(),
  ]);
  const active = orders.filter((o) => ["paid", "preparing", "ready"].includes(o.status));
  const defaultAddress = addresses.find((a) => a.isDefault) ?? addresses[0] ?? null;
  const name = user.fullName?.split(" ")[0] ?? "there";

  return (
    <section className="flex flex-col gap-4">
      <WelcomeDiscountModal offer={welcomeOffer} />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-3xl font-bold tracking-tight text-fg">Hi {name} 👋</h1>
        <Link
          href="/profile#addresses"
          className="inline-flex max-w-full items-center gap-2 rounded-full bg-surface px-4 py-2 text-sm shadow-sm ring-1 ring-line transition hover:bg-hover"
        >
          <span className="size-2 shrink-0 rounded-full bg-brand-500" aria-hidden />
          {defaultAddress ? (
            <span className="truncate text-fg-muted">
              Delivering to <span className="font-semibold text-fg">{defaultAddress.label}</span> · {defaultAddress.line}
            </span>
          ) : (
            <span className="font-semibold text-accent">Set your delivery address →</span>
          )}
        </Link>
      </div>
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
