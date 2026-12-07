import { describe, expect, it } from "vitest";
import { estimateEta, formatDistance, generateScheduleSlots, haversineKm } from "@/lib/geo";

describe("haversineKm & formatDistance", () => {
  it("returns zero for identical coordinates", () => {
    const point = { latitude: 6.4281, longitude: 3.4219 };
    expect(haversineKm(point, point)).toBe(0);
    expect(formatDistance(0)).toBe("50 m");
  });

  it("computes realistic Lagos distance between Victoria Island and Lekki Phase 1", () => {
    const vi = { latitude: 6.4281, longitude: 3.4219 };
    const lekki = { latitude: 6.4474, longitude: 3.4702 };
    const km = haversineKm(vi, lekki);
    expect(km).toBeGreaterThan(5);
    expect(km).toBeLessThan(6.5);
    expect(formatDistance(km)).toMatch(/^\d\.\d km$/);
  });

  it("formats short distances in meters and huge distances cleanly", () => {
    expect(formatDistance(0.42)).toBe("400 m");
    expect(formatDistance(2.46)).toBe("2.5 km");
    expect(formatDistance(142)).toBe("100+ km");
  });
});

describe("estimateEta", () => {
  it("returns null when either coordinate pair is missing", () => {
    expect(estimateEta(null, { latitude: 6.43, longitude: 3.42 })).toBeNull();
    expect(estimateEta({ latitude: 6.43, longitude: 3.42 }, { latitude: null, longitude: 3.42 })).toBeNull();
  });

  it("scales delivery ETA with distance and keeps pickup flat", () => {
    const vi = { latitude: 6.4281, longitude: 3.4219 };
    const lekki = { latitude: 6.4474, longitude: 3.4702 };

    const delivery = estimateEta(vi, lekki, "delivery");
    const pickup = estimateEta(vi, lekki, "pickup");

    expect(delivery).not.toBeNull();
    expect(delivery!.minMinutes).toBeGreaterThan(25);
    expect(delivery!.maxMinutes).toBeGreaterThan(delivery!.minMinutes);

    expect(pickup).not.toBeNull();
    expect(pickup!.etaLabel).toBe("15–22 min");
  });
});

describe("generateScheduleSlots", () => {
  it("produces ascending 30-minute slots at least 45 minutes ahead with Today/Tomorrow labels", () => {
    // 2026-12-07T21:10:00Z is 22:10 WAT in Lagos:
    // +45m = 22:55 WAT -> first rounded slot is 23:00 WAT (22:00Z, Today),
    // then 23:30 WAT (Today), then 00:00 WAT (Tomorrow).
    const nowMs = Date.parse("2026-12-07T21:10:00Z");
    const slots = generateScheduleSlots(nowMs, 4);

    expect(slots).toHaveLength(4);
    expect(slots[0].dayLabel).toBe("Today");
    expect(slots[0].iso).toBe("2026-12-07T22:00:00.000Z");
    expect(slots[1].dayLabel).toBe("Today");
    expect(slots[2].dayLabel).toBe("Tomorrow");
    expect(Date.parse(slots[1].iso) - Date.parse(slots[0].iso)).toBe(30 * 60_000);
  });
});
