import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { JsonLd } from "@/components/seo/json-ld";
import { PageTitle } from "@/components/shell/shell-state";
import { MenuSkeleton } from "@/components/ui/skeletons";
import { FeaturedDishesCarousel } from "@/features/catalog/components/featured-dishes-carousel";
import { MenuBrowser } from "@/features/catalog/components/menu-browser";
import { getMenu, getRestaurants } from "@/features/catalog/data";
import { StartGroupButton } from "@/features/group/components/start-group-button";
import { EtaBadge } from "@/features/location/components/eta-badge";
import { breadcrumbJsonLd, DEFAULT_OG_IMAGE, restaurantJsonLd } from "@/lib/seo";

export async function generateStaticParams() {
  const restaurants = await getRestaurants();
  return restaurants.map((r) => ({ slug: r.slug }));
}

export async function generateMetadata({ params }: PageProps<"/restaurants/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const menu = await getMenu(slug);
  if (!menu) return {};

  const { restaurant } = menu;
  const title = restaurant.name;
  const description =
    restaurant.description ??
    `Order fresh dishes from ${restaurant.name} in ${restaurant.address} on Eat Easy.`;
  const canonical = `/restaurants/${restaurant.slug}`;
  const ogImage = restaurant.imageUrl ?? DEFAULT_OG_IMAGE;

  return {
    title,
    description,
    alternates: { canonical },
    openGraph: {
      type: "website",
      url: canonical,
      title: `${restaurant.name} Menu · Eat Easy`,
      description,
      images: [{ url: ogImage, alt: restaurant.name }],
    },
    twitter: {
      card: "summary_large_image",
      title: `${restaurant.name} Menu · Eat Easy`,
      description,
      images: [ogImage],
    },
  };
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
      <JsonLd
        data={[
          restaurantJsonLd(restaurant, items),
          breadcrumbJsonLd([
            { name: "Home", path: "/" },
            { name: "Restaurants", path: "/restaurants" },
            { name: restaurant.name, path: `/restaurants/${restaurant.slug}` },
          ]),
        ]}
      />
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
