export const WEEKDAYS = [
  { day: 0, short: "Sun", label: "Sunday" },
  { day: 1, short: "Mon", label: "Monday" },
  { day: 2, short: "Tue", label: "Tuesday" },
  { day: 3, short: "Wed", label: "Wednesday" },
  { day: 4, short: "Thu", label: "Thursday" },
  { day: 5, short: "Fri", label: "Friday" },
  { day: 6, short: "Sat", label: "Saturday" },
] as const;

export const STREAK_BONUS_THRESHOLD = 3;
export const STREAK_BONUS_POINTS = 25;
export const LUCKY_DAY_COOLDOWN_DAYS = 30;

const SHORT_TO_DOW: Record<string, number> = {
  Sun: 0,
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
};

const watWeekdayFmt = new Intl.DateTimeFormat("en-US", {
  timeZone: "Africa/Lagos",
  weekday: "short",
});

/** Returns `0..6` (Sunday..Saturday) in West Africa Time (`Africa/Lagos`). */
export function getWatDayOfWeek(nowMs: number): number {
  const short = watWeekdayFmt.format(new Date(nowMs));
  return SHORT_TO_DOW[short] ?? 0;
}

/** Formats `YYYY-MM-DD` for the Monday of the ISO week containing `nowMs` (UTC). */
export function isoWeekMondayUtc(nowMs: number): string {
  const d = new Date(nowMs);
  const dow = d.getUTCDay() || 7;
  const monday = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - (dow - 1)));
  return monday.toISOString().slice(0, 10);
}

/** Computes next streak state & whether the weekly +25 bonus triggers. */
export function computeNextStreak(
  prev: { current: number; longest: number; lastWeek: string | null },
  orderWeekMonday: string,
): { current: number; longest: number; awardedBonus: boolean } {
  const orderMs = Date.parse(`${orderWeekMonday}T00:00:00Z`);
  const prevMs = prev.lastWeek ? Date.parse(`${prev.lastWeek}T00:00:00Z`) : null;
  const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;

  let nextStreak = 1;
  let sameWeek = false;

  if (prevMs !== null) {
    if (prevMs === orderMs) {
      nextStreak = Math.max(1, prev.current);
      sameWeek = true;
    } else if (orderMs - prevMs === sevenDaysMs) {
      nextStreak = prev.current + 1;
    }
  }

  return {
    current: nextStreak,
    longest: Math.max(prev.longest, nextStreak),
    awardedBonus: !sameWeek && nextStreak >= STREAK_BONUS_THRESHOLD,
  };
}

/** Doubles base points when the order falls on the user's chosen Lucky Day. */
export function computeLuckyPoints(
  basePoints: number,
  luckyDay: number | null,
  orderWatDay: number,
): { points: number; isLucky: boolean } {
  const safeBase = Math.max(0, Math.floor(basePoints));
  const isLucky = luckyDay !== null && luckyDay === orderWatDay;
  return {
    points: isLucky ? safeBase * 2 : safeBase,
    isLucky,
  };
}

/** Returns remaining cooldown days before Lucky Day can be changed again (0 if unlocked). */
export function luckyDayCooldownRemainingDays(
  updatedAtIso: string | null,
  nowMs: number,
): number {
  if (!updatedAtIso) return 0;
  const updatedMs = Date.parse(updatedAtIso);
  if (!Number.isFinite(updatedMs)) return 0;
  const unlockMs = updatedMs + LUCKY_DAY_COOLDOWN_DAYS * 24 * 60 * 60 * 1000;
  if (nowMs >= unlockMs) return 0;
  return Math.ceil((unlockMs - nowMs) / (24 * 60 * 60 * 1000));
}

