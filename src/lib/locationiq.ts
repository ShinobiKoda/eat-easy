import "server-only";

import { z } from "zod";

const BASE_URL = "https://us1.locationiq.com/v1";

export type LocationSuggestion = {
  id: string;
  label: string;
  line: string;
  latitude: number;
  longitude: number;
};

function apiKey() {
  const key = process.env.LOCATIONIQ_API_KEY;
  if (!key) throw new Error("LOCATIONIQ_API_KEY is not set");
  return key;
}

export function isLocationIQConfigured(): boolean {
  return Boolean(process.env.LOCATIONIQ_API_KEY);
}

const addressPartSchema = z
  .object({
    house_number: z.string().optional(),
    road: z.string().optional(),
    neighbourhood: z.string().optional(),
    suburb: z.string().optional(),
    city: z.string().optional(),
    town: z.string().optional(),
    village: z.string().optional(),
    state: z.string().optional(),
  })
  .partial();

const reverseSchema = z.object({
  lat: z.coerce.number(),
  lon: z.coerce.number(),
  display_name: z.string().optional(),
  address: addressPartSchema.optional(),
});

const autocompleteItemSchema = z.object({
  place_id: z.string().optional(),
  osm_id: z.string().optional(),
  lat: z.coerce.number(),
  lon: z.coerce.number(),
  display_name: z.string(),
  display_place: z.string().optional(),
  display_address: z.string().optional(),
  address: addressPartSchema.optional(),
});

function formatAddressLine(
  address: z.infer<typeof addressPartSchema> | undefined,
  fallback: string | undefined,
): string {
  if (address) {
    const street = [address.house_number, address.road].filter(Boolean).join(" ").trim();
    const area = address.neighbourhood || address.suburb || "";
    const city = address.city || address.town || address.village || "";
    const state = address.state || "";
    const parts = [street, area, city, state].filter((p, idx, arr) => Boolean(p) && arr.indexOf(p) === idx);
    if (parts.length > 0) {
      return parts.join(", ").slice(0, 240);
    }
  }
  const clean = (fallback ?? "").replace(/\s+/g, " ").trim();
  return clean.slice(0, 240);
}

/** Reverse-geocodes GPS coordinates into a concise street/area address line. */
export async function reverseGeocode(lat: number, lon: number): Promise<string> {
  const url = new URL(`${BASE_URL}/reverse`);
  url.searchParams.set("key", apiKey());
  url.searchParams.set("lat", String(lat));
  url.searchParams.set("lon", String(lon));
  url.searchParams.set("format", "json");
  url.searchParams.set("addressdetails", "1");

  const res = await fetch(url, {
    cache: "no-store",
    signal: AbortSignal.timeout(8_000),
  });

  if (!res.ok) {
    throw new Error(`LocationIQ reverse failed: HTTP ${res.status}`);
  }

  const parsed = reverseSchema.safeParse(await res.json());
  if (!parsed.success) {
    throw new Error("LocationIQ reverse returned unexpected data");
  }

  const line = formatAddressLine(parsed.data.address, parsed.data.display_name);
  if (line.length < 3) {
    throw new Error("Could not determine a street address for this location");
  }
  return line;
}

/** Searches address autocomplete suggestions via LocationIQ. */
export async function searchLocations(query: string): Promise<LocationSuggestion[]> {
  const url = new URL(`${BASE_URL}/autocomplete`);
  url.searchParams.set("key", apiKey());
  url.searchParams.set("q", query);
  url.searchParams.set("limit", "5");
  url.searchParams.set("dedupe", "1");
  url.searchParams.set("format", "json");

  const res = await fetch(url, {
    cache: "no-store",
    signal: AbortSignal.timeout(8_000),
  });

  // LocationIQ returns 404 "Unable to geocode" when a query has zero matches.
  if (res.status === 404) return [];
  if (!res.ok) {
    throw new Error(`LocationIQ autocomplete failed: HTTP ${res.status}`);
  }

  const parsed = z.array(autocompleteItemSchema).safeParse(await res.json());
  if (!parsed.success) return [];

  return parsed.data
    .map((item, idx) => {
      const line = formatAddressLine(item.address, item.display_name);
      const label = (item.display_place || line.split(",")[0] || "Location").trim();
      return {
        id: item.place_id || item.osm_id || `${item.lat},${item.lon},${idx}`,
        label,
        line,
        latitude: item.lat,
        longitude: item.lon,
      };
    })
    .filter((s) => s.line.length >= 3);
}

