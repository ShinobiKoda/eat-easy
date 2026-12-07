import { describe, expect, it } from "vitest";
import {
  computeLuckyPoints,
  computeNextStreak,
  isoWeekMondayUtc,
  luckyDayCooldownRemainingDays,
} from "@/features/rewards/streaks";

describe("computeNextStreak", () => {
  it("starts at 1 on first order and keeps streak unchanged for same-week repeat orders", () => {
    const week1 = "2026-12-07";
    expect(computeNextStreak({ current: 0, longest: 0, lastWeek: null }, week1)).toEqual({
      current: 1,
      longest: 1,
      awardedBonus: false,
    });

    expect(computeNextStreak({ current: 1, longest: 2, lastWeek: week1 }, week1)).toEqual({
      current: 1,
      longest: 2,
      awardedBonus: false,
    });
  });

  it("increments consecutive weeks and awards the +25 bonus starting at week 3", () => {
    const week2 = computeNextStreak({ current: 1, longest: 1, lastWeek: "2026-12-07" }, "2026-12-14");
    expect(week2).toEqual({ current: 2, longest: 2, awardedBonus: false });

    const week3 = computeNextStreak({ current: 2, longest: 2, lastWeek: "2026-12-14" }, "2026-12-21");
    expect(week3).toEqual({ current: 3, longest: 3, awardedBonus: true });
  });

  it("resets streak to 1 after a skipped week while preserving longestStreakWeeks", () => {
    const broken = computeNextStreak({ current: 4, longest: 4, lastWeek: "2026-12-07" }, "2026-12-21");
    expect(broken).toEqual({ current: 1, longest: 4, awardedBonus: false });
  });

  it("computes Monday ISO week date cleanly", () => {
    // 2026-12-09 is Wednesday -> Monday is 2026-12-07
    expect(isoWeekMondayUtc(Date.parse("2026-12-09T14:00:00Z"))).toBe("2026-12-07");
  });
});

describe("computeLuckyPoints & cooldown", () => {
  it("doubles base points only when weekday matches chosen Lucky Day", () => {
    expect(computeLuckyPoints(45, 5, 5)).toEqual({ points: 90, isLucky: true });
    expect(computeLuckyPoints(45, 5, 2)).toEqual({ points: 45, isLucky: false });
    expect(computeLuckyPoints(45, null, 5)).toEqual({ points: 45, isLucky: false });
  });

  it("reports remaining cooldown days within the 30-day window", () => {
    const now = Date.parse("2026-12-10T12:00:00Z");
    expect(luckyDayCooldownRemainingDays("2026-12-01T12:00:00Z", now)).toBe(21);
    expect(luckyDayCooldownRemainingDays("2026-11-01T12:00:00Z", now)).toBe(0);
    expect(luckyDayCooldownRemainingDays(null, now)).toBe(0);
  });
});

