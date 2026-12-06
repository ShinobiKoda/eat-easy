import type { Metadata } from "next";
import { StaggerGrid, StaggerItem } from "@/components/ui/stagger";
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
      <h1 className="font-display text-3xl font-bold tracking-tight text-fg">Restaurants</h1>
      <p className="mt-2 text-fg-muted">Pick a place to see its menu.</p>
      <StaggerGrid className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {restaurants.map((r) => (
          <StaggerItem key={r.id}>
            <RestaurantCard restaurant={r} />
          </StaggerItem>
        ))}
      </StaggerGrid>
    </main>
  );
}
