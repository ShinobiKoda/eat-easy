"use client";

import Link from "next/link";
import { useState } from "react";
import { DishImage } from "@/components/ui/dish-image";
import { cart } from "@/features/cart/store";
import { formatMoney } from "@/lib/money";
import type { RecommendedDish } from "../data";

export function RecommendationDishes({ dishes }: { dishes: RecommendedDish[] }) {
  const [conflictId, setConflictId] = useState<string | null>(null);
  const [addedId, setAddedId] = useState<string | null>(null);

  if (dishes.length === 0) {
    return (
      <p className="rounded-2xl border border-dashed border-line-strong p-5 text-center text-sm text-fg-subtle">
        These dishes are no longer on the menu.
      </p>
    );
  }

  function addDish(dish: RecommendedDish, replace = false) {
    const ok = cart.add(
      dish.restaurant,
      {
        menuItemId: dish.id,
        name: dish.name,
        imageUrl: dish.imageUrl,
        unitPriceKobo: dish.priceKobo,
        quantity: 1,
        options: [],
      },
      { replace },
    );
    if (!ok) {
      setConflictId(dish.id);
      return;
    }
    setConflictId(null);
    setAddedId(dish.id);
    setTimeout(() => setAddedId((prev) => (prev === dish.id ? null : prev)), 2000);
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {dishes.map((dish) => {
        const hasConflict = conflictId === dish.id;
        const justAdded = addedId === dish.id;

        return (
          <article
            key={dish.id}
            className="flex flex-col overflow-hidden rounded-3xl bg-surface shadow-sm ring-1 ring-line"
          >
            <Link href={`/restaurants/${dish.restaurant.slug}/${dish.slug}`} className="relative aspect-[4/3] bg-fill">
              {dish.imageUrl && (
                <DishImage
                  src={dish.imageUrl}
                  alt={dish.name}
                  fill
                  sizes="(min-width:1024px) 320px, (min-width:640px) 45vw, 100vw"
                  className="object-cover transition duration-500 hover:scale-105"
                />
              )}
              <span className="absolute top-3 left-3 rounded-full bg-ink-900/75 px-3 py-1 text-xs font-semibold text-white backdrop-blur">
                {dish.restaurant.name}
              </span>
            </Link>

            <div className="flex flex-1 flex-col justify-between gap-4 p-5">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <Link
                    href={`/restaurants/${dish.restaurant.slug}/${dish.slug}`}
                    className="font-display text-lg font-bold text-fg transition hover:text-accent"
                  >
                    {dish.name}
                  </Link>
                  <span className="shrink-0 font-display text-base font-bold text-accent tabular-nums">
                    {formatMoney(dish.priceKobo, dish.restaurant.currency)}
                  </span>
                </div>
                {dish.description && (
                  <p className="mt-1.5 line-clamp-2 text-sm text-fg-muted">{dish.description}</p>
                )}
                <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-xs text-fg-subtle">
                  {dish.rating > 0 && <span className="font-semibold text-fg-muted">★ {dish.rating.toFixed(1)}</span>}
                  {dish.tags.slice(0, 2).map((t) => (
                    <span key={t} className="rounded-full bg-fill px-2.5 py-0.5 font-medium">
                      {t}
                    </span>
                  ))}
                </div>
              </div>

              {hasConflict ? (
                <div className="flex flex-col gap-2 rounded-2xl bg-amber-50 p-3 text-xs text-amber-900 dark:bg-amber-950/40 dark:text-amber-100">
                  <p className="font-semibold">Replace your current cart with {dish.restaurant.name}?</p>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => addDish(dish, true)}
                      className="flex-1 rounded-xl bg-brand-500 px-3 py-1.5 font-semibold text-white transition hover:brightness-105"
                    >
                      Switch &amp; add
                    </button>
                    <button
                      type="button"
                      onClick={() => setConflictId(null)}
                      className="rounded-xl bg-surface px-3 py-1.5 font-semibold text-fg-muted ring-1 ring-line"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    disabled={!dish.isAvailable}
                    onClick={() => addDish(dish)}
                    className="h-10 flex-1 rounded-xl bg-gradient-to-r from-brand-400 to-brand-500 px-4 text-xs font-semibold text-white shadow-sm transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {!dish.isAvailable ? "Sold out" : justAdded ? "Added ✓" : "Add to cart"}
                  </button>
                  <Link
                    href={`/restaurants/${dish.restaurant.slug}/${dish.slug}`}
                    className="inline-flex h-10 items-center rounded-xl border border-line-strong px-3 text-xs font-semibold text-fg transition hover:bg-hover"
                  >
                    Details
                  </Link>
                </div>
              )}
            </div>
          </article>
        );
      })}
    </div>
  );
}

