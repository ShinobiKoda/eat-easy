import type { Metadata } from "next";
import { JsonLd } from "@/components/seo/json-ld";
import { StaggerGrid, StaggerItem } from "@/components/ui/stagger";
import { RestaurantCard } from "@/features/catalog/components/restaurant-card";
import { getRestaurants } from "@/features/catalog/data";
import { breadcrumbJsonLd, DEFAULT_OG_IMAGE } from "@/lib/seo";

export const metadata: Metadata = {
  title: "Restaurants",
  description: "Browse local Lagos restaurants on Eat Easy, compare delivery ETAs, and order in a few taps.",
  alternates: { canonical: "/restaurants" },
  openGraph: {
    type: "website",
    url: "/restaurants",
    title: "Restaurants · Eat Easy",
    description: "Browse local Lagos restaurants on Eat Easy, compare delivery ETAs, and order in a few taps.",
    images: [{ url: DEFAULT_OG_IMAGE, width: 1200, height: 630, alt: "Eat Easy Restaurants" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Restaurants · Eat Easy",
    description: "Browse local Lagos restaurants on Eat Easy, compare delivery ETAs, and order in a few taps.",
    images: [DEFAULT_OG_IMAGE],
  },
};

export default async function RestaurantsPage() {
  const restaurants = await getRestaurants();
  return (
    <main className="mx-auto w-full max-w-6xl px-5 py-10">
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Restaurants", path: "/restaurants" },
        ])}
      />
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
