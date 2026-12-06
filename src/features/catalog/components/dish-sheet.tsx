"use client";

import { DishImage } from "@/components/ui/dish-image";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Quantity } from "@/components/ui/quantity";
import { Sheet, SheetClose } from "@/components/ui/sheet";
import { cart, type CartRestaurant } from "@/features/cart/store";
import { formatMoney } from "@/lib/money";
import type { MenuItem } from "../data";

export function DishSheet({
  item,
  restaurant,
  onClose,
  onAdded,
}: {
  item: MenuItem | null;
  restaurant: CartRestaurant;
  onClose: () => void;
  onAdded: () => void;
}) {
  return (
    <Sheet open={item !== null} onClose={onClose} label={item?.name ?? "Dish"}>
      {/* Remount per item so quantity/options reset. */}
      {item && <DishBody key={item.id} item={item} restaurant={restaurant} onClose={onClose} onAdded={onAdded} />}
    </Sheet>
  );
}

function DishBody({
  item,
  restaurant,
  onClose,
  onAdded,
}: {
  item: MenuItem;
  restaurant: CartRestaurant;
  onClose: () => void;
  onAdded: () => void;
}) {
  const [quantity, setQuantity] = useState(1);
  const [optionIds, setOptionIds] = useState<string[]>([]);
  const [conflict, setConflict] = useState(false);

  const chosen = item.options.filter((o) => optionIds.includes(o.id));
  const unit = item.priceKobo + chosen.reduce((s, o) => s + o.priceKobo, 0);
  const nutrition = Object.entries(item.nutrition).filter(([, v]) => typeof v === "number");

  function add(replace = false) {
    const ok = cart.add(
      restaurant,
      { menuItemId: item.id, name: item.name, imageUrl: item.imageUrl, unitPriceKobo: unit, quantity, options: chosen },
      { replace },
    );
    if (!ok) return setConflict(true);
    onAdded();
  }

  return (
    <>
      <div className="relative aspect-[16/10] w-full shrink-0 bg-ink-100">
        {item.imageUrl && <DishImage src={item.imageUrl} alt={item.name} fill sizes="(min-width:640px) 576px, 100vw" className="object-cover" />}
        <div className="absolute top-4 right-4">
          <SheetClose onClick={onClose} />
        </div>
      </div>
      <div className="flex flex-col gap-6 overflow-y-auto p-6">
        <div className="flex flex-col gap-2">
          <div className="flex items-start justify-between gap-4">
            <h2 className="font-display text-2xl font-bold">{item.name}</h2>
            <p className="text-xl font-bold text-plum-500 tabular-nums dark:text-plum-100">{formatMoney(item.priceKobo, restaurant.currency)}</p>
          </div>
          {item.cuisine && <p className="text-sm font-semibold text-brand-600 dark:text-brand-400">{item.cuisine}</p>}
          {item.description && <p className="text-ink-600 dark:text-ink-300">{item.description}</p>}
          {item.tags.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {item.tags.filter((t) => t !== item.cuisine).map((t) => (
                <span key={t} className="rounded-full bg-ink-100 px-3 py-1 text-xs font-semibold text-ink-600 dark:bg-ink-800 dark:text-ink-300">{t}</span>
              ))}
            </div>
          )}
        </div>

        {nutrition.length > 0 && (
          <dl className="grid grid-cols-5 gap-2 rounded-2xl bg-ink-50 p-3 text-center dark:bg-ink-800">
            {nutrition.map(([k, v]) => (
              <div key={k}>
                <dt className="text-xs text-ink-500 capitalize">{k}</dt>
                <dd className="font-bold">{v}{k === "kcal" ? "" : "g"}</dd>
              </div>
            ))}
          </dl>
        )}

        {item.ingredients.length > 0 && (
          <section className="flex flex-col gap-3">
            <h3 className="font-semibold">What&apos;s in it</h3>
            <ul className="grid gap-x-6 gap-y-1.5 text-sm text-ink-600 sm:grid-cols-2 dark:text-ink-300">
              {item.ingredients.map((line, i) => (
                <li key={i} className="flex gap-2">
                  <span aria-hidden className="mt-2 size-1.5 shrink-0 rounded-full bg-brand-500" />
                  <span className="first-letter:uppercase">{line}</span>
                </li>
              ))}
            </ul>
          </section>
        )}

        {item.method.length > 0 && (
          <details className="group rounded-2xl ring-1 ring-ink-100 dark:ring-ink-700">
            <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3 font-semibold [&::-webkit-details-marker]:hidden">
              How it&apos;s made
              <span className="text-sm font-normal text-ink-500">
                {item.method.length} steps
                <span aria-hidden className="ml-2 inline-block transition group-open:rotate-180">⌄</span>
              </span>
            </summary>
            <ol className="flex flex-col gap-3 px-4 pb-4 text-sm text-ink-600 dark:text-ink-300">
              {item.method.map((step, i) => (
                <li key={i} className="flex gap-3">
                  <span className="grid size-6 shrink-0 place-items-center rounded-full bg-plum-50 text-xs font-bold text-plum-500 dark:bg-ink-800 dark:text-plum-100">{i + 1}</span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
            {item.sourceUrl && (
              <p className="border-t border-ink-100 px-4 py-3 text-xs text-ink-500 dark:border-ink-700">
                Recipe from{" "}
                <a href={item.sourceUrl} target="_blank" rel="noreferrer" className="font-semibold underline underline-offset-2 hover:text-ink-900 dark:hover:text-white">
                  TheMealDB
                </a>
              </p>
            )}
          </details>
        )}

        {item.options.length > 0 && (
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-2 font-semibold">Add-ons</legend>
            {item.options.map((o) => (
              <label key={o.id} className="flex cursor-pointer items-center gap-3 rounded-2xl px-4 py-3 ring-1 ring-ink-100 transition has-checked:bg-plum-50 has-checked:ring-plum-300 dark:ring-ink-700 dark:has-checked:bg-ink-800">
                <input
                  type="checkbox"
                  className="size-5 accent-plum-500"
                  checked={optionIds.includes(o.id)}
                  onChange={(e) => setOptionIds((ids) => (e.target.checked ? [...ids, o.id] : ids.filter((x) => x !== o.id)))}
                />
                <span className="flex-1">{o.name}</span>
                <span className="text-sm font-semibold text-ink-500 tabular-nums">+{formatMoney(o.priceKobo, restaurant.currency)}</span>
              </label>
            ))}
          </fieldset>
        )}
      </div>

      <footer className="flex flex-col gap-3 border-t border-ink-100 p-5 dark:border-ink-800">
        {conflict ? (
          <div className="flex flex-col gap-3">
            <p className="text-sm">Your cart has items from another restaurant. Start a new cart with this dish?</p>
            <div className="flex gap-3">
              <Button variant="secondary" className="flex-1" onClick={() => setConflict(false)}>Keep cart</Button>
              <Button className="flex-1" onClick={() => add(true)}>Start new cart</Button>
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-4">
            <Quantity label="Quantity" value={quantity} onChange={setQuantity} />
            <Button className="flex-1" onClick={() => add()} disabled={!item.isAvailable}>
              Add · {formatMoney(unit * quantity, restaurant.currency)}
            </Button>
          </div>
        )}
      </footer>
    </>
  );
}
