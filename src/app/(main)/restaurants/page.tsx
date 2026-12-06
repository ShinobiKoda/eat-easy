import type { Metadata } from "next";
import { RestaurantCard } from "@/features/catalog/components/restaurant-card";
import { getRestaurants } from "@/features/catalog/data";

export const metadata: Metadata = {
  title: "Restaurants",
  description: "Browse restaurants on Eat Easy and order in a few taps.",
};

export default async function RestaurantsPage() {
  const restaurants = await getRestaurants();
  return (
    <main className="mx-auto w-full max-w-6xl px-5 py-10">
      <h1 className="font-display text-3xl font-bold tracking-tight text-ink-900 dark:text-white">Restaurants</h1>
      <p className="mt-2 text-ink-600 dark:text-ink-300">Pick a place to see its menu.</p>
      <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {restaurants.map((r) => (
          <RestaurantCard key={r.id} restaurant={r} />
        ))}
      </div>
    </main>
  );
}
