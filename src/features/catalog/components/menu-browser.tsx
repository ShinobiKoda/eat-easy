"use client";

import { clsx } from "clsx";
import Link from "next/link";
import { useDeferredValue, useMemo, useRef, useState } from "react";
import { DishImage } from "@/components/ui/dish-image";
import { Pagination } from "@/components/ui/pagination";
import { StaggerGrid, StaggerItem } from "@/components/ui/stagger";
import { CartDrawer } from "@/features/cart/components/cart-drawer";
import { cartTotals, useCart } from "@/features/cart/store";
import { analyzeDishSafety } from "@/features/dietary/matcher";
import { useDietaryPreferences } from "@/features/dietary/store";
import { FavoriteButton } from "@/features/favorites/components/favorite-button";
import { formatMoney } from "@/lib/money";
import type { Menu, MenuItem } from "../data";

type SortMode = "popular" | "rating" | "price_asc" | "price_desc";
const MENU_PAGE_SIZE = 12;

export function MenuBrowser({ menu }: { menu: Menu }) {
  const { restaurant, categories, items } = menu;
  const [category, setCategory] = useState<string>("all");
  const [query, setQuery] = useState("");
  const [tag, setTag] = useState<string | null>(null);
  const [sort, setSort] = useState<SortMode>("popular");
  const [hideAllergenConflicts, setHideAllergenConflicts] = useState(false);
  const [page, setPage] = useState(1);
  const [cartOpen, setCartOpen] = useState(false);
  const deferredQuery = useDeferredValue(query);
  const menuTopRef = useRef<HTMLDivElement>(null);
  const dietary = useDietaryPreferences();
  const hasAllergens = dietary.allergens.length > 0;

  const tags = useMemo(() => {
    const counts = new Map<string, number>();
    for (const i of items) for (const t of i.tags) counts.set(t, (counts.get(t) ?? 0) + 1);
    return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10).map(([t]) => t);
  }, [items]);

  const { visible, hiddenAllergenCount, allergenMap } = useMemo(() => {
    const safetyMap = new Map<string, ReturnType<typeof analyzeDishSafety>>();
    for (const item of items) {
      if (hasAllergens) safetyMap.set(item.id, analyzeDishSafety(item, dietary));
    }

    const q = deferredQuery.trim().toLowerCase();
    const baseFiltered = items.filter(
      (i) =>
        (category === "all" || i.categoryId === category) &&
        (!tag || i.tags.includes(tag)) &&
        (!q ||
          i.name.toLowerCase().includes(q) ||
          (i.description ?? "").toLowerCase().includes(q) ||
          i.tags.some((t) => t.toLowerCase().includes(q))),
    );

    let hidden = 0;
    const filtered = hideAllergenConflicts && hasAllergens
      ? baseFiltered.filter((i) => {
          const flagged = safetyMap.get(i.id)?.hasAllergenRisk ?? false;
          if (flagged) hidden++;
          return !flagged;
        })
      : baseFiltered;

    let sorted: MenuItem[];
    if (sort === "popular") {
      sorted = [...filtered].sort((a, b) => b.reviewCount - a.reviewCount || b.rating - a.rating);
    } else if (sort === "rating") {
      sorted = [...filtered].sort((a, b) => b.rating - a.rating || b.reviewCount - a.reviewCount);
    } else if (sort === "price_asc") {
      sorted = [...filtered].sort((a, b) => a.priceKobo - b.priceKobo);
    } else {
      sorted = [...filtered].sort((a, b) => b.priceKobo - a.priceKobo);
    }

    return { visible: sorted, hiddenAllergenCount: hidden, allergenMap: safetyMap };
  }, [items, category, tag, deferredQuery, sort, hideAllergenConflicts, hasAllergens, dietary]);

  const totalPages = Math.max(1, Math.ceil(visible.length / MENU_PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedVisible = useMemo(
    () => visible.slice((safePage - 1) * MENU_PAGE_SIZE, safePage * MENU_PAGE_SIZE),
    [visible, safePage],
  );

  function changePage(nextPage: number) {
    setPage(nextPage);
    menuTopRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  const c = useCart();
  const totals = cartTotals(c);
  const cartIsHere = c.restaurant?.id === restaurant.id && totals.count > 0;

  const chip = (active: boolean) =>
    clsx(
      "shrink-0 rounded-full px-4 py-2 text-sm font-semibold transition",
      active
        ? "bg-plum-500 text-white shadow-sm"
        : "bg-surface text-fg-muted ring-1 ring-line hover:ring-plum-300",
    );

  return (
    <>
      <div ref={menuTopRef} className="scroll-mt-[84px]" />
      <div className="sticky top-[76px] z-20 -mx-5 flex flex-col gap-3 bg-canvas/90 px-5 py-3 backdrop-blur-lg">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div role="tablist" aria-label="Categories" className="flex gap-2 overflow-x-auto pb-0.5">
            {[{ id: "all", name: "All" }, ...categories].map((cat) => (
              <button
                key={cat.id}
                role="tab"
                aria-selected={category === cat.id}
                className={chip(category === cat.id)}
                onClick={() => {
                  setCategory(cat.id);
                  setPage(1);
                }}
              >
                {cat.name}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 sm:ml-auto">
            <label className="relative flex-1 sm:w-60">
              <span className="sr-only">Search the menu</span>
              <input
                type="search"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setPage(1);
                }}
                placeholder="Search dishes…"
                className="h-11 w-full rounded-full bg-surface px-4 text-sm ring-1 ring-line outline-none placeholder:text-fg-subtle focus:ring-2 focus:ring-plum-300"
              />
            </label>

            <label className="shrink-0">
              <span className="sr-only">Sort dishes</span>
              <select
                value={sort}
                onChange={(e) => {
                  setSort(e.target.value as SortMode);
                  setPage(1);
                }}
                className="h-11 rounded-full bg-surface px-4 text-sm font-semibold text-fg ring-1 ring-line outline-none focus:ring-2 focus:ring-plum-300"
              >
                <option value="popular">Popular</option>
                <option value="rating">Top rated</option>
                <option value="price_asc">Price: low → high</option>
                <option value="price_desc">Price: high → low</option>
              </select>
            </label>
          </div>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-1" aria-label="Filter by tag">
          {hasAllergens && (
            <button
              type="button"
              aria-pressed={hideAllergenConflicts}
              onClick={() => {
                setHideAllergenConflicts((v) => !v);
                setPage(1);
              }}
              className={clsx(
                "shrink-0 rounded-full px-3 py-1 text-xs font-semibold transition",
                hideAllergenConflicts
                  ? "bg-red-600 text-white"
                  : "bg-red-50 text-red-700 ring-1 ring-red-200 hover:bg-red-100 dark:bg-red-950/40 dark:text-red-300 dark:ring-red-800",
              )}
            >
              {hideAllergenConflicts
                ? `Allergen-safe only (${hiddenAllergenCount} hidden)`
                : "Hide allergen conflicts"}
            </button>
          )}
          {tags.map((t) => (
            <button
              key={t}
              aria-pressed={tag === t}
              onClick={() => {
                setTag(tag === t ? null : t);
                setPage(1);
              }}
              className={clsx(
                "shrink-0 rounded-full px-3 py-1 text-xs font-semibold transition",
                tag === t
                  ? "bg-brand-500 text-white"
                  : "bg-brand-50 text-brand-600 hover:bg-brand-400/20 dark:bg-ink-800 dark:text-brand-400",
              )}
            >
              {t}
            </button>
          ))}
          <span className="ml-auto shrink-0 text-xs font-medium text-fg-subtle tabular-nums">
            {visible.length} {visible.length === 1 ? "dish" : "dishes"}
          </span>
        </div>
      </div>

      {visible.length === 0 ? (
        <p className="py-20 text-center text-fg-subtle">No dishes match. Try a different search or filter.</p>
      ) : (
        <>
          <StaggerGrid
            as="ul"
            replayKey={`${category}|${tag}|${deferredQuery}|${sort}|${safePage}`}
            className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3"
          >
            {pagedVisible.map((item) => {
              const safety = allergenMap.get(item.id);
              const allergenLabel = safety?.hasAllergenRisk
                ? safety.matchedAllergens.map((a) => a.label).join(", ")
                : null;
              return (
                <StaggerItem as="li" key={item.id}>
                  <DishCard
                    item={item}
                    restaurantSlug={restaurant.slug}
                    currency={restaurant.currency}
                    allergenLabel={allergenLabel}
                  />
                </StaggerItem>
              );
            })}
          </StaggerGrid>
          <Pagination
            page={safePage}
            totalPages={totalPages}
            totalItems={visible.length}
            pageSize={MENU_PAGE_SIZE}
            itemLabel="dish"
            onPageChange={changePage}
            className="mt-6"
          />
        </>
      )}

      {cartIsHere && (
        <div className="fixed inset-x-0 bottom-0 z-30 p-4 sm:bottom-6 sm:left-auto sm:right-6 sm:p-0">
          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className="flex h-14 w-full items-center justify-between gap-6 rounded-2xl bg-fg px-5 font-semibold text-surface shadow-2xl transition hover:opacity-90 sm:w-96"
          >
            <span className="grid size-8 place-items-center rounded-full bg-brand-500 text-sm text-white">
              {totals.count}
            </span>
            <span>View cart</span>
            <span className="tabular-nums">{formatMoney(totals.subtotalKobo, restaurant.currency)}</span>
          </button>
        </div>
      )}
      <CartDrawer open={cartOpen} onClose={() => setCartOpen(false)} />
    </>
  );
}

function DishCard({
  item,
  restaurantSlug,
  currency,
  allergenLabel,
}: {
  item: MenuItem;
  restaurantSlug: string;
  currency: string;
  allergenLabel?: string | null;
}) {
  const firstTag = item.tags.find((t) => t !== item.cuisine) ?? item.cuisine;

  return (
    <div className="relative h-full">
      <Link
        href={`/restaurants/${restaurantSlug}/${item.slug}`}
        className={clsx(
          "group flex h-full w-full flex-col overflow-hidden rounded-3xl bg-surface text-left shadow-sm ring-1 ring-line transition hover:-translate-y-0.5 hover:shadow-lg",
          !item.isAvailable && "opacity-70",
        )}
      >
        <div className="skeleton relative aspect-[4/3] w-full overflow-hidden">
          {item.imageUrl && (
            <DishImage
              src={item.imageUrl}
              alt={item.name}
              fill
              sizes="(min-width:1024px) 33vw, (min-width:640px) 50vw, 100vw"
              className="object-cover transition duration-500 group-hover:scale-105"
            />
          )}
          <span className="absolute right-3 bottom-3 inline-flex items-center gap-1 rounded-full bg-ink-900/75 px-2.5 py-1 text-xs font-semibold text-white backdrop-blur-md">
            <span className="text-brand-400" aria-hidden>★</span>
            {item.rating.toFixed(1)}
          </span>
          {!item.isAvailable ? (
            <span className="absolute top-3 left-3 rounded-full bg-ink-900/80 px-3 py-1 text-xs font-semibold text-white">
              Sold out
            </span>
          ) : allergenLabel ? (
            <span
              title={`May contain: ${allergenLabel}`}
              className="absolute top-3 left-3 rounded-full bg-red-600/90 px-3 py-1 text-xs font-semibold text-white backdrop-blur-md"
            >
              ⚠ Contains {allergenLabel}
            </span>
          ) : (
            firstTag && (
              <span className="absolute top-3 left-3 rounded-full bg-ink-900/70 px-3 py-1 text-xs font-semibold text-white backdrop-blur-md">
                {firstTag}
              </span>
            )
          )}
        </div>
        <div className="flex flex-1 flex-col gap-2 p-5">
          <div className="flex items-start justify-between gap-3">
            <h3 className="font-display font-bold text-fg transition group-hover:text-accent">{item.name}</h3>
            <span className="shrink-0 font-bold text-accent tabular-nums">{formatMoney(item.priceKobo, currency)}</span>
          </div>
          {item.description && <p className="line-clamp-2 text-sm text-fg-muted">{item.description}</p>}
          <p className="mt-auto flex items-center justify-between pt-2 text-xs text-fg-subtle">
            <span>{item.reviewCount} reviews</span>
            <span className="font-semibold text-accent opacity-0 transition group-hover:opacity-100">
              Customize →
            </span>
          </p>
        </div>
      </Link>
      <div className="absolute top-3 right-3 z-10">
        <FavoriteButton kind="dish" targetId={item.id} label={item.name} variant="overlay" />
      </div>
    </div>
  );
}
