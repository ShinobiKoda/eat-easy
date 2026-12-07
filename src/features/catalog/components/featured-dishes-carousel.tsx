"use client";

import { clsx } from "clsx";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { DishImage } from "@/components/ui/dish-image";
import { cart } from "@/features/cart/store";
import { formatMoney } from "@/lib/money";
import type { MenuItem, Restaurant } from "../data";

const INTERVAL_MS = 5500;

export function FeaturedDishesCarousel({
  restaurant,
  items,
}: {
  restaurant: Restaurant;
  items: MenuItem[];
}) {
  const topFive = useMemo(
    () =>
      items
        .filter((i) => i.isAvailable && i.imageUrl)
        .sort((a, b) => b.rating - a.rating || b.reviewCount - a.reviewCount)
        .slice(0, 5),
    [items],
  );

  const reduceMotion = useReducedMotion();
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [addedId, setAddedId] = useState<string | null>(null);
  const [conflictId, setConflictId] = useState<string | null>(null);

  const activeIndex = topFive.length > 0 ? index % topFive.length : 0;

  useEffect(() => {
    if (topFive.length <= 1 || paused || reduceMotion) return;
    const id = setInterval(() => {
      setIndex((i) => (i + 1) % topFive.length);
    }, INTERVAL_MS);
    return () => clearInterval(id);
  }, [topFive.length, paused, reduceMotion]);

  if (topFive.length === 0) return null;

  const dish = topFive[activeIndex];
  const justAdded = addedId === dish.id;
  const hasConflict = conflictId === dish.id;

  function step(delta: number) {
    setConflictId(null);
    setIndex((i) => (i + delta + topFive.length) % topFive.length);
  }

  function quickAdd(replace = false) {
    const ok = cart.add(
      { id: restaurant.id, slug: restaurant.slug, name: restaurant.name, currency: restaurant.currency },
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
    <section
      aria-label="Top rated dishes"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
      className="relative overflow-hidden rounded-[32px] bg-ink-900 text-white shadow-xl ring-1 ring-white/10"
    >
      <div aria-hidden className="pointer-events-none absolute -top-28 -left-20 size-72 rounded-full bg-plum-500/35 blur-3xl" />
      <div aria-hidden className="pointer-events-none absolute -right-24 -bottom-24 size-72 rounded-full bg-brand-500/20 blur-3xl" />

      <div className="relative grid gap-6 p-5 sm:p-7 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:gap-10 lg:p-8">
        {/* Image slide */}
        <div className="relative aspect-[16/10] w-full overflow-hidden rounded-3xl bg-ink-800 ring-1 ring-white/10">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={dish.id}
              initial={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 1.05 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.98 }}
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              className="relative size-full"
            >
              {dish.imageUrl && (
                <DishImage
                  src={dish.imageUrl}
                  alt={dish.name}
                  fill
                  priority
                  sizes="(min-width:1024px) 520px, 100vw"
                  className="object-cover"
                />
              )}
            </motion.div>
          </AnimatePresence>

          <div className="pointer-events-none absolute inset-x-0 top-0 flex items-center justify-between p-3.5">
            <span className="rounded-full bg-ink-900/80 px-3.5 py-1.5 text-xs font-bold tracking-wide text-brand-400 backdrop-blur-md ring-1 ring-white/15">
              #{activeIndex + 1} {activeIndex === 0 ? "Top rated" : "Featured"}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-ink-900/80 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur-md ring-1 ring-white/15">
              <span className="text-brand-400" aria-hidden>★</span>
              {dish.rating.toFixed(1)}
              <span className="text-white/60">({dish.reviewCount})</span>
            </span>
          </div>

          {topFive.length > 1 && (
            <div className="absolute right-3.5 bottom-3.5 flex items-center gap-2">
              <button
                type="button"
                onClick={() => step(-1)}
                aria-label="Previous featured dish"
                className="grid size-9 place-items-center rounded-full bg-ink-900/75 text-white backdrop-blur-md ring-1 ring-white/20 transition hover:bg-ink-900"
              >
                <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <path d="M15 18l-6-6 6-6" />
                </svg>
              </button>
              <button
                type="button"
                onClick={() => step(1)}
                aria-label="Next featured dish"
                className="grid size-9 place-items-center rounded-full bg-ink-900/75 text-white backdrop-blur-md ring-1 ring-white/20 transition hover:bg-ink-900"
              >
                <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <path d="M9 18l6-6-6-6" />
                </svg>
              </button>
            </div>
          )}
        </div>

        {/* Content slide */}
        <div className="flex flex-col justify-between gap-5">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={dish.id}
              initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -10 }}
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
              className="flex flex-col gap-3"
            >
              <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-ink-300">
                <span>Chef&apos;s Spotlight</span>
                {dish.cuisine && (
                  <>
                    <span aria-hidden>·</span>
                    <span className="text-brand-400">{dish.cuisine}</span>
                  </>
                )}
              </div>

              <h2 className="font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
                {dish.name}
              </h2>

              {dish.description && (
                <p className="line-clamp-3 text-sm leading-relaxed text-ink-200 sm:text-base">
                  {dish.description}
                </p>
              )}

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <span className="font-display text-2xl font-bold text-brand-400 tabular-nums">
                  {formatMoney(dish.priceKobo, restaurant.currency)}
                </span>
                {dish.tags.slice(0, 3).map((t) => (
                  <span key={t} className="rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-ink-100">
                    {t}
                  </span>
                ))}
              </div>
            </motion.div>
          </AnimatePresence>

          {hasConflict ? (
            <div className="flex flex-wrap items-center gap-2 rounded-2xl bg-amber-500/20 p-3 text-xs text-amber-100 ring-1 ring-amber-400/40">
              <span className="flex-1 font-semibold">Replace your cart with {restaurant.name}?</span>
              <button
                type="button"
                onClick={() => quickAdd(true)}
                className="rounded-xl bg-brand-500 px-3 py-1.5 font-semibold text-white hover:brightness-105"
              >
                Switch &amp; add
              </button>
              <button
                type="button"
                onClick={() => setConflictId(null)}
                className="rounded-xl bg-white/10 px-3 py-1.5 font-semibold text-white"
              >
                Cancel
              </button>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-3">
              <Link
                href={`/restaurants/${restaurant.slug}/${dish.slug}`}
                className="inline-flex h-11 items-center rounded-xl bg-gradient-to-r from-brand-400 to-brand-500 px-5 text-sm font-semibold text-white shadow-sm transition hover:brightness-105"
              >
                View dish →
              </Link>
              <button
                type="button"
                onClick={() => quickAdd(false)}
                className="inline-flex h-11 items-center rounded-xl border border-white/20 bg-white/10 px-5 text-sm font-semibold text-white transition hover:bg-white/15"
              >
                {justAdded ? "Added to cart ✓" : "Quick add"}
              </button>
            </div>
          )}

          {/* 5-dish selector rail */}
          {topFive.length > 1 && (
            <div className="grid grid-cols-5 gap-2 pt-1" role="tablist" aria-label="Featured dishes">
              {topFive.map((item, i) => {
                const active = i === activeIndex;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    aria-label={`Show ${item.name}`}
                    onClick={() => {
                      setConflictId(null);
                      setIndex(i);
                    }}
                    className={clsx(
                      "group relative flex flex-col gap-1.5 rounded-xl p-1.5 text-left transition",
                      active ? "bg-white/15 ring-1 ring-brand-400/70" : "bg-white/5 opacity-70 hover:opacity-100",
                    )}
                  >
                    <div className="relative aspect-[16/10] w-full overflow-hidden rounded-lg bg-ink-800">
                      {item.imageUrl && (
                        <DishImage src={item.imageUrl} alt="" fill sizes="96px" className="object-cover" />
                      )}
                    </div>
                    <span className="hidden truncate text-[11px] font-semibold text-white sm:block">
                      {item.name}
                    </span>
                    <span className="relative h-0.5 w-full overflow-hidden rounded-full bg-white/15">
                      {active && (
                        <motion.span
                          key={`${item.id}-${paused ? "p" : "r"}`}
                          className="absolute inset-y-0 left-0 bg-brand-400"
                          initial={{ width: "0%" }}
                          animate={{ width: paused || reduceMotion ? "100%" : "100%" }}
                          transition={{
                            duration: paused || reduceMotion ? 0 : INTERVAL_MS / 1000,
                            ease: "linear",
                          }}
                        />
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

