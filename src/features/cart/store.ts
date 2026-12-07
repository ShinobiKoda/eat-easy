"use client";

import { useSyncExternalStore } from "react";
import { z } from "zod";

/**
 * Client cart, persisted in localStorage. It is a convenience only: prices here are
 * for display, and the server re-prices every line from the database at checkout.
 * A cart belongs to one restaurant at a time.
 */

const lineSchema = z.object({
  key: z.string(),
  menuItemId: z.uuid(),
  name: z.string(),
  imageUrl: z.string().nullable(),
  unitPriceKobo: z.number().int().nonnegative(),
  quantity: z.number().int().min(1).max(50),
  options: z.array(z.object({ id: z.uuid(), name: z.string(), priceKobo: z.number().int().nonnegative() })),
});

const cartSchema = z.object({
  restaurant: z.object({ id: z.uuid(), slug: z.string(), name: z.string(), currency: z.string() }).nullable(),
  lines: z.array(lineSchema),
});

export type CartLine = z.infer<typeof lineSchema>;
export type Cart = z.infer<typeof cartSchema>;
export type CartRestaurant = NonNullable<Cart["restaurant"]>;

const STORAGE_KEY = "eat-easy:cart:v1";
const EMPTY: Cart = { restaurant: null, lines: [] };

let state: Cart = EMPTY;
let loaded = false;
const listeners = new Set<() => void>();

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    const parsed = cartSchema.safeParse(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null"));
    state = parsed.success ? parsed.data : EMPTY;
  } catch {
    state = EMPTY; // corrupt storage must never crash the app
  }
  window.addEventListener("storage", (e) => {
    if (e.key !== STORAGE_KEY) return;
    loaded = false;
    load();
    emit();
  });
}

function emit() {
  for (const l of listeners) l();
}

function set(next: Cart) {
  state = next;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // storage full or disabled: keep the in-memory cart
  }
  emit();
}

function subscribe(listener: () => void) {
  load();
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function getSnapshot() {
  load();
  return state;
}

export function useCart() {
  return useSyncExternalStore(subscribe, getSnapshot, () => EMPTY);
}

export function lineKey(menuItemId: string, optionIds: string[]) {
  return [menuItemId, ...[...optionIds].sort()].join(":");
}

export const cart = {
  /** Returns false (and changes nothing) if the cart holds another restaurant's items. */
  add(restaurant: CartRestaurant, line: Omit<CartLine, "key">, { replace = false } = {}) {
    load();
    if (state.restaurant && state.restaurant.id !== restaurant.id && state.lines.length && !replace) return false;
    const base = state.restaurant?.id === restaurant.id ? state.lines : [];
    const key = lineKey(line.menuItemId, line.options.map((o) => o.id));
    const existing = base.find((l) => l.key === key);
    const lines = existing
      ? base.map((l) => (l.key === key ? { ...l, quantity: Math.min(50, l.quantity + line.quantity) } : l))
      : [...base, { ...line, key }];
    set({ restaurant, lines });
    return true;
  },
  /** Returns false (and changes nothing) if the cart holds another restaurant's items. */
  addMany(restaurant: CartRestaurant, newLines: Omit<CartLine, "key">[], { replace = false } = {}) {
    load();
    if (newLines.length === 0) return true;
    if (state.restaurant && state.restaurant.id !== restaurant.id && state.lines.length && !replace) return false;
    let lines = state.restaurant?.id === restaurant.id && !replace ? [...state.lines] : [];
    for (const line of newLines) {
      const key = lineKey(line.menuItemId, line.options.map((o) => o.id));
      const existingIndex = lines.findIndex((l) => l.key === key);
      if (existingIndex >= 0) {
        const existing = lines[existingIndex];
        lines = lines.map((l, idx) =>
          idx === existingIndex ? { ...l, quantity: Math.min(50, existing.quantity + line.quantity) } : l,
        );
      } else {
        lines.push({ ...line, key });
      }
    }
    set({ restaurant, lines });
    return true;
  },
  setQuantity(key: string, quantity: number) {
    load();
    const lines =
      quantity <= 0
        ? state.lines.filter((l) => l.key !== key)
        : state.lines.map((l) => (l.key === key ? { ...l, quantity: Math.min(50, quantity) } : l));
    set({ restaurant: lines.length ? state.restaurant : null, lines });
  },
  clear() {
    set(EMPTY);
  },
};

export function cartTotals(c: Cart) {
  return c.lines.reduce(
    (acc, l) => ({ count: acc.count + l.quantity, subtotalKobo: acc.subtotalKobo + l.unitPriceKobo * l.quantity }),
    { count: 0, subtotalKobo: 0 },
  );
}
