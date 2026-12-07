import { z } from "zod";
import type { CartLine } from "@/features/cart/store";
import type { Menu } from "@/features/catalog/data";

export type GroupBagRow = {
  id: string;
  userId: string;
  memberName: string;
  menuItemId: string;
  quantity: number;
  optionIds: string[];
  note: string | null;
};

export type HydratedGroupItem = GroupBagRow & {
  dishName: string;
  imageUrl: string | null;
  available: boolean;
  unitPriceKobo: number;
  lineTotalKobo: number;
  options: { id: string; name: string; priceKobo: number }[];
};

export type GroupMemberSummary = {
  userId: string;
  memberName: string;
  items: HydratedGroupItem[];
  itemCount: number;
  subtotalKobo: number;
};

export type GroupBagSummary = {
  byMember: GroupMemberSummary[];
  totalItems: number;
  totalKobo: number;
  unavailableCount: number;
  cartLines: Omit<CartLine, "key">[];
};

export function normalizeGroupCode(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9]/g, "").toUpperCase().slice(0, 12);
}

export const createGroupSchema = z.object({
  restaurantId: z.uuid(),
  title: z
    .string()
    .trim()
    .max(80, "Title must be 80 characters or fewer")
    .optional(),
});

export const addGroupItemSchema = z.object({
  sessionId: z.uuid(),
  menuItemId: z.uuid(),
  quantity: z.number().int().min(1).max(20),
  optionIds: z.array(z.uuid()).max(20).default([]),
  note: z
    .string()
    .trim()
    .max(120, "Note must be 120 characters or fewer")
    .optional(),
});

/**
 * Hydrates collaborative group bag rows against the live restaurant menu,
 * grouping lines by participant with live per-person subtotals and preparing merged cart lines.
 */
export function summarizeGroupBag(rows: readonly GroupBagRow[], menu: Menu): GroupBagSummary {
  const menuById = new Map(menu.items.map((item) => [item.id, item]));
  const memberMap = new Map<string, GroupMemberSummary>();
  const cartLines: Omit<CartLine, "key">[] = [];

  let totalItems = 0;
  let totalKobo = 0;
  let unavailableCount = 0;

  for (const row of rows) {
    const qty = Math.min(20, Math.max(1, Math.floor(row.quantity || 1)));
    const liveItem = menuById.get(row.menuItemId);
    const available = Boolean(liveItem && liveItem.isAvailable);

    const liveOptionMap = new Map((liveItem?.options ?? []).map((opt) => [opt.id, opt]));
    const options: { id: string; name: string; priceKobo: number }[] = [];
    const seenOpt = new Set<string>();
    for (const optId of row.optionIds) {
      if (seenOpt.has(optId)) continue;
      const opt = liveOptionMap.get(optId);
      if (opt) {
        seenOpt.add(optId);
        options.push({ id: opt.id, name: opt.name, priceKobo: opt.priceKobo });
      }
    }

    const unitPriceKobo = liveItem
      ? liveItem.priceKobo + options.reduce((s, o) => s + o.priceKobo, 0)
      : 0;
    const lineTotalKobo = available ? unitPriceKobo * qty : 0;

    if (!available) unavailableCount++;

    const hydrated: HydratedGroupItem = {
      ...row,
      quantity: qty,
      dishName: liveItem?.name ?? "Removed dish",
      imageUrl: liveItem?.imageUrl ?? null,
      available,
      unitPriceKobo,
      lineTotalKobo,
      options,
    };

    let member = memberMap.get(row.userId);
    if (!member) {
      member = {
        userId: row.userId,
        memberName: row.memberName,
        items: [],
        itemCount: 0,
        subtotalKobo: 0,
      };
      memberMap.set(row.userId, member);
    }

    member.items.push(hydrated);
    if (available && liveItem) {
      member.itemCount += qty;
      member.subtotalKobo += lineTotalKobo;
      totalItems += qty;
      totalKobo += lineTotalKobo;
      cartLines.push({
        menuItemId: liveItem.id,
        name: liveItem.name,
        imageUrl: liveItem.imageUrl,
        unitPriceKobo,
        quantity: qty,
        options,
      });
    }
  }

  return {
    byMember: [...memberMap.values()],
    totalItems,
    totalKobo,
    unavailableCount,
    cartLines,
  };
}

