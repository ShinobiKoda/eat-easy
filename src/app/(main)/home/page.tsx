import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeletons";
import { StaggerGrid, StaggerItem } from "@/components/ui/stagger";
import { RestaurantCard } from "@/features/catalog/components/restaurant-card";
import { getRestaurants } from "@/features/catalog/data";
import { StatusBadge } from "@/features/orders/components/status-badge";
import { getMyOrders } from "@/features/orders/data";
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
  const [orders, welcomeOffer] = await Promise.all([getMyOrders(), getWelcomeOffer()]);
  const active = orders.filter((o) => ["paid", "preparing", "ready"].includes(o.status));
  const name = user.fullName?.split(" ")[0] ?? "there";

  return (
    <section className="flex flex-col gap-4">
      <WelcomeDiscountModal offer={welcomeOffer} />
      <h1 className="font-display text-3xl font-bold tracking-tight text-fg">Hi {name} 👋</h1>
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
