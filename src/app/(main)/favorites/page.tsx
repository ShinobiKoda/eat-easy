import { clsx } from "clsx";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { DishImage } from "@/components/ui/dish-image";
import { Pagination } from "@/components/ui/pagination";
import { Skeleton } from "@/components/ui/skeletons";
import { RestaurantCard } from "@/features/catalog/components/restaurant-card";
import { FavoriteButton } from "@/features/favorites/components/favorite-button";
import { FAVORITES_PAGE_SIZE, getMyFavoritesPage, type FavoriteFilter } from "@/features/favorites/data";
import { formatMoney } from "@/lib/money";
import { buildPageHref, parsePage } from "@/lib/pagination";

export const metadata: Metadata = {
  title: "Favorites",
  robots: { index: false, follow: false },
};

export default function FavoritesPage({ searchParams }: PageProps<"/favorites">) {
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-5 py-10">
      <div>
        <h1 className="font-display text-3xl font-bold tracking-tight text-fg">Your favorites</h1>
        <p className="mt-1 text-fg-muted">Saved dishes and kitchens ready whenever cravings hit.</p>
      </div>
      <Suspense fallback={<FavoritesSkeleton />}>
        <FavoritesContent searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

const FILTERS: { id: FavoriteFilter; label: string }[] = [
  { id: "all", label: "All saved" },
  { id: "dish", label: "Dishes" },
  { id: "restaurant", label: "Kitchens" },
];

async function FavoritesContent({ searchParams }: { searchParams: PageProps<"/favorites">["searchParams"] }) {
  const sp = await searchParams;
  const rawTab = Array.isArray(sp.tab) ? sp.tab[0] : sp.tab;
  const filter: FavoriteFilter = rawTab === "dish" || rawTab === "restaurant" ? rawTab : "all";
  const page = parsePage(sp.page);

  const data = await getMyFavoritesPage({ filter, page, pageSize: FAVORITES_PAGE_SIZE });

  const hrefFor = (next: { tab?: FavoriteFilter; page?: number }) =>
    buildPageHref("/favorites", {
      tab: (next.tab ?? filter) === "all" ? undefined : (next.tab ?? filter),
      page: next.page ?? data.page,
    });

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Filter favorites">
        {FILTERS.map((f) => {
          const active = filter === f.id;
          return (
            <Link
              key={f.id}
              href={hrefFor({ tab: f.id, page: 1 })}
              aria-current={active ? "page" : undefined}
              className={clsx(
                "rounded-full px-4 py-2 text-sm font-semibold transition",
                active
                  ? "bg-plum-500 text-white shadow-sm"
                  : "bg-surface text-fg-muted ring-1 ring-line hover:ring-plum-300",
              )}
            >
              {f.label}
            </Link>
          );
        })}
      </div>

      {data.items.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-line-strong bg-surface p-12 text-center">
          <p className="font-display text-lg font-bold text-fg">
            {filter === "all" ? "No favorites saved yet" : `No saved ${filter === "dish" ? "dishes" : "kitchens"} yet`}
          </p>
          <p className="mt-1 text-sm text-fg-subtle">
            Tap the heart on any kitchen or dish to bookmark it here.
          </p>
          <Link
            href="/restaurants"
            className="mt-5 inline-flex h-11 items-center rounded-2xl bg-gradient-to-r from-brand-400 to-brand-500 px-5 text-sm font-semibold text-white shadow-sm transition hover:brightness-105"
          >
            Browse restaurants →
          </Link>
        </div>
      ) : (
        <>
          <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {data.items.map((entry) =>
              entry.kind === "restaurant" ? (
                <li key={entry.id}>
                  <RestaurantCard restaurant={entry.restaurant} />
                </li>
              ) : (
                <li key={entry.id} className="relative h-full">
                  <Link
                    href={`/restaurants/${entry.dish.restaurant.slug}/${entry.dish.slug}`}
                    className={clsx(
                      "group flex h-full flex-col overflow-hidden rounded-3xl bg-surface shadow-sm ring-1 ring-line transition hover:-translate-y-0.5 hover:shadow-lg",
                      !entry.dish.isAvailable && "opacity-70",
                    )}
                  >
                    <div className="skeleton relative aspect-[16/10] w-full overflow-hidden">
                      {entry.dish.imageUrl && (
                        <DishImage
                          src={entry.dish.imageUrl}
                          alt={entry.dish.name}
                          fill
                          sizes="(min-width:1024px) 33vw, (min-width:640px) 50vw, 100vw"
                          className="object-cover transition duration-500 group-hover:scale-105"
                        />
                      )}
                      {!entry.dish.isAvailable && (
                        <span className="absolute top-3 left-3 rounded-full bg-ink-900/80 px-3 py-1 text-xs font-semibold text-white">
                          Sold out
                        </span>
                      )}
                      <span className="absolute right-3 bottom-3 inline-flex items-center gap-1 rounded-full bg-ink-900/75 px-2.5 py-1 text-xs font-semibold text-white backdrop-blur-md">
                        <span className="text-brand-400" aria-hidden>★</span>
                        {entry.dish.rating.toFixed(1)}
                      </span>
                    </div>
                    <div className="flex flex-1 flex-col gap-1.5 p-5">
                      <p className="text-xs font-bold tracking-wide text-accent uppercase">{entry.dish.restaurant.name}</p>
                      <div className="flex items-start justify-between gap-3">
                        <h2 className="font-display font-bold text-fg transition group-hover:text-accent">
                          {entry.dish.name}
                        </h2>
                        <span className="shrink-0 font-bold text-accent tabular-nums">
                          {formatMoney(entry.dish.priceKobo, entry.dish.restaurant.currency)}
                        </span>
                      </div>
                      {entry.dish.description && (
                        <p className="line-clamp-2 text-sm text-fg-muted">{entry.dish.description}</p>
                      )}
                    </div>
                  </Link>
                  <div className="absolute top-3 right-3 z-10">
                    <FavoriteButton
                      kind="dish"
                      targetId={entry.dish.id}
                      label={entry.dish.name}
                      variant="overlay"
                      initialFavorited
                    />
                  </div>
                </li>
              ),
            )}
          </ul>

          <Pagination
            page={data.page}
            totalPages={data.totalPages}
            totalItems={data.total}
            pageSize={data.pageSize}
            itemLabel="favorite"
            hrefForPage={(nextPage) => hrefFor({ page: nextPage })}
          />
        </>
      )}
    </div>
  );
}

function FavoritesSkeleton() {
  return (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <Skeleton key={i} className="h-64 rounded-3xl" />
      ))}
    </div>
  );
}

