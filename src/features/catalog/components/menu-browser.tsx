"use client";

import { clsx } from "clsx";
import { DishImage } from "@/components/ui/dish-image";
import { useDeferredValue, useMemo, useState } from "react";
import { cartTotals, useCart } from "@/features/cart/store";
import { CartDrawer } from "@/features/cart/components/cart-drawer";
import { formatMoney } from "@/lib/money";
import type { Menu, MenuItem } from "../data";
import { DishSheet } from "./dish-sheet";

export function MenuBrowser({ menu }: { menu: Menu }) {
  const { restaurant, categories, items } = menu;
  const [category, setCategory] = useState<string>("all");
  const [query, setQuery] = useState("");
  const [tag, setTag] = useState<string | null>(null);
  const [selected, setSelected] = useState<MenuItem | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const deferredQuery = useDeferredValue(query);

  const tags = useMemo(() => {
    const counts = new Map<string, number>();
    for (const i of items) for (const t of i.tags) counts.set(t, (counts.get(t) ?? 0) + 1);
    return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10).map(([t]) => t);
  }, [items]);

  const visible = useMemo(() => {
    const q = deferredQuery.trim().toLowerCase();
    return items.filter(
      (i) =>
        (category === "all" || i.categoryId === category) &&
        (!tag || i.tags.includes(tag)) &&
        (!q || i.name.toLowerCase().includes(q) || i.tags.some((t) => t.toLowerCase().includes(q))),
    );
  }, [items, category, tag, deferredQuery]);

  const c = useCart();
  const totals = cartTotals(c);
  const cartIsHere = c.restaurant?.id === restaurant.id && totals.count > 0;

  const chip = (active: boolean) =>
    clsx(
      "shrink-0 rounded-full px-4 py-2 text-sm font-semibold transition",
      active
        ? "bg-plum-500 text-white shadow-sm"
        : "bg-white text-ink-600 ring-1 ring-ink-100 hover:ring-plum-300 dark:bg-ink-800 dark:text-ink-200 dark:ring-ink-700",
    );

  return (
    <>
      <div className="sticky top-16 z-20 -mx-5 flex flex-col gap-3 bg-ink-50/90 px-5 py-3 backdrop-blur-lg dark:bg-ink-900/90">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div role="tablist" aria-label="Categories" className="flex gap-2 overflow-x-auto">
            {[{ id: "all", name: "All" }, ...categories].map((cat) => (
              <button key={cat.id} role="tab" aria-selected={category === cat.id} className={chip(category === cat.id)} onClick={() => setCategory(cat.id)}>
                {cat.name}
              </button>
            ))}
          </div>
          <label className="relative sm:ml-auto sm:w-72">
            <span className="sr-only">Search the menu</span>
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search dishes…"
              className="h-11 w-full rounded-full bg-white px-5 ring-1 ring-ink-100 outline-none placeholder:text-ink-400 focus:ring-2 focus:ring-plum-300 dark:bg-ink-800 dark:ring-ink-700"
            />
          </label>
        </div>
        <div className="flex gap-2 overflow-x-auto pb-1" aria-label="Filter by tag">
          {tags.map((t) => (
            <button key={t} aria-pressed={tag === t} onClick={() => setTag(tag === t ? null : t)}
              className={clsx("shrink-0 rounded-full px-3 py-1 text-xs font-semibold transition",
                tag === t ? "bg-brand-500 text-white" : "bg-brand-50 text-brand-600 hover:bg-brand-400/20 dark:bg-ink-800 dark:text-brand-400")}>
              {t}
            </button>
          ))}
        </div>
      </div>

      {visible.length === 0 ? (
        <p className="py-20 text-center text-ink-500">No dishes match. Try a different search or filter.</p>
      ) : (
        <ul className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((item) => (
            <li key={item.id}>
              <DishCard item={item} currency={restaurant.currency} onOpen={() => setSelected(item)} />
            </li>
          ))}
        </ul>
      )}

      <DishSheet
        item={selected}
        restaurant={{ id: restaurant.id, slug: restaurant.slug, name: restaurant.name, currency: restaurant.currency }}
        onClose={() => setSelected(null)}
        onAdded={() => setSelected(null)}
      />

      {cartIsHere && (
        <div className="fixed inset-x-0 bottom-0 z-30 p-4 sm:bottom-6 sm:left-auto sm:right-6 sm:p-0">
          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className="flex h-14 w-full items-center justify-between gap-6 rounded-2xl bg-ink-900 px-5 font-semibold text-white shadow-2xl transition hover:bg-ink-800 sm:w-96 dark:bg-white dark:text-ink-900"
          >
            <span className="grid size-8 place-items-center rounded-full bg-brand-500 text-sm text-white">{totals.count}</span>
            <span>View cart</span>
            <span className="tabular-nums">{formatMoney(totals.subtotalKobo, restaurant.currency)}</span>
          </button>
        </div>
      )}
      <CartDrawer open={cartOpen} onClose={() => setCartOpen(false)} />
    </>
  );
}

function DishCard({ item, currency, onOpen }: { item: MenuItem; currency: string; onOpen: () => void }) {
  return (
    <button
      type="button"
      onClick={onOpen}
      disabled={!item.isAvailable}
      className="group flex h-full w-full flex-col overflow-hidden rounded-3xl bg-white text-left shadow-sm ring-1 ring-ink-100 transition hover:-translate-y-0.5 hover:shadow-lg disabled:opacity-60 dark:bg-ink-800 dark:ring-ink-700"
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-ink-100">
        {item.imageUrl && (
          <DishImage src={item.imageUrl} alt={item.name} fill sizes="(min-width:1024px) 33vw, (min-width:640px) 50vw, 100vw"
            className="object-cover transition duration-500 group-hover:scale-105" />
        )}
        {!item.isAvailable && (
          <span className="absolute top-3 left-3 rounded-full bg-ink-900/80 px-3 py-1 text-xs font-semibold text-white">Sold out</span>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-2 p-5">
        <div className="flex items-start justify-between gap-3">
          <h3 className="font-semibold text-ink-900 dark:text-white">{item.name}</h3>
          <span className="shrink-0 font-bold text-plum-500 tabular-nums dark:text-plum-100">{formatMoney(item.priceKobo, currency)}</span>
        </div>
        {item.description && <p className="line-clamp-2 text-sm text-ink-500">{item.description}</p>}
        <p className="mt-auto flex items-center gap-1 text-sm text-ink-500">
          <span className="text-brand-400" aria-hidden>★</span>
          <span className="font-semibold text-ink-700 dark:text-ink-200">{item.rating.toFixed(1)}</span>
          <span>({item.reviewCount})</span>
        </p>
      </div>
    </button>
  );
}
