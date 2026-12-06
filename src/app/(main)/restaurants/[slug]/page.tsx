import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { MenuBrowser } from "@/features/catalog/components/menu-browser";
import { getMenu, getRestaurants } from "@/features/catalog/data";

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

  const { restaurant } = menu;
  return (
    <>
      <section className="flex flex-col gap-2 py-10">
        <p className="text-sm font-semibold tracking-wide text-brand-600 uppercase">{restaurant.address}</p>
        <h1 className="font-display text-4xl font-bold tracking-tight text-ink-900 dark:text-white">{restaurant.name}</h1>
        {restaurant.description && <p className="max-w-2xl text-ink-600 dark:text-ink-300">{restaurant.description}</p>}
      </section>
      <MenuBrowser menu={menu} />
    </>
  );
}

function MenuSkeleton() {
  return (
    <div className="animate-pulse">
      <div className="flex flex-col gap-3 py-10">
        <div className="h-4 w-48 rounded bg-ink-100 dark:bg-ink-800" />
        <div className="h-10 w-72 rounded-lg bg-ink-100 dark:bg-ink-800" />
      </div>
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="aspect-[4/5] rounded-3xl bg-ink-100 dark:bg-ink-800" />
        ))}
      </div>
    </div>
  );
}
