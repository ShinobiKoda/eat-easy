"use client";

import { clsx } from "clsx";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { AdminMenuAvailabilityFilter } from "../data";
import type { AdminMenuCategory, AdminMenuItem, AdminMenuStats } from "../menu-types";
import { CategoryManager } from "./category-manager";
import { DishEditorDrawer } from "./dish-editor-drawer";
import { MenuItemRow } from "./menu-item-row";
import { card } from "./ui";

const AVAILABILITY_FILTERS: { id: AdminMenuAvailabilityFilter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "available", label: "Available" },
  { id: "sold_out", label: "Sold out" },
];

export function MenuWorkspace({
  restaurant,
  categories,
  items,
  stats,
  totalFiltered,
  filters,
}: {
  restaurant: { id: string; slug: string; name: string; currency: string };
  categories: AdminMenuCategory[];
  items: AdminMenuItem[];
  stats: AdminMenuStats;
  totalFiltered: number;
  filters: {
    q: string;
    categoryId: string;
    availability: AdminMenuAvailabilityFilter;
  };
}) {
  const router = useRouter();
  const [searchTerm, setSearchTerm] = useState(filters.q);
  const [showCategories, setShowCategories] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<AdminMenuItem | null>(null);

  const navigateWith = (next: Partial<typeof filters>) => {
    const merged = { ...filters, ...next };
    const sp = new URLSearchParams();
    sp.set("r", restaurant.slug);
    if (merged.q.trim()) sp.set("q", merged.q.trim());
    if (merged.categoryId) sp.set("cat", merged.categoryId);
    if (merged.availability && merged.availability !== "all") sp.set("avail", merged.availability);
    router.push(`/admin/menu?${sp.toString()}`);
  };

  const hasFilters = Boolean(filters.q || filters.categoryId || filters.availability !== "all");

  const openNewDish = () => {
    setEditingItem(null);
    setDrawerOpen(true);
  };

  const openEditDish = (item: AdminMenuItem) => {
    setEditingItem(item);
    setDrawerOpen(true);
  };

  return (
    <div className="flex flex-col gap-5">
      {/* Stats + primary toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="rounded-full bg-surface px-3 py-1.5 font-semibold text-fg ring-1 ring-line tabular-nums">
            {stats.totalDishes} dishes
          </span>
          <span className="rounded-full bg-emerald-500/10 px-3 py-1.5 font-semibold text-emerald-700 tabular-nums">
            {stats.availableDishes} available
          </span>
          <span className="rounded-full bg-amber-500/10 px-3 py-1.5 font-semibold text-amber-700 tabular-nums">
            {stats.soldOutDishes} sold out
          </span>
          <span className="rounded-full bg-surface px-3 py-1.5 font-semibold text-fg-muted ring-1 ring-line tabular-nums">
            {categories.length} categories
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowCategories((s) => !s)}
            aria-expanded={showCategories}
            className={clsx(
              "rounded-full px-4 py-2 text-sm font-semibold transition",
              showCategories
                ? "bg-plum-50 text-plum-700 ring-1 ring-plum-300"
                : "bg-surface text-fg-muted ring-1 ring-line hover:bg-fill",
            )}
          >
            {showCategories ? "Hide categories" : "Manage categories"}
          </button>
          <button
            type="button"
            onClick={openNewDish}
            className="rounded-full bg-plum-500 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-plum-700"
          >
            + Add dish
          </button>
        </div>
      </div>

      {/* Category Manager Panel */}
      {showCategories && (
        <CategoryManager
          key={restaurant.id}
          restaurantId={restaurant.id}
          categories={categories}
          onClose={() => setShowCategories(false)}
        />
      )}

      {/* Search & Filter Bar */}
      <div className="flex flex-wrap items-center gap-3 rounded-3xl bg-surface p-4 shadow-sm ring-1 ring-line">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            navigateWith({ q: searchTerm });
          }}
          className="flex min-w-[220px] flex-1 items-center gap-2"
        >
          <input
            type="search"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder={`Search dishes in ${restaurant.name}…`}
            className="h-10 flex-1 rounded-xl bg-surface px-3.5 text-sm text-fg ring-1 ring-line-strong outline-none focus:ring-2 focus:ring-plum-300"
          />
          <button
            type="submit"
            className="h-10 rounded-xl bg-fill px-3.5 text-xs font-semibold text-fg transition hover:bg-line"
          >
            Search
          </button>
        </form>

        <select
          aria-label="Filter by category"
          value={filters.categoryId}
          onChange={(e) => navigateWith({ categoryId: e.target.value })}
          className="h-10 rounded-xl bg-surface px-3 text-sm text-fg ring-1 ring-line-strong outline-none focus:ring-2 focus:ring-plum-300"
        >
          <option value="">All categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name} ({c.item_count})
            </option>
          ))}
          <option value="uncategorized">Uncategorized</option>
        </select>

        <div role="tablist" aria-label="Filter by availability" className="inline-flex rounded-xl bg-fill p-1">
          {AVAILABILITY_FILTERS.map((f) => {
            const active = filters.availability === f.id;
            return (
              <button
                key={f.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => navigateWith({ availability: f.id })}
                className={clsx(
                  "rounded-lg px-3 py-1.5 text-xs font-semibold transition",
                  active ? "bg-surface text-fg shadow-xs" : "text-fg-subtle hover:text-fg",
                )}
              >
                {f.label}
              </button>
            );
          })}
        </div>

        {hasFilters && (
          <button
            type="button"
            onClick={() => {
              setSearchTerm("");
              navigateWith({ q: "", categoryId: "", availability: "all" });
            }}
            className="rounded-xl px-3 py-2 text-xs font-semibold text-accent hover:bg-fill"
          >
            Clear filters
          </button>
        )}
      </div>

      {/* Dish Table */}
      {items.length === 0 ? (
        <div className={clsx(card, "flex flex-col items-center justify-center gap-3 py-14 text-center")}>
          <p className="text-base font-bold text-fg">
            {hasFilters ? "No matching dishes" : `No dishes in ${restaurant.name} yet`}
          </p>
          <p className="max-w-md text-sm text-fg-subtle">
            {hasFilters
              ? "Try clearing your search or switching category filters."
              : "Add your first signature dish with a photo, pricing, ingredients, and optional extras."}
          </p>
          {hasFilters ? (
            <button
              type="button"
              onClick={() => {
                setSearchTerm("");
                navigateWith({ q: "", categoryId: "", availability: "all" });
              }}
              className="rounded-full bg-fill px-4 py-2 text-sm font-semibold text-fg transition hover:bg-line"
            >
              Reset filters
            </button>
          ) : (
            <button
              type="button"
              onClick={openNewDish}
              className="rounded-full bg-plum-500 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-plum-700"
            >
              + Add first dish
            </button>
          )}
        </div>
      ) : (
        <div className={clsx(card, "overflow-x-auto p-0")}>
          <table className="w-full text-left text-sm">
            <thead className="border-b border-line text-fg-subtle">
              <tr>
                <th className="px-6 py-3 font-semibold">
                  Dish ({totalFiltered})
                </th>
                <th className="px-6 py-3 font-semibold">Price</th>
                <th className="px-6 py-3 font-semibold">Availability</th>
                <th className="px-6 py-3 text-right font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {items.map((item) => (
                <MenuItemRow
                  key={`${item.id}:${item.price_kobo}:${item.is_available}:${item.image_url ?? ""}`}
                  item={item}
                  restaurantSlug={restaurant.slug}
                  currency={restaurant.currency}
                  onEdit={openEditDish}
                />
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Dish Create / Edit Drawer */}
      {drawerOpen && (
        <DishEditorDrawer
          key={editingItem ? `edit-${editingItem.id}` : `new-${restaurant.id}`}
          restaurantId={restaurant.id}
          restaurantSlug={restaurant.slug}
          currency={restaurant.currency}
          categories={categories}
          initialItem={editingItem}
          onClose={() => {
            setDrawerOpen(false);
            setEditingItem(null);
          }}
        />
      )}
    </div>
  );
}

