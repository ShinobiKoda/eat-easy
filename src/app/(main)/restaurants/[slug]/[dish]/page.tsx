import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { JsonLd } from "@/components/seo/json-ld";
import { PageTitle } from "@/components/shell/shell-state";
import { DishImage } from "@/components/ui/dish-image";
import { Skeleton } from "@/components/ui/skeletons";
import { DishDetailView } from "@/features/catalog/components/dish-detail-view";
import { getDish } from "@/features/catalog/data";
import { DishReviewsSection } from "@/features/reviews/components/dish-reviews-section";
import { formatMoney } from "@/lib/money";
import { DEFAULT_OG_IMAGE, dishJsonLd } from "@/lib/seo";

export async function generateMetadata({
  params,
}: PageProps<"/restaurants/[slug]/[dish]">): Promise<Metadata> {
  const { slug, dish } = await params;
  const detail = await getDish(slug, dish);
  if (!detail) return {};

  const { item, restaurant } = detail;
  const price = formatMoney(item.priceKobo, restaurant.currency);
  const title = `${item.name} · ${restaurant.name}`;
  const description =
    item.description ??
    `Order ${item.name} (${price}) from ${restaurant.name}${item.cuisine ? ` · ${item.cuisine}` : ""} on Eat Easy.`;
  const canonical = `/restaurants/${restaurant.slug}/${item.slug}`;
  const ogImage = item.imageUrl ?? restaurant.imageUrl ?? DEFAULT_OG_IMAGE;

  return {
    title,
    description,
    alternates: { canonical },
    openGraph: {
      type: "website",
      url: canonical,
      title,
      description,
      images: [{ url: ogImage, alt: item.name }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [ogImage],
    },
  };
}

export default function DishDetailPage({ params, searchParams }: PageProps<"/restaurants/[slug]/[dish]">) {
  return (
    <main className="mx-auto w-full max-w-6xl px-5 py-8 pb-24">
      <Suspense fallback={<DishPageSkeleton />}>
        <DishPageContent params={params} searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function DishPageContent({
  params,
  searchParams,
}: {
  params: PageProps<"/restaurants/[slug]/[dish]">["params"];
  searchParams: PageProps<"/restaurants/[slug]/[dish]">["searchParams"];
}) {
  const { slug, dish } = await params;
  const detail = await getDish(slug, dish);
  if (!detail) notFound();

  const { restaurant, item, categoryName, related } = detail;

  return (
    <div className="flex flex-col gap-10">
      <JsonLd data={dishJsonLd(restaurant, item, categoryName)} />
      <PageTitle title={restaurant.name} description={item.name} back={`/restaurants/${restaurant.slug}`} />

      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-sm text-fg-subtle">
        <Link href="/restaurants" className="hover:text-fg">
          Restaurants
        </Link>
        <span aria-hidden>/</span>
        <Link href={`/restaurants/${restaurant.slug}`} className="hover:text-fg">
          {restaurant.name}
        </Link>
        <span aria-hidden>/</span>
        <span className="font-semibold text-fg">{item.name}</span>
      </nav>

      <DishDetailView item={item} restaurant={restaurant} categoryName={categoryName} />

      <Suspense fallback={<Skeleton className="h-56 rounded-3xl" />}>
        <DishReviewsSection
          menuItemId={item.id}
          dishName={item.name}
          restaurantSlug={restaurant.slug}
          dishSlug={item.slug}
          searchParams={searchParams}
        />
      </Suspense>

      {related.length > 0 && (
        <section className="flex flex-col gap-5 border-t border-line pt-10">
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="font-display text-2xl font-bold text-fg">More from {restaurant.name}</h2>
            <Link
              href={`/restaurants/${restaurant.slug}`}
              className="text-sm font-semibold text-accent hover:underline"
            >
              Full menu →
            </Link>
          </div>
          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {related.map((other) => (
              <li key={other.id}>
                <Link
                  href={`/restaurants/${restaurant.slug}/${other.slug}`}
                  className="group flex h-full flex-col overflow-hidden rounded-3xl bg-surface shadow-sm ring-1 ring-line transition hover:-translate-y-0.5 hover:shadow-lg"
                >
                  <div className="skeleton relative aspect-[4/3] w-full overflow-hidden">
                    {other.imageUrl && (
                      <DishImage
                        src={other.imageUrl}
                        alt={other.name}
                        fill
                        sizes="(min-width:1024px) 24vw, (min-width:640px) 48vw, 100vw"
                        className="object-cover transition duration-500 group-hover:scale-105"
                      />
                    )}
                  </div>
                  <div className="flex flex-1 flex-col gap-1.5 p-4">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-semibold text-fg transition group-hover:text-accent">
                        {other.name}
                      </h3>
                      <span className="shrink-0 text-sm font-bold text-accent tabular-nums">
                        {formatMoney(other.priceKobo, restaurant.currency)}
                      </span>
                    </div>
                    <p className="mt-auto flex items-center gap-1 text-xs text-fg-subtle">
                      <span className="text-brand-400" aria-hidden>★</span>
                      <span className="font-semibold text-fg-muted">{other.rating.toFixed(1)}</span>
                      <span>({other.reviewCount})</span>
                    </p>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function DishPageSkeleton() {
  return (
    <div className="flex flex-col gap-8" role="status" aria-label="Loading dish">
      <Skeleton className="h-4 w-56" />
      <div className="grid gap-8 lg:grid-cols-[1.15fr_0.85fr]">
        <Skeleton className="aspect-[4/3] rounded-[32px]" />
        <div className="rounded-[32px] bg-surface p-7 ring-1 ring-line">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="mt-3 h-8 w-56" />
          <Skeleton className="mt-3 h-7 w-28" />
          <Skeleton className="mt-4 h-16 w-full" />
          <Skeleton className="mt-6 h-12 w-full rounded-xl" />
        </div>
      </div>
    </div>
  );
}

