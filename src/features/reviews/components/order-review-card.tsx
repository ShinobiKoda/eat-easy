"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { submitDishReview } from "../actions";
import { StarRatingInput } from "./star-rating";

type DishToReview = {
  menuItemId: string;
  name: string;
  existing?: { id: string; rating: number; comment: string | null };
};

export function OrderReviewCard({ items }: { items: DishToReview[] }) {
  const uniqueItems = items.filter(
    (item, idx, arr) => arr.findIndex((x) => x.menuItemId === item.menuItemId) === idx,
  );
  if (uniqueItems.length === 0) return null;

  return (
    <section className="rounded-3xl bg-surface p-6 shadow-sm ring-1 ring-line">
      <div className="mb-4">
        <p className="text-xs font-bold tracking-[0.14em] text-accent uppercase">How was your meal?</p>
        <h2 className="font-display text-xl font-bold text-fg">Rate the dishes in this order</h2>
      </div>
      <div className="flex flex-col gap-4 divide-y divide-line">
        {uniqueItems.map((item) => (
          <OrderDishReviewRow key={item.menuItemId} item={item} />
        ))}
      </div>
    </section>
  );
}

function OrderDishReviewRow({ item }: { item: DishToReview }) {
  const [rating, setRating] = useState<number>(item.existing?.rating ?? 5);
  const [comment, setComment] = useState<string>(item.existing?.comment ?? "");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(Boolean(item.existing));
  const [error, setError] = useState<string | null>(null);

  async function handleSave() {
    if (saving) return;
    setError(null);
    if (typeof navigator !== "undefined" && navigator.onLine === false) {
      setError("You're offline. Reconnect to save your rating.");
      return;
    }

    setSaving(true);
    try {
      const res = await submitDishReview({ menuItemId: item.menuItemId, rating, comment });
      setSaving(false);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setSaved(true);
    } catch {
      setSaving(false);
      setError("Network error while saving rating. Please try again.");
    }
  }

  return (
    <div className="flex flex-col gap-3 pt-4 first:pt-0">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-semibold text-fg">{item.name}</p>
        <StarRatingInput
          value={rating}
          onChange={(r) => {
            setRating(r);
            setSaved(false);
          }}
          disabled={saving}
        />
      </div>

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <input
          type="text"
          maxLength={400}
          value={comment}
          onChange={(e) => {
            setComment(e.target.value);
            setSaved(false);
          }}
          placeholder="Add a quick note (optional)…"
          className="h-10 flex-1 rounded-xl border border-line-strong bg-canvas px-3 text-sm text-fg outline-none focus:border-plum-500"
        />
        <Button type="button" disabled={saving} onClick={handleSave} className="h-10 px-4 text-xs">
          {saving ? "Saving…" : saved ? "Saved ✓" : "Submit rating"}
        </Button>
      </div>

      {error && <p className="text-xs font-medium text-red-600 dark:text-red-400">{error}</p>}
    </div>
  );
}

