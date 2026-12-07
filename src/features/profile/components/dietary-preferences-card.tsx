"use client";

import { clsx } from "clsx";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { FormMessage } from "@/components/ui/field";
import { updateDietaryPreferences } from "@/features/dietary/actions";
import {
  ALLERGEN_OPTIONS,
  DIETARY_OPTIONS,
  type AllergenId,
  type DietaryId,
} from "@/features/dietary/constants";
import { dietaryStore } from "@/features/dietary/store";

const SAVE_TIMEOUT_MS = 10_000;

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("timeout")), ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      },
    );
  });
}

function sameSet(a: readonly string[], b: readonly string[]) {
  if (a.length !== b.length) return false;
  const setA = new Set(a);
  return b.every((item) => setA.has(item));
}

export function DietaryPreferencesCard({
  initialAllergens,
  initialDietaryTags,
}: {
  initialAllergens: AllergenId[];
  initialDietaryTags: DietaryId[];
}) {
  const [savedAllergens, setSavedAllergens] = useState<AllergenId[]>(initialAllergens);
  const [savedDietary, setSavedDietary] = useState<DietaryId[]>(initialDietaryTags);
  const [allergens, setAllergens] = useState<AllergenId[]>(initialAllergens);
  const [dietaryTags, setDietaryTags] = useState<DietaryId[]>(initialDietaryTags);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const isDirty = useMemo(
    () => !sameSet(allergens, savedAllergens) || !sameSet(dietaryTags, savedDietary),
    [allergens, savedAllergens, dietaryTags, savedDietary],
  );

  function toggleAllergen(id: AllergenId) {
    setError(null);
    setSavedNotice(null);
    setAllergens((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  function toggleDietary(id: DietaryId) {
    setError(null);
    setSavedNotice(null);
    setDietaryTags((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  async function handleSave() {
    if (saving) return;
    setError(null);
    setSavedNotice(null);

    if (typeof navigator !== "undefined" && navigator.onLine === false) {
      setError("You're offline. Reconnect to save your dietary profile.");
      return;
    }

    setSaving(true);
    try {
      const res = await withTimeout(
        updateDietaryPreferences({ allergens, dietaryTags }),
        SAVE_TIMEOUT_MS,
      );
      setSaving(false);

      if (!res.ok) {
        setError(res.error);
        return;
      }

      setAllergens(res.allergens);
      setDietaryTags(res.dietaryTags);
      setSavedAllergens(res.allergens);
      setSavedDietary(res.dietaryTags);
      dietaryStore.setLocal(res.allergens, res.dietaryTags);
      setSavedNotice("Dietary guardrails saved across menus and Smart Assistant.");
    } catch (err) {
      setSaving(false);
      const isTimeout = err instanceof Error && err.message === "timeout";
      setError(
        isTimeout
          ? "Saving timed out. Please try again."
          : typeof navigator !== "undefined" && navigator.onLine === false
            ? "You're offline. Reconnect and try again."
            : "Network error while saving preferences. Please try again.",
      );
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <div className="mb-3 flex items-baseline justify-between gap-2">
          <h3 className="text-sm font-bold tracking-wide text-fg-muted uppercase">Allergens to avoid</h3>
          <span className="text-xs text-fg-subtle">{allergens.length} selected</span>
        </div>
        <div className="flex flex-wrap gap-2.5">
          {ALLERGEN_OPTIONS.map((item) => {
            const active = allergens.includes(item.id);
            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={active}
                onClick={() => toggleAllergen(item.id)}
                className={clsx(
                  "inline-flex items-center gap-2 rounded-2xl border px-3.5 py-2 text-sm font-semibold transition",
                  active
                    ? "border-red-500 bg-red-50 text-red-700 ring-1 ring-red-500/40 dark:border-red-500/70 dark:bg-red-950/50 dark:text-red-200"
                    : "border-line bg-surface text-fg-muted hover:border-line-strong hover:text-fg",
                )}
              >
                <span aria-hidden>{item.emoji}</span>
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <div className="mb-3 flex items-baseline justify-between gap-2">
          <h3 className="text-sm font-bold tracking-wide text-fg-muted uppercase">Dietary preferences</h3>
          <span className="text-xs text-fg-subtle">{dietaryTags.length} selected</span>
        </div>
        <div className="grid gap-2.5 sm:grid-cols-2">
          {DIETARY_OPTIONS.map((item) => {
            const active = dietaryTags.includes(item.id);
            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={active}
                onClick={() => toggleDietary(item.id)}
                className={clsx(
                  "flex items-start gap-3 rounded-2xl border p-3.5 text-left transition",
                  active
                    ? "border-plum-500 bg-accent-soft/60 ring-1 ring-plum-500"
                    : "border-line bg-surface hover:border-line-strong",
                )}
              >
                <span className="mt-0.5 text-xl" aria-hidden>{item.emoji}</span>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-fg">{item.label}</p>
                  <p className="text-xs text-fg-subtle">{item.description}</p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {error && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-800 dark:bg-red-950/40 dark:text-red-200">
          <span>{error}</span>
          <button type="button" onClick={handleSave} className="font-bold underline underline-offset-2">
            Retry
          </button>
        </div>
      )}

      {savedNotice && <FormMessage tone="success">{savedNotice}</FormMessage>}

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
        {(allergens.length > 0 || dietaryTags.length > 0) ? (
          <button
            type="button"
            disabled={saving}
            onClick={() => {
              setError(null);
              setSavedNotice(null);
              setAllergens([]);
              setDietaryTags([]);
            }}
            className="text-sm font-semibold text-fg-subtle transition hover:text-fg"
          >
            Clear all selections
          </button>
        ) : (
          <span className="text-xs text-fg-subtle">No restrictions saved yet.</span>
        )}

        <Button
          type="button"
          disabled={saving || (!isDirty && !error)}
          onClick={handleSave}
        >
          {saving ? "Saving…" : "Save guardrails"}
        </Button>
      </div>
    </div>
  );
}

