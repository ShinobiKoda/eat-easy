import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PageTitle } from "@/components/shell/shell-state";
import { MenuSkeleton } from "@/components/ui/skeletons";
import { FeaturedDishesCarousel } from "@/features/catalog/components/featured-dishes-carousel";
import { MenuBrowser } from "@/features/catalog/components/menu-browser";
import { getMenu, getRestaurants } from "@/features/catalog/data";
import { StartGroupButton } from "@/features/group/components/start-group-button";
import { EtaBadge } from "@/features/location/components/eta-badge";

export async function generateStaticParams() {
  const restaurants = await getRestaurants();
  return restaurants.map((r) => ({ slug: r.slug }));
}

export async function generateMetadata({ params }: PageProps<"/restaurants/[slug]">): Promise<Metadata> {
  const menu = await getMenu((await params).slug);
  if (!menu) return {};
  return { title: menu.restaurant.name, description: menu.restaurant.description ?? undefined };
}

export default function RestaurantPage({ params }: PageProps<"/restaurants/[slug]">) {
  return (
    <main className="mx-auto w-full max-w-6xl px-5 pb-28">
      <Suspense fallback={<MenuSkeleton />}>
        <RestaurantMenu params={params} />
      </Suspense>
    </main>
  );
}

async function RestaurantMenu({ params }: { params: PageProps<"/restaurants/[slug]">["params"] }) {
  const menu = await getMenu((await params).slug);
  if (!menu) notFound();

  const { restaurant, items } = menu;
  const availableCount = items.filter((i) => i.isAvailable).length;
  const avgRating =
    items.length > 0 ? (items.reduce((sum, i) => sum + i.rating, 0) / items.length).toFixed(1) : "—";
  const cuisines = [...new Set(items.flatMap((i) => (i.cuisine ? [i.cuisine] : [])))].slice(0, 3);

  return (
    <div className="flex flex-col gap-8 pt-6">
      <PageTitle title="Food menu" description={restaurant.name} back="/restaurants" />

      <section className="flex flex-col justify-between gap-5 rounded-3xl bg-surface p-6 shadow-sm ring-1 ring-line sm:flex-row sm:items-end">
        <div className="flex flex-col gap-2">
          <p className="text-xs font-bold tracking-wide text-brand-600 uppercase dark:text-brand-400">
            {restaurant.address}
          </p>
          <h1 className="font-display text-3xl font-bold tracking-tight text-fg sm:text-4xl">
            {restaurant.name}
          </h1>
          {restaurant.description && <p className="max-w-2xl text-sm text-fg-muted sm:text-base">{restaurant.description}</p>}
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
          <StartGroupButton restaurantId={restaurant.id} restaurantName={restaurant.name} />
          <EtaBadge latitude={restaurant.latitude} longitude={restaurant.longitude} variant="pill" />
          <span className="rounded-full bg-fill px-3.5 py-1.5 text-xs font-semibold text-fg">
            ★ {avgRating} avg
          </span>
          <span className="rounded-full bg-fill px-3.5 py-1.5 text-xs font-semibold text-fg">
            {availableCount} dishes available
          </span>
          {cuisines.map((c) => (
            <span key={c} className="rounded-full bg-accent-soft px-3.5 py-1.5 text-xs font-semibold text-accent">
              {c}
            </span>
          ))}
        </div>
      </section>

      <FeaturedDishesCarousel restaurant={restaurant} items={items} />

      <MenuBrowser menu={menu} />
    </div>
  );
}
