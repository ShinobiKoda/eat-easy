import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PageTitle } from "@/components/shell/shell-state";
import { MenuSkeleton } from "@/components/ui/skeletons";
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
      <PageTitle title="Food menu" description={restaurant.name} back="/restaurants" />
      <section className="flex flex-col gap-2 py-10">
        <p className="text-sm font-semibold tracking-wide text-brand-600 uppercase">{restaurant.address}</p>
        <h1 className="font-display text-4xl font-bold tracking-tight text-fg">{restaurant.name}</h1>
        {restaurant.description && <p className="max-w-2xl text-fg-muted">{restaurant.description}</p>}
      </section>
      <MenuBrowser menu={menu} />
    </>
  );
}
