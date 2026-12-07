"use client";

import { clsx } from "clsx";
import Link from "next/link";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { CookingLoader } from "@/components/ui/cooking-loader";
import { FormMessage } from "@/components/ui/field";
import { Pagination } from "@/components/ui/pagination";
import {
  ALLERGEN_OPTIONS,
  DIETARY_OPTIONS,
  type AllergenId,
  type DietaryId,
} from "@/features/dietary/constants";
import { buildPageHref } from "@/lib/pagination";
import { deleteRecommendation, generateRecommendation } from "../actions";
import { COMBO_BUDGET_OPTIONS } from "../combo";
import type { AssistantRestaurantOption, SavedRecommendation } from "../data";
import {
  BUDGET_OPTIONS,
  MOOD_OPTIONS,
  PARTY_OPTIONS,
  PREFERENCE_OPTIONS,
  type AssistantMode,
  type BudgetId,
  type PartyId,
} from "../schemas";
import { RecommendationDishes } from "./recommendation-dishes";

const dateFmt = new Intl.DateTimeFormat("en-NG", { dateStyle: "medium", timeStyle: "short" });
const GENERATE_TIMEOUT_MS = 20_000;

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("timeout")), ms);
    promise.then(
      (v) => {
        clearTimeout(timer);
        resolve(v);
      },
      (e) => {
        clearTimeout(timer);
        reject(e);
      },
    );
  });
}

const BUDGET_LABEL = new Map<string, string>([
  ...BUDGET_OPTIONS.map((b) => [b.id, b.description] as const),
  ...COMBO_BUDGET_OPTIONS.map((b) => [b.id, b.description] as const),
]);
const PARTY_LABEL = new Map<string, string>(PARTY_OPTIONS.map((p) => [p.id, p.label]));
const ALLERGEN_LABEL = new Map(ALLERGEN_OPTIONS.map((a) => [a.id, `${a.emoji} ${a.label}`]));
const DIETARY_LABEL = new Map(DIETARY_OPTIONS.map((d) => [d.id, `${d.emoji} ${d.label}`]));

type Props = {
  restaurants: AssistantRestaurantOption[];
  isGuest: boolean;
  guestTrialUsed: boolean;
  history: SavedRecommendation[];
  historyTotal: number;
  historyPage: number;
  historyTotalPages: number;
  historyPageSize: number;
  allergens: AllergenId[];
  dietaryTags: DietaryId[];
  initialTab?: "wizard" | "history";
};

export function AssistantWorkspace({
  restaurants,
  isGuest,
  guestTrialUsed,
  history,
  historyTotal,
  historyPage,
  historyTotalPages,
  historyPageSize,
  allergens,
  dietaryTags,
  initialTab = "wizard",
}: Props) {
  const [tab, setTab] = useState<"wizard" | "history">(isGuest ? "wizard" : initialTab);
  const [trialUsed, setTrialUsed] = useState(guestTrialUsed);
  const [mode, setMode] = useState<AssistantMode>("picks");
  const [applyAllergens, setApplyAllergens] = useState(true);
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

    if (typeof navigator !== "undefined" && navigator.onLine === false) {
      setError("You're offline. Reconnect and try again.");
      return;
    }

    startGenerate(async () => {
      try {
        const res = await withTimeout(
          generateRecommendation({
            mode,
            applyAllergens,
            moods,
            budget,
            partySize,
            preferences,
            restaurantId: restaurantId || undefined,
          }),
          GENERATE_TIMEOUT_MS,
        );
        if (!res.ok) {
          if (res.code === "guest_limit_reached") setTrialUsed(true);
          setError(res.error);
          return;
        }
        if (res.isGuestTrial) setTrialUsed(true);
        setResult(res.recommendation);
        setExpandedId(res.recommendation.id);
      } catch (err) {
        const isTimeout = err instanceof Error && err.message === "timeout";
        setError(
          isTimeout
            ? "Assistant took too long to respond. Please retry."
            : typeof navigator !== "undefined" && navigator.onLine === false
              ? "You're offline. Reconnect and retry."
              : "Network error while building your picks. Please retry.",
        );
      }
    });
  }

  function switchMode(nextMode: AssistantMode) {
    if (nextMode === mode) return;
    setMode(nextMode);
    setBudget(null);
    setError(undefined);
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
    if (typeof navigator !== "undefined" && navigator.onLine === false) {
      setHistoryError("You're offline. Reconnect to delete saved picks.");
      return;
    }

    setDeletingId(id);
    startDelete(async () => {
      try {
        const res = await withTimeout(deleteRecommendation(id), 10_000);
        setDeletingId(null);
        setConfirmDeleteId(null);
        if (!res.ok) {
          setHistoryError(res.error);
          return;
        }
        if (result?.id === id) setResult(null);
      } catch {
        setDeletingId(null);
        setConfirmDeleteId(null);
        setHistoryError("Network error while deleting. Please try again.");
      }
    });
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {!isGuest ? (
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
        ) : (
          <div className="flex flex-wrap items-center gap-2.5">
            <span
              className={clsx(
                "rounded-full px-3.5 py-1.5 text-xs font-bold",
                trialUsed
                  ? "bg-amber-500/10 text-amber-700 ring-1 ring-amber-500/20 dark:text-amber-300"
                  : "bg-emerald-500/10 text-emerald-700 ring-1 ring-emerald-500/20 dark:text-emerald-300",
              )}
            >
              {trialUsed ? "Free AI trial used" : "1 free AI try remaining"}
            </span>
            <span className="text-xs text-fg-muted">
              <Link href="/signup?next=/assistant" className="font-semibold text-accent hover:underline">
                Create a free account
              </Link>{" "}
              for unlimited picks, allergy screening &amp; saved history.
            </span>
          </div>
        )}
      </div>

      {tab === "wizard" ? (
        generating ? (
          <section className="rounded-3xl bg-surface p-8 text-center shadow-sm ring-1 ring-line">
            <CookingLoader
              size={190}
              label={
                mode === "combo"
                  ? "Putting together a balanced full meal combo…"
                  : "Finding dishes that fit your mood…"
              }
            />
          </section>
        ) : result ? (
          <div className="flex flex-col gap-6">
            <section className="rounded-3xl bg-gradient-to-br from-plum-500 to-plum-700 p-6 text-white shadow-lg sm:p-8">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="max-w-2xl">
                  <p className="text-xs font-bold tracking-[0.14em] text-plum-100 uppercase">
                    {result.mode === "combo" ? "Your full meal combo" : "Your menu picks"}
                  </p>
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
                {!isGuest && (
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={resetWizard}
                    className="h-10 border-white/25 bg-white text-sm text-plum-700 hover:bg-brand-50"
                  >
                    Start over
                  </Button>
                )}
              </div>
            </section>

            {isGuest && (
              <section className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-dashed border-plum-300 bg-accent-soft/50 p-5">
                <div>
                  <p className="font-display text-base font-bold text-fg">
                    Want another AI round tailored to your allergies &amp; saved favorites?
                  </p>
                  <p className="mt-0.5 text-sm text-fg-muted">
                    You just used your 1 free guest trial. Add these dishes to your cart or create a free account to keep exploring.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Link
                    href="/signup?next=/assistant"
                    className="inline-flex h-10 items-center rounded-xl bg-gradient-to-r from-brand-400 to-brand-500 px-4 text-xs font-semibold text-white shadow-xs transition hover:brightness-105"
                  >
                    Create free account
                  </Link>
                  <Link
                    href="/login?next=/assistant"
                    className="inline-flex h-10 items-center rounded-xl bg-surface px-4 text-xs font-semibold text-fg ring-1 ring-line transition hover:bg-hover"
                  >
                    Log in
                  </Link>
                </div>
              </section>
            )}

            <RecommendationDishes dishes={result.dishes} mode={result.mode} />
          </div>
        ) : isGuest && trialUsed ? (
          <section className="rounded-3xl bg-surface p-8 text-center shadow-sm ring-1 ring-line sm:p-10">
            <p className="text-xs font-bold tracking-[0.14em] text-accent uppercase">Free AI trial used</p>
            <h2 className="mt-2 font-display text-2xl font-bold text-fg">
              Sign up to unlock unlimited AI picks &amp; combos
            </h2>
            <p className="mx-auto mt-2 max-w-lg text-sm text-fg-muted">
              Guest visitors get 1 free Smart Assistant session. Create a free account for unlimited recommendations, automatic allergy filtering, and saved recommendation history.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/signup?next=/assistant"
                className="inline-flex h-11 items-center rounded-2xl bg-gradient-to-r from-brand-400 to-brand-500 px-6 text-sm font-semibold text-white shadow-sm transition hover:brightness-105"
              >
                Create free account
              </Link>
              <Link
                href="/login?next=/assistant"
                className="inline-flex h-11 items-center rounded-2xl bg-fill px-5 text-sm font-semibold text-fg transition hover:bg-hover"
              >
                Log in
              </Link>
              <Link
                href="/restaurants"
                className="inline-flex h-11 items-center rounded-2xl px-4 text-sm font-semibold text-accent hover:underline"
              >
                Browse restaurants →
              </Link>
            </div>
          </section>
        ) : (
          <section className="rounded-3xl bg-surface p-6 shadow-sm ring-1 ring-line sm:p-8">
            <div className="mb-6 grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Assistant mode">
              <button
                type="button"
                role="radio"
                aria-checked={mode === "picks"}
                onClick={() => switchMode("picks")}
                className={clsx(
                  "flex items-center gap-3 rounded-2xl border p-3.5 text-left transition",
                  mode === "picks"
                    ? "border-plum-500 bg-accent-soft/60 ring-1 ring-plum-500"
                    : "border-line bg-surface hover:border-line-strong",
                )}
              >
                <span className="text-2xl" aria-hidden>🍽️</span>
                <div>
                  <p className="text-sm font-bold text-fg">Dish picks</p>
                  <p className="text-xs text-fg-muted">4–6 top dishes across kitchens matching your craving</p>
                </div>
              </button>
              <button
                type="button"
                role="radio"
                aria-checked={mode === "combo"}
                onClick={() => switchMode("combo")}
                className={clsx(
                  "flex items-center gap-3 rounded-2xl border p-3.5 text-left transition",
                  mode === "combo"
                    ? "border-brand-500 bg-brand-50/70 ring-1 ring-brand-500 dark:bg-brand-500/15"
                    : "border-line bg-surface hover:border-line-strong",
                )}
              >
                <span className="text-2xl" aria-hidden>🍱</span>
                <div>
                  <p className="text-sm font-bold text-fg">Build a full meal combo</p>
                  <p className="text-xs text-fg-muted">Main + side + sweet from one kitchen with 1-tap cart add</p>
                </div>
              </button>
            </div>

            {(allergens.length > 0 || dietaryTags.length > 0) && (
              <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-fill/70 px-4 py-3 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold text-fg">Guardrails active:</span>
                  {allergens.map((a) => (
                    <span
                      key={a}
                      className="rounded-full bg-red-50 px-2.5 py-0.5 font-semibold text-red-700 ring-1 ring-red-200 dark:bg-red-950/40 dark:text-red-300 dark:ring-red-800"
                    >
                      No {ALLERGEN_LABEL.get(a) ?? a}
                    </span>
                  ))}
                  {dietaryTags.map((d) => (
                    <span key={d} className="rounded-full bg-accent-soft px-2.5 py-0.5 font-semibold text-accent">
                      {DIETARY_LABEL.get(d) ?? d}
                    </span>
                  ))}
                </div>
                <div className="flex items-center gap-4">
                  {allergens.length > 0 && (
                    <label className="inline-flex cursor-pointer items-center gap-1.5 font-semibold text-fg">
                      <input
                        type="checkbox"
                        checked={applyAllergens}
                        onChange={(e) => setApplyAllergens(e.target.checked)}
                        className="size-4 accent-plum-500"
                      />
                      <span>Exclude allergens</span>
                    </label>
                  )}
                  <Link href="/profile#dietary" className="font-semibold text-accent hover:underline">
                    Edit →
                  </Link>
                </div>
              </div>
            )}

            <div className="mb-6 flex items-center justify-between gap-4">
              <div>
                <p className="text-xs font-bold tracking-[0.14em] text-fg-subtle uppercase">Step {step} of 4</p>
                <h2 className="mt-1 font-display text-2xl font-bold text-fg">
                  {step === 1 && "How are you feeling right now?"}
                  {step === 2 &&
                    (mode === "combo"
                      ? "What's your total combo budget?"
                      : "What's your budget per dish?")}
                  {step === 3 && "Who are you ordering for?"}
                  {step === 4 && "Any cravings or kitchen preference?"}
                </h2>
                <p className="mt-1 text-sm text-fg-muted">
                  {step === 1 && "Pick 1 to 4 moods so we match the right energy."}
                  {step === 2 &&
                    (mode === "combo"
                      ? "Total budget across all courses in your combo."
                      : "Choose a price comfort zone in naira.")}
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
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-200">
                <span>{error}</span>
                {step === 4 && (
                  <button
                    type="button"
                    onClick={handleGenerate}
                    className="font-bold underline underline-offset-2"
                  >
                    Retry
                  </button>
                )}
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
                {(mode === "combo" ? COMBO_BUDGET_OPTIONS : BUDGET_OPTIONS).map((b) => {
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
                  {mode === "combo" ? "Build my combo" : "Get recommendations"}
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
                        {item.mode === "combo" && (
                          <span className="rounded-full bg-brand-50 px-2.5 py-1 text-brand-600 dark:bg-brand-500/15 dark:text-brand-400">
                            Full combo
                          </span>
                        )}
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
                      <RecommendationDishes dishes={item.dishes} mode={item.mode} />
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

