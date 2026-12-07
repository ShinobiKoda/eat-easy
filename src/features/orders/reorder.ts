import type { CartLine, CartRestaurant } from "@/features/cart/store";
import type { Menu } from "@/features/catalog/data";

export type HistoricalOrderOption = {
  id?: string;
  name?: string;
  price_kobo?: number;
};

export type HistoricalOrderItem = {
  menu_item_id: string | null;
  name: string;
  quantity: number;
  unit_price_kobo: number;
  options: unknown;
};

export type ReorderUnavailableItem = {
  name: string;
  reason: "removed" | "sold_out";
};

export type ReorderDroppedOption = {
  itemName: string;
  optionName: string;
};

export type ReorderReconciliation = {
  restaurant: CartRestaurant;
  lines: Omit<CartLine, "key">[];
  unavailableItems: ReorderUnavailableItem[];
  droppedOptions: ReorderDroppedOption[];
  priceChanged: boolean;
  oldSubtotalKobo: number;
  newSubtotalKobo: number;
};

function parseHistoricalOptions(raw: unknown): HistoricalOrderOption[] {
  if (!Array.isArray(raw)) return [];
  const out: HistoricalOrderOption[] = [];
  for (const entry of raw) {
    if (entry && typeof entry === "object") {
      const obj = entry as Record<string, unknown>;
      out.push({
        id: typeof obj.id === "string" ? obj.id : undefined,
        name: typeof obj.name === "string" ? obj.name : undefined,
        price_kobo: typeof obj.price_kobo === "number" ? obj.price_kobo : undefined,
      });
    }
  }
  return out;
}

/**
 * Reconciles a past order's items & add-ons against the live menu.
 * Always computes live prices from the current menu (never stale historical prices)
 * and surfaces any sold-out dishes or dropped add-ons clearly.
 */
export function reconcileReorder(orderItems: HistoricalOrderItem[], menu: Menu): ReorderReconciliation {
  const menuById = new Map(menu.items.map((item) => [item.id, item]));
  const lines: Omit<CartLine, "key">[] = [];
  const unavailableItems: ReorderUnavailableItem[] = [];
  const droppedOptions: ReorderDroppedOption[] = [];

  let oldSubtotalKobo = 0;
  let newSubtotalKobo = 0;

  for (const row of orderItems) {
    const qty = Math.min(50, Math.max(1, Math.floor(row.quantity || 1)));
    oldSubtotalKobo += Math.max(0, row.unit_price_kobo) * qty;

    const liveItem = row.menu_item_id ? menuById.get(row.menu_item_id) : undefined;
    if (!liveItem) {
      unavailableItems.push({ name: row.name, reason: "removed" });
      continue;
    }
    if (!liveItem.isAvailable) {
      unavailableItems.push({ name: liveItem.name, reason: "sold_out" });
      continue;
    }

    const liveOptionsById = new Map(liveItem.options.map((opt) => [opt.id, opt]));
    const prevOptions = parseHistoricalOptions(row.options);
    const keptOptions: { id: string; name: string; priceKobo: number }[] = [];
    const seenOptionIds = new Set<string>();

    for (const prev of prevOptions) {
      if (!prev.id) {
        if (prev.name) droppedOptions.push({ itemName: liveItem.name, optionName: prev.name });
        continue;
      }
      if (seenOptionIds.has(prev.id)) continue;
      const liveOpt = liveOptionsById.get(prev.id);
      if (!liveOpt) {
        droppedOptions.push({ itemName: liveItem.name, optionName: prev.name ?? "Add-on" });
        continue;
      }
      seenOptionIds.add(liveOpt.id);
      keptOptions.push({ id: liveOpt.id, name: liveOpt.name, priceKobo: liveOpt.priceKobo });
    }

    const unitPriceKobo = liveItem.priceKobo + keptOptions.reduce((sum, opt) => sum + opt.priceKobo, 0);
    newSubtotalKobo += unitPriceKobo * qty;

    lines.push({
      menuItemId: liveItem.id,
      name: liveItem.name,
      imageUrl: liveItem.imageUrl,
      unitPriceKobo,
      quantity: qty,
      options: keptOptions,
    });
  }

  return {
    restaurant: {
      id: menu.restaurant.id,
      slug: menu.restaurant.slug,
      name: menu.restaurant.name,
      currency: menu.restaurant.currency,
    },
    lines,
    unavailableItems,
    droppedOptions,
    priceChanged: lines.length > 0 && newSubtotalKobo !== oldSubtotalKobo,
    oldSubtotalKobo,
    newSubtotalKobo,
  };
}

