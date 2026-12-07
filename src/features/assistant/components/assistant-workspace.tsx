"use client";

import { clsx } from "clsx";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { CookingLoader } from "@/components/ui/cooking-loader";
import { FormMessage } from "@/components/ui/field";
import { Pagination } from "@/components/ui/pagination";
import { buildPageHref } from "@/lib/pagination";
import { deleteRecommendation, generateRecommendation } from "../actions";
import type { AssistantRestaurantOption, SavedRecommendation } from "../data";
import {
  BUDGET_OPTIONS,
  MOOD_OPTIONS,
  PARTY_OPTIONS,
  PREFERENCE_OPTIONS,
  type BudgetId,
  type PartyId,
} from "../schemas";
import { RecommendationDishes } from "./recommendation-dishes";

const dateFmt = new Intl.DateTimeFormat("en-NG", { dateStyle: "medium", timeStyle: "short" });

const BUDGET_LABEL = new Map<string, string>(BUDGET_OPTIONS.map((b) => [b.id, b.description]));
const PARTY_LABEL = new Map<string, string>(PARTY_OPTIONS.map((p) => [p.id, p.label]));

type Props = {
  restaurants: AssistantRestaurantOption[];
  history: SavedRecommendation[];
  historyTotal: number;
  historyPage: number;
  historyTotalPages: number;
  historyPageSize: number;
  initialTab?: "wizard" | "history";
};

export function AssistantWorkspace({
  restaurants,
  history,
  historyTotal,
  historyPage,
  historyTotalPages,
  historyPageSize,
  initialTab = "wizard",
}: Props) {
  const [tab, setTab] = useState<"wizard" | "history">(initialTab);
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);

  const [moods, setMoods] = useState<string[]>([]);
  const [budget, setBudget] = useState<BudgetId | null>(null);
  const [partySize, setPartySize] = useState<PartyId | null>(null);
  const [preferences, setPreferences] = useState<string[]>([]);
  const [restaurantId, setRestaurantId] = useState<string>("");

  const [result, setResult] = useState<SavedRecommendation | null>(null);
  const [error, setError] = useState<string>();
  const [generating, startGenerate] = useTransition();

  const [expandedId, setExpandedId] = useState<string | null>(history[0]?.id ?? null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [historyError, setHistoryError] = useState<string>();
  const [deleting, startDelete] = useTransition();

  function toggleMood(id: string) {
    setError(undefined);
    setMoods((prev) => {
      if (prev.includes(id)) return prev.filter((m) => m !== id);
      if (prev.length >= 4) return prev;
      return [...prev, id];
    });
  }

  function togglePreference(id: string) {
    setError(undefined);
    setPreferences((prev) => {
      if (prev.includes(id)) return prev.filter((p) => p !== id);
      if (prev.length >= 6) return prev;
      return [...prev, id];
    });
  }

  function handleGenerate() {
    if (moods.length === 0 || !budget || !partySize) return;
    setError(undefined);

    startGenerate(async () => {
      const res = await generateRecommendation({
        moods,
        budget,
        partySize,
        preferences,
        restaurantId: restaurantId || undefined,
      });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setResult(res.recommendation);
      setExpandedId(res.recommendation.id);
    });
  }

  function resetWizard() {
    setResult(null);
    setError(undefined);
    setStep(1);
    setMoods([]);
    setBudget(null);
    setPartySize(null);
    setPreferences([]);
    setRestaurantId("");
  }

  function handleDeleteHistory(id: string) {
    setHistoryError(undefined);
    setDeletingId(id);
    startDelete(async () => {
      const res = await deleteRecommendation(id);
      setDeletingId(null);
      setConfirmDeleteId(null);
      if (!res.ok) {
        setHistoryError(res.error);
        return;
      }
      if (result?.id === id) setResult(null);
    });
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Smart Assistant views">
        <button
          type="button"
          role="tab"
          aria-selected={tab === "wizard"}
          onClick={() => setTab("wizard")}
          className={clsx(
            "rounded-full px-5 py-2.5 text-sm font-semibold transition",
            tab === "wizard"
              ? "bg-plum-500 text-white shadow-sm"
              : "bg-surface text-fg-muted ring-1 ring-line hover:text-fg",
          )}
        >
          New picks
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "history"}
          onClick={() => setTab("history")}
          className={clsx(
            "rounded-full px-5 py-2.5 text-sm font-semibold transition",
            tab === "history"
              ? "bg-plum-500 text-white shadow-sm"
              : "bg-surface text-fg-muted ring-1 ring-line hover:text-fg",
          )}
        >
          Saved history ({historyTotal})
        </button>
      </div>

      {tab === "wizard" ? (
        generating ? (
          <section className="rounded-3xl bg-surface p-8 text-center shadow-sm ring-1 ring-line">
            <CookingLoader size={190} label="Finding dishes that fit your mood…" />
          </section>
        ) : result ? (
          <div className="flex flex-col gap-6">
            <section className="rounded-3xl bg-gradient-to-br from-plum-500 to-plum-700 p-6 text-white shadow-lg sm:p-8">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="max-w-2xl">
                  <p className="text-xs font-bold tracking-[0.14em] text-plum-100 uppercase">Your menu picks</p>
                  <p className="mt-2 font-display text-xl font-bold leading-snug sm:text-2xl">
                    {result.reasoning}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2 text-xs font-semibold text-white/90">
                    {result.moods.map((m) => (
                      <span key={m} className="rounded-full bg-white/15 px-3 py-1">
                        {m}
                      </span>
                    ))}
                    <span className="rounded-full bg-white/15 px-3 py-1">
                      {BUDGET_LABEL.get(result.budget) ?? result.budget}
                    </span>
                    <span className="rounded-full bg-white/15 px-3 py-1">
                      {PARTY_LABEL.get(result.partySize) ?? result.partySize}
                    </span>
                  </div>
                </div>
                <Button
                  type="button"
                  variant="secondary"
                  onClick={resetWizard}
                  className="h-10 border-white/25 bg-white text-sm text-plum-700 hover:bg-brand-50"
                >
                  Start over
                </Button>
              </div>
            </section>

            <RecommendationDishes dishes={result.dishes} />
          </div>
        ) : (
          <section className="rounded-3xl bg-surface p-6 shadow-sm ring-1 ring-line sm:p-8">
            <div className="mb-6 flex items-center justify-between gap-4">
              <div>
                <p className="text-xs font-bold tracking-[0.14em] text-fg-subtle uppercase">Step {step} of 4</p>
                <h2 className="mt-1 font-display text-2xl font-bold text-fg">
                  {step === 1 && "How are you feeling right now?"}
                  {step === 2 && "What's your budget per dish?"}
                  {step === 3 && "Who are you ordering for?"}
                  {step === 4 && "Any cravings or kitchen preference?"}
                </h2>
                <p className="mt-1 text-sm text-fg-muted">
                  {step === 1 && "Pick 1 to 4 moods so we match the right energy."}
                  {step === 2 && "Choose a price comfort zone in naira."}
                  {step === 3 && "Helps us balance portion sizes and sharing plates."}
                  {step === 4 && "Optional — pick up to 6 tags or narrow to one kitchen."}
                </p>
              </div>
              <div className="hidden gap-1.5 sm:flex" aria-hidden>
                {[1, 2, 3, 4].map((s) => (
                  <span
                    key={s}
                    className={clsx(
                      "h-2 w-8 rounded-full transition-colors",
                      s <= step ? "bg-brand-500" : "bg-fill",
                    )}
                  />
                ))}
              </div>
            </div>

            {error && (
              <div className="mb-5">
                <FormMessage>{error}</FormMessage>
              </div>
            )}

            {step === 1 && (
              <div className="flex flex-wrap gap-3">
                {MOOD_OPTIONS.map((m) => {
                  const selected = moods.includes(m.id);
                  const disabled = !selected && moods.length >= 4;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      aria-pressed={selected}
                      disabled={disabled}
                      onClick={() => toggleMood(m.id)}
                      className={clsx(
                        "flex items-center gap-2 rounded-2xl border px-4 py-3 text-sm font-semibold transition",
                        selected
                          ? "border-brand-500 bg-brand-50 text-brand-600 ring-1 ring-brand-500 dark:bg-brand-500/15 dark:text-brand-400"
                          : "border-line bg-surface text-fg-muted hover:border-line-strong hover:text-fg disabled:opacity-45",
                      )}
                    >
                      <span className="text-lg">{m.emoji}</span>
                      <span>{m.label}</span>
                    </button>
                  );
                })}
              </div>
            )}

            {step === 2 && (
              <div className="grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Budget">
                {BUDGET_OPTIONS.map((b) => {
                  const selected = budget === b.id;
                  return (
                    <button
                      key={b.id}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => setBudget(b.id)}
                      className={clsx(
                        "flex items-center gap-4 rounded-2xl border p-4 text-left transition",
                        selected
                          ? "border-plum-500 bg-accent-soft/50 ring-1 ring-plum-500 dark:bg-accent-soft/40"
                          : "border-line bg-surface hover:border-line-strong",
                      )}
                    >
                      <span className="text-3xl">{b.emoji}</span>
                      <div>
                        <p className="font-semibold text-fg">{b.label}</p>
                        <p className="text-sm text-fg-muted">{b.description}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            {step === 3 && (
              <div className="grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Party size">
                {PARTY_OPTIONS.map((p) => {
                  const selected = partySize === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => setPartySize(p.id)}
                      className={clsx(
                        "flex items-center gap-4 rounded-2xl border p-4 text-left transition",
                        selected
                          ? "border-plum-500 bg-accent-soft/50 ring-1 ring-plum-500 dark:bg-accent-soft/40"
                          : "border-line bg-surface hover:border-line-strong",
                      )}
                    >
                      <span className="text-3xl">{p.emoji}</span>
                      <div>
                        <p className="font-semibold text-fg">{p.label}</p>
                        <p className="text-sm text-fg-muted">{p.description}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            {step === 4 && (
              <div className="flex flex-col gap-6">
                <div className="flex flex-wrap gap-2.5">
                  {PREFERENCE_OPTIONS.map((p) => {
                    const selected = preferences.includes(p.id);
                    const disabled = !selected && preferences.length >= 6;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        aria-pressed={selected}
                        disabled={disabled}
                        onClick={() => togglePreference(p.id)}
                        className={clsx(
                          "flex items-center gap-2 rounded-2xl border px-3.5 py-2.5 text-sm font-semibold transition",
                          selected
                            ? "border-brand-500 bg-brand-50 text-brand-600 ring-1 ring-brand-500 dark:bg-brand-500/15 dark:text-brand-400"
                            : "border-line bg-surface text-fg-muted hover:border-line-strong hover:text-fg disabled:opacity-45",
                        )}
                      >
                        <span>{p.emoji}</span>
                        <span>{p.label}</span>
                      </button>
                    );
                  })}
                </div>

                <label className="flex max-w-sm flex-col gap-1.5">
                  <span className="text-sm font-semibold text-fg-muted">Kitchen (optional)</span>
                  <select
                    value={restaurantId}
                    onChange={(e) => setRestaurantId(e.target.value)}
                    className="h-12 rounded-xl border border-line-strong bg-surface px-4 text-sm text-fg outline-none focus:border-plum-500 focus:ring-2 focus:ring-plum-100 dark:focus:ring-plum-700"
                  >
                    <option value="">All kitchens</option>
                    {restaurants.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.name}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            )}

            <div className="mt-8 flex items-center justify-between gap-3 border-t border-line pt-5">
              {step > 1 ? (
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setStep((s) => (s > 1 ? ((s - 1) as 1 | 2 | 3 | 4) : s))}
                >
                  ← Back
                </Button>
              ) : (
                <span />
              )}

              {step < 4 ? (
                <Button
                  type="button"
                  disabled={
                    (step === 1 && moods.length === 0) ||
                    (step === 2 && !budget) ||
                    (step === 3 && !partySize)
                  }
                  onClick={() => setStep((s) => (s < 4 ? ((s + 1) as 1 | 2 | 3 | 4) : s))}
                >
                  Continue →
                </Button>
              ) : (
                <Button type="button" onClick={handleGenerate}>
                  Get recommendations
                </Button>
              )}
            </div>
          </section>
        )
      ) : (
        <div className="flex flex-col gap-4">
          <FormMessage>{historyError}</FormMessage>

          {history.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-line-strong bg-surface p-10 text-center">
              <p className="font-display text-lg font-bold text-fg">No saved picks yet</p>
              <p className="mt-1 text-sm text-fg-subtle">
                Tell the assistant how you feel and we&apos;ll save your recommendations here.
              </p>
              <Button type="button" onClick={() => setTab("wizard")} className="mt-5">
                Ask the assistant
              </Button>
            </div>
          ) : (
            history.map((item) => {
              const isOpen = expandedId === item.id;
              const isConfirming = confirmDeleteId === item.id;
              const isRowBusy = deleting && deletingId === item.id;

              return (
                <article key={item.id} className="rounded-3xl bg-surface p-6 shadow-sm ring-1 ring-line">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="min-w-0 flex-1">
                      <p className="text-xs text-fg-subtle">
                        {dateFmt.format(new Date(item.createdAt))}
                        {item.restaurantName ? ` · ${item.restaurantName}` : ""}
                      </p>
                      <p className="mt-1 font-medium text-fg">{item.reasoning || "Recommended dishes"}</p>
                      <div className="mt-2.5 flex flex-wrap gap-1.5 text-xs font-semibold text-fg-muted">
                        {item.moods.map((m) => (
                          <span key={m} className="rounded-full bg-fill px-2.5 py-1">
                            {m}
                          </span>
                        ))}
                        <span className="rounded-full bg-fill px-2.5 py-1">
                          {BUDGET_LABEL.get(item.budget) ?? item.budget}
                        </span>
                        <span className="rounded-full bg-fill px-2.5 py-1">
                          {PARTY_LABEL.get(item.partySize) ?? item.partySize}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setExpandedId(isOpen ? null : item.id)}
                        className="rounded-xl bg-fill px-3.5 py-1.5 text-xs font-semibold text-fg transition hover:bg-hover"
                      >
                        {isOpen ? "Hide dishes" : `Show dishes (${item.dishes.length})`}
                      </button>

                      {isConfirming ? (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={deleting}
                            onClick={() => handleDeleteHistory(item.id)}
                            className="rounded-xl bg-red-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-red-700 disabled:opacity-50"
                          >
                            {isRowBusy ? "Deleting…" : "Confirm delete"}
                          </button>
                          <button
                            type="button"
                            disabled={deleting}
                            onClick={() => setConfirmDeleteId(null)}
                            className="rounded-xl px-2.5 py-1.5 text-xs font-semibold text-fg-muted hover:bg-hover"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          disabled={deleting}
                          onClick={() => setConfirmDeleteId(item.id)}
                          className="rounded-xl px-3 py-1.5 text-xs font-semibold text-red-600 transition hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/30"
                        >
                          Delete
                        </button>
                      )}
                    </div>
                  </div>

                  {isOpen && (
                    <div className="mt-5 border-t border-line pt-5">
                      <RecommendationDishes dishes={item.dishes} />
                    </div>
                  )}
                </article>
              );
            })
          )}
          <Pagination
            page={historyPage}
            totalPages={historyTotalPages}
            totalItems={historyTotal}
            pageSize={historyPageSize}
            itemLabel="pick"
            hrefForPage={(nextPage) =>
              buildPageHref("/assistant", { tab: "history", page: nextPage })
            }
          />
        </div>
      )}
    </div>
  );
}

