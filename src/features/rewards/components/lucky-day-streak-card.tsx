"use client";

import { clsx } from "clsx";
import { useState } from "react";
import { FormMessage } from "@/components/ui/field";
import { setLuckyDay } from "../actions";
import {
  getWatDayOfWeek,
  luckyDayCooldownRemainingDays,
  STREAK_BONUS_POINTS,
  STREAK_BONUS_THRESHOLD,
  WEEKDAYS,
} from "../streaks";

export function LuckyDayStreakCard({
  currentStreakWeeks,
  longestStreakWeeks,
  initialLuckyDay,
  initialLuckyDayUpdatedAt,
  serverNowMs,
}: {
  currentStreakWeeks: number;
  longestStreakWeeks: number;
  initialLuckyDay: number | null;
  initialLuckyDayUpdatedAt: string | null;
  serverNowMs: number;
}) {
  const [luckyDay, setLuckyDayState] = useState<number | null>(initialLuckyDay);
  const [updatedAt, setUpdatedAt] = useState<string | null>(initialLuckyDayUpdatedAt);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const todayDow = getWatDayOfWeek(serverNowMs);
  const isLuckyToday = luckyDay !== null && luckyDay === todayDow;
  const cooldownDays = luckyDay !== null ? luckyDayCooldownRemainingDays(updatedAt, serverNowMs) : 0;

  async function pickDay(day: number) {
    if (saving || day === luckyDay) return;
    setError(null);
    setNotice(null);

    if (typeof navigator !== "undefined" && navigator.onLine === false) {
      setError("You're offline. Reconnect to set your Lucky Day.");
      return;
    }

    setSaving(true);
    try {
      const res = await setLuckyDay(day);
      setSaving(false);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setLuckyDayState(res.luckyDayOfWeek);
      setUpdatedAt(res.luckyDayUpdatedAt);
      const pickedLabel = WEEKDAYS.find((w) => w.day === res.luckyDayOfWeek)?.label ?? "that day";
      setNotice(`Lucky Day set to ${pickedLabel}! Paid orders on ${pickedLabel} earn 2× points.`);
    } catch {
      setSaving(false);
      setError("Network error while saving Lucky Day. Please try again.");
    }
  }

  return (
    <section className="grid gap-6 md:grid-cols-2">
      {/* Order streak card */}
      <div className="flex flex-col justify-between gap-4 rounded-3xl bg-surface p-6 shadow-sm ring-1 ring-line">
        <div>
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-xl font-bold text-fg">Weekly order streak</h2>
            <span className="rounded-full bg-brand-50 px-3 py-1 text-xs font-bold text-brand-600 dark:bg-brand-500/15 dark:text-brand-400">
              🔥 {currentStreakWeeks} {currentStreakWeeks === 1 ? "week" : "weeks"}
            </span>
          </div>
          <p className="mt-1 text-sm text-fg-subtle">
            Order at least once in {STREAK_BONUS_THRESHOLD}+ consecutive weeks to earn a{" "}
            <span className="font-semibold text-fg">+{STREAK_BONUS_POINTS} pts</span> weekly streak bonus.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {[1, 2, 3].map((step) => {
            const lit = currentStreakWeeks >= step;
            return (
              <div
                key={step}
                className={clsx(
                  "flex flex-1 flex-col items-center justify-center rounded-2xl border py-3 text-center transition",
                  lit
                    ? "border-brand-500 bg-brand-50/70 text-brand-600 dark:bg-brand-500/15 dark:text-brand-400"
                    : "border-line bg-fill/40 text-fg-subtle",
                )}
              >
                <span className="font-display text-sm font-bold">
                  {step === 3 ? `+${STREAK_BONUS_POINTS} pts` : `Week ${step}`}
                </span>
                <span className="mt-0.5 text-[11px]">{lit ? "Hit ✓" : "Upcoming"}</span>
              </div>
            );
          })}
        </div>

        <p className="text-xs text-fg-subtle">
          Longest streak: <span className="font-semibold text-fg">{longestStreakWeeks}</span>{" "}
          {longestStreakWeeks === 1 ? "week" : "weeks"}
        </p>
      </div>

      {/* Lucky Day 2x points card */}
      <div className="flex flex-col justify-between gap-4 rounded-3xl bg-surface p-6 shadow-sm ring-1 ring-line">
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-xl font-bold text-fg">Lucky Day (2× points)</h2>
            {isLuckyToday && (
              <span className="rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                Active today ✨
              </span>
            )}
          </div>
          <p className="mt-1 text-sm text-fg-subtle">
            Pick one day of the week to earn double reward points on every paid order.
          </p>
        </div>

        <div className="grid grid-cols-7 gap-1.5" role="radiogroup" aria-label="Lucky Day weekday">
          {WEEKDAYS.map((w) => {
            const active = luckyDay === w.day;
            const lockedOut = cooldownDays > 0 && luckyDay !== null && !active;
            return (
              <button
                key={w.day}
                type="button"
                role="radio"
                aria-checked={active}
                disabled={saving || lockedOut}
                onClick={() => pickDay(w.day)}
                title={w.label}
                className={clsx(
                  "flex h-11 flex-col items-center justify-center rounded-xl text-xs font-bold transition disabled:opacity-45",
                  active
                    ? "bg-plum-500 text-white shadow-sm"
                    : "bg-fill/60 text-fg-muted hover:bg-hover hover:text-fg",
                )}
              >
                <span>{w.short}</span>
                {w.day === todayDow && <span className="mt-0.5 size-1 rounded-full bg-brand-400" aria-hidden />}
              </button>
            );
          })}
        </div>

        {error && <FormMessage>{error}</FormMessage>}
        {notice && <FormMessage tone="success">{notice}</FormMessage>}

        <p className="text-xs text-fg-subtle">
          {cooldownDays > 0
            ? `You can change your Lucky Day again in ${cooldownDays} ${cooldownDays === 1 ? "day" : "days"}.`
            : "Once picked, your Lucky Day can be changed once every 30 days."}
        </p>
      </div>
    </section>
  );
}

