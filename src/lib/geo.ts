/**
 * Pure distance, ETA, and pre-order slot helpers shared across UI and tests.
 */

export type Coords = {
  latitude: number;
  longitude: number;
};

export type EtaEstimate = {
  distanceKm: number;
  distanceLabel: string;
  minMinutes: number;
  maxMinutes: number;
  etaLabel: string;
};

export type ScheduleSlot = {
  iso: string;
  dayLabel: "Today" | "Tomorrow";
  timeLabel: string;
  label: string;
};

const EARTH_RADIUS_KM = 6371;
const DEG_TO_RAD = Math.PI / 180;

export function hasCoords(
  value: { latitude?: number | null; longitude?: number | null } | null | undefined,
): value is Coords {
  return (
    Boolean(value) &&
    typeof value?.latitude === "number" &&
    Number.isFinite(value.latitude) &&
    typeof value?.longitude === "number" &&
    Number.isFinite(value.longitude)
  );
}

/** Great-circle Haversine distance in kilometers. */
export function haversineKm(a: Coords, b: Coords): number {
  const dLat = (b.latitude - a.latitude) * DEG_TO_RAD;
  const dLon = (b.longitude - a.longitude) * DEG_TO_RAD;
  const lat1 = a.latitude * DEG_TO_RAD;
  const lat2 = b.latitude * DEG_TO_RAD;

  const sinDLat = Math.sin(dLat / 2);
  const sinDLon = Math.sin(dLon / 2);
  const h = sinDLat * sinDLat + Math.cos(lat1) * Math.cos(lat2) * sinDLon * sinDLon;
  const c = 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
  return EARTH_RADIUS_KM * c;
}

export function formatDistance(km: number): string {
  const safeKm = Math.max(0, km);
  if (safeKm < 1) {
    const meters = Math.max(50, Math.round((safeKm * 1000) / 50) * 50);
    return `${meters} m`;
  }
  if (safeKm >= 100) return "100+ km";
  return `${safeKm.toFixed(1)} km`;
}

/**
 * Estimates prep + travel time between two points in Lagos-friendly bands.
 * Returns null if either coordinate pair is missing.
 */
export function estimateEta(
  a: { latitude?: number | null; longitude?: number | null } | null | undefined,
  b: { latitude?: number | null; longitude?: number | null } | null | undefined,
  mode: "delivery" | "pickup" = "delivery",
): EtaEstimate | null {
  if (!hasCoords(a) || !hasCoords(b)) return null;
  const distanceKm = haversineKm(a, b);
  const distanceLabel = formatDistance(distanceKm);

  if (mode === "pickup") {
    return {
      distanceKm,
      distanceLabel,
      minMinutes: 15,
      maxMinutes: 22,
      etaLabel: "15–22 min",
    };
  }

  const transit = Math.min(60, Math.round(distanceKm * 3.2));
  const minMinutes = 14 + transit;
  const maxMinutes = 22 + transit + Math.min(12, Math.ceil(distanceKm * 0.6));

  return {
    distanceKm,
    distanceLabel,
    minMinutes,
    maxMinutes,
    etaLabel: `${minMinutes}–${maxMinutes} min`,
  };
}

const watDateKeyFmt = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Africa/Lagos",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

const watTimeFmt = new Intl.DateTimeFormat("en-NG", {
  timeZone: "Africa/Lagos",
  hour: "numeric",
  minute: "2-digit",
});

/**
 * Generates upcoming 30-minute delivery/pickup slots starting at least 45 minutes from `nowMs`,
 * labeled "Today" or "Tomorrow" in West Africa Time (Africa/Lagos).
 */
export function generateScheduleSlots(nowMs: number, count = 12): ScheduleSlot[] {
  const stepMs = 30 * 60_000;
  const earliestMs = nowMs + 45 * 60_000;
  const firstSlotMs = Math.ceil(earliestMs / stepMs) * stepMs;
  const todayKey = watDateKeyFmt.format(new Date(nowMs));

  const slots: ScheduleSlot[] = [];
  for (let i = 0; i < count; i++) {
    const slotMs = firstSlotMs + i * stepMs;
    const date = new Date(slotMs);
    const slotKey = watDateKeyFmt.format(date);
    const dayLabel: "Today" | "Tomorrow" = slotKey === todayKey ? "Today" : "Tomorrow";
    const timeLabel = watTimeFmt.format(date);
    slots.push({
      iso: date.toISOString(),
      dayLabel,
      timeLabel,
      label: `${dayLabel}, ${timeLabel}`,
    });
  }
  return slots;
}

