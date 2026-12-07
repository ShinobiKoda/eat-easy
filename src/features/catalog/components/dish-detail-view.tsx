"use client";

import { clsx } from "clsx";
import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { DishImage } from "@/components/ui/dish-image";
import { Quantity } from "@/components/ui/quantity";
import { CartDrawer } from "@/features/cart/components/cart-drawer";
import { cart } from "@/features/cart/store";
import { analyzeDishSafety } from "@/features/dietary/matcher";
import { useDietaryPreferences } from "@/features/dietary/store";
import { FavoriteButton } from "@/features/favorites/components/favorite-button";
import { formatMoney } from "@/lib/money";
import type { MenuItem, Restaurant } from "../data";

type Props = {
  item: MenuItem;
  restaurant: Restaurant;
  categoryName: string | null;
};

export function DishDetailView({ item, restaurant, categoryName }: Props) {
  const [quantity, setQuantity] = useState(1);
  const [optionIds, setOptionIds] = useState<string[]>([]);
  const [conflict, setConflict] = useState(false);
  const [added, setAdded] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const dietary = useDietaryPreferences();
  const safety = analyzeDishSafety(item, dietary);
  const flaggedIndexes = new Set(safety.matchedIngredientIndexes);
  const hasSavedGuardrails = dietary.allergens.length > 0 || dietary.dietaryTags.length > 0;

  const chosen = item.options.filter((o) => optionIds.includes(o.id));
  const unitKobo = item.priceKobo + chosen.reduce((s, o) => s + o.priceKobo, 0);
  const totalKobo = unitKobo * quantity;
  const nutrition = Object.entries(item.nutrition).filter(([, v]) => typeof v === "number");

  function handleAdd(replace = false) {
    const ok = cart.add(
      { id: restaurant.id, slug: restaurant.slug, name: restaurant.name, currency: restaurant.currency },
      {
        menuItemId: item.id,
        name: item.name,
        imageUrl: item.imageUrl,
        unitPriceKobo: unitKobo,
        quantity,
        options: chosen,
      },
      { replace },
    );
    if (!ok) {
      setConflict(true);
      return;
    }
    setConflict(false);
    setAdded(true);
  }

  return (
    <>
      <div className="grid gap-8 lg:grid-cols-[1.15fr_0.85fr] lg:items-start">
        {/* Left editorial visual + recipe / ingredients */}
        <div className="flex flex-col gap-6">
          <div className="skeleton relative aspect-[4/3] w-full overflow-hidden rounded-[32px] bg-fill shadow-lg ring-1 ring-line lg:aspect-[5/4]">
            {item.imageUrl ? (
              <DishImage
                src={item.imageUrl}
                alt={item.name}
                fill
                priority
                sizes="(min-width:1024px) 60vw, 100vw"
                className="object-cover"
              />
            ) : (
              <div className="grid size-full place-items-center text-fg-subtle">No photo available</div>
            )}
            <div
              aria-hidden
              className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-ink-900/80 via-ink-900/25 to-transparent"
            />
            <div className="absolute inset-x-5 bottom-5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                {item.cuisine && (
                  <span className="rounded-full bg-white/15 px-3.5 py-1.5 text-xs font-semibold text-white backdrop-blur-md ring-1 ring-white/20">
                    {item.cuisine}
                  </span>
                )}
                {categoryName && (
                  <span className="rounded-full bg-ink-900/60 px-3.5 py-1.5 text-xs font-semibold text-white/90 backdrop-blur-md">
                    {categoryName}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2">
                {!item.isAvailable && (
                  <span className="rounded-full bg-red-600 px-3.5 py-1.5 text-xs font-bold text-white">
                    Sold out
                  </span>
                )}
                <span className="inline-flex items-center gap-1.5 rounded-full bg-ink-900/75 px-3.5 py-1.5 text-xs font-semibold text-white backdrop-blur-md">
                  <span className="text-brand-400" aria-hidden>★</span>
                  <span>{item.rating.toFixed(1)}</span>
                  <span className="text-white/65">({item.reviewCount})</span>
                </span>
              </div>
            </div>
          </div>

          {nutrition.length > 0 && (
            <section className="rounded-3xl bg-surface p-5 shadow-sm ring-1 ring-line">
              <h2 className="mb-3 font-display text-sm font-bold tracking-wide text-fg-subtle uppercase">
                Nutrition per serving
              </h2>
              <dl className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                {nutrition.map(([k, v]) => (
                  <div key={k} className="rounded-2xl bg-fill/60 p-3 text-center">
                    <dt className="text-xs text-fg-subtle capitalize">{k}</dt>
                    <dd className="mt-1 font-display text-lg font-bold text-fg tabular-nums">
                      {v}
                      {k === "kcal" ? "" : "g"}
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          )}

          {item.ingredients.length > 0 && (
            <section className="rounded-3xl bg-surface p-6 shadow-sm ring-1 ring-line">
              <div className="mb-4 flex items-baseline justify-between gap-2">
                <h2 className="font-display text-xl font-bold text-fg">What&apos;s in it</h2>
                <span className="text-xs font-semibold text-fg-subtle">
                  {item.ingredients.length} ingredients
                </span>
              </div>
              <ul className="grid gap-x-6 gap-y-2.5 text-sm text-fg-muted sm:grid-cols-2">
                {item.ingredients.map((line, i) => {
                  const isFlagged = flaggedIndexes.has(i);
                  return (
                    <li
                      key={i}
                      className={clsx(
                        "flex items-start gap-2.5 rounded-xl px-2 py-1 -mx-2",
                        isFlagged && "bg-red-50 font-semibold text-red-700 dark:bg-red-950/40 dark:text-red-200",
                      )}
                    >
                      <span
                        aria-hidden
                        className={clsx(
                          "mt-2 size-1.5 shrink-0 rounded-full",
                          isFlagged ? "bg-red-500" : "bg-brand-500",
                        )}
                      />
                      <span className="first-letter:uppercase">{line}</span>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}

          {item.method.length > 0 && (
            <details className="group rounded-3xl bg-surface shadow-sm ring-1 ring-line" open>
              <summary className="flex cursor-pointer list-none items-center justify-between px-6 py-5 font-display text-xl font-bold text-fg [&::-webkit-details-marker]:hidden">
                <span>How it&apos;s made</span>
                <span className="inline-flex items-center gap-2 text-sm font-semibold text-fg-subtle">
                  {item.method.length} steps
                  <span aria-hidden className="inline-block transition group-open:rotate-180">⌄</span>
                </span>
              </summary>
              <ol className="flex flex-col gap-4 border-t border-line px-6 py-5 text-sm leading-relaxed text-fg-muted">
                {item.method.map((step, i) => (
                  <li key={i} className="flex gap-3.5">
                    <span className="grid size-7 shrink-0 place-items-center rounded-full bg-accent-soft text-xs font-bold text-accent">
                      {i + 1}
                    </span>
                    <span className="pt-0.5">{step}</span>
                  </li>
                ))}
              </ol>
              {item.sourceUrl && (
                <p className="border-t border-line px-6 py-3 text-xs text-fg-subtle">
                  Recipe reference from{" "}
                  <a
                    href={item.sourceUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="font-semibold text-accent underline underline-offset-2 hover:opacity-80"
                  >
                    TheMealDB
                  </a>
                </p>
              )}
            </details>
          )}
        </div>

        {/* Right sticky order configurator */}
        <aside className="lg:sticky lg:top-24">
          <div className="flex flex-col gap-6 rounded-[32px] bg-surface p-6 shadow-sm ring-1 ring-line sm:p-7">
            <div className="flex flex-col gap-3">
              <Link
                href={`/restaurants/${restaurant.slug}`}
                className="w-fit text-xs font-bold tracking-wide text-accent uppercase hover:underline"
              >
                {restaurant.name}
              </Link>
              <div className="flex items-start justify-between gap-4">
                <h1 className="font-display text-3xl font-bold tracking-tight text-fg">{item.name}</h1>
                <FavoriteButton kind="dish" targetId={item.id} label={item.name} variant="inline" className="shrink-0" />
              </div>
              <p className="font-display text-2xl font-bold text-brand-500 tabular-nums">
                {formatMoney(item.priceKobo, restaurant.currency)}
              </p>
              {item.description && (
                <p className="text-sm leading-relaxed text-fg-muted">{item.description}</p>
              )}
              {item.tags.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {item.tags
                    .filter((t) => t !== item.cuisine)
                    .map((t) => (
                      <span
                        key={t}
                        className="rounded-full bg-fill px-3 py-1 text-xs font-semibold text-fg-muted"
                      >
                        {t}
                      </span>
                    ))}
                </div>
              )}
            </div>

            {item.options.length > 0 && (
              <fieldset className="flex flex-col gap-2.5 border-t border-line pt-5">
                <legend className="mb-1 font-display text-base font-bold text-fg">
                  Customize with add-ons
                </legend>
                {item.options.map((o) => {
                  const checked = optionIds.includes(o.id);
                  return (
                    <label
                      key={o.id}
                      className={clsx(
                        "flex cursor-pointer items-center gap-3 rounded-2xl px-4 py-3 ring-1 transition",
                        checked
                          ? "bg-accent-soft ring-plum-300"
                          : "bg-surface ring-line hover:bg-hover",
                      )}
                    >
                      <input
                        type="checkbox"
                        className="size-4.5 accent-plum-500"
                        checked={checked}
                        onChange={(e) => {
                          setAdded(false);
                          setOptionIds((ids) =>
                            e.target.checked ? [...ids, o.id] : ids.filter((x) => x !== o.id),
                          );
                        }}
                      />
                      <span className="flex-1 text-sm font-medium text-fg">{o.name}</span>
                      <span className="text-sm font-semibold text-fg-subtle tabular-nums">
                        +{formatMoney(o.priceKobo, restaurant.currency)}
                      </span>
                    </label>
                  );
                })}
              </fieldset>
            )}

            <div className="flex flex-col gap-3 border-t border-line pt-5">
              {safety.hasAllergenRisk ? (
                <div
                  role="alert"
                  className="rounded-2xl border border-red-200 bg-red-50 p-4 text-xs text-red-800 dark:border-red-800 dark:bg-red-950/40 dark:text-red-100"
                >
                  <p className="font-bold text-sm">
                    Allergen warning: {safety.matchedAllergens.map((a) => `${a.emoji} ${a.label}`).join(", ")}
                  </p>
                  <p className="mt-1 opacity-90">
                    Matched ingredients:{" "}
                    {safety.matchedAllergens.flatMap((a) => a.evidence).slice(0, 4).join(", ")}. Always confirm severe allergies directly with the kitchen.
                  </p>
                  <Link href="/profile#dietary" className="mt-2 inline-block font-semibold underline underline-offset-2">
                    Manage dietary guardrails →
                  </Link>
                </div>
              ) : safety.hasDietaryConflict ? (
                <div className="rounded-2xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-100">
                  <p className="font-bold">
                    Dietary note: may conflict with {safety.dietaryConflicts.map((c) => `${c.emoji} ${c.label}`).join(", ")}
                  </p>
                  <p className="mt-0.5 opacity-85">
                    Found: {safety.dietaryConflicts.flatMap((c) => c.evidence).slice(0, 3).join(", ")}.
                  </p>
                </div>
              ) : (
                hasSavedGuardrails && (
                  <p className="inline-flex items-center gap-1.5 rounded-2xl bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">
                    <span aria-hidden>✓</span>
                    <span>Matches your saved dietary guardrails</span>
                  </p>
                )
              )}

              {conflict ? (
                <div className="flex flex-col gap-3 rounded-2xl bg-amber-50 p-4 text-sm text-amber-900 dark:bg-amber-950/40 dark:text-amber-100">
                  <p className="font-medium">
                    Your cart has items from another restaurant. Start a new cart with this dish?
                  </p>
                  <div className="flex gap-2.5">
                    <Button variant="secondary" className="h-10 flex-1 text-sm" onClick={() => setConflict(false)}>
                      Keep cart
                    </Button>
                    <Button className="h-10 flex-1 text-sm" onClick={() => handleAdd(true)}>
                      Start new cart
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-3">
                  <Quantity
                    label="Quantity"
                    value={quantity}
                    onChange={(n) => {
                      setAdded(false);
                      setQuantity(n);
                    }}
                  />
                  <Button
                    className="flex-1"
                    disabled={!item.isAvailable}
                    onClick={() => handleAdd(false)}
                  >
                    {item.isAvailable
                      ? `Add to cart · ${formatMoney(totalKobo, restaurant.currency)}`
                      : "Currently sold out"}
                  </Button>
                </div>
              )}

              {added && (
                <div
                  role="status"
                  className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-100"
                >
                  <span className="font-semibold">Added to your cart</span>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setCartOpen(true)}
                      className="font-semibold underline underline-offset-2"
                    >
                      View cart
                    </button>
                    <Link
                      href="/checkout"
                      className="rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-700"
                    >
                      Checkout →
                    </Link>
                  </div>
                </div>
              )}
            </div>

            <div className="border-t border-line pt-4 text-xs text-fg-subtle">
              <p className="font-semibold text-fg-muted">Prepared fresh at {restaurant.name}</p>
              <p className="mt-0.5">{restaurant.address}</p>
            </div>
          </div>
        </aside>
      </div>

      <CartDrawer open={cartOpen} onClose={() => setCartOpen(false)} />
    </>
  );
}

