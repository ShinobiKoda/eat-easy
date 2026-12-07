"use server";

import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import {
  isLocationIQConfigured,
  reverseGeocode,
  searchLocations,
  type LocationSuggestion,
} from "@/lib/locationiq";
import { byUser, rateLimit } from "@/lib/rate-limit";

const coordsSchema = z.object({
  latitude: z.number().finite().min(-90).max(90),
  longitude: z.number().finite().min(-180).max(180),
});

export async function lookupAddressByCoords(
  latitude: number,
  longitude: number,
): Promise<
  | { ok: true; line: string; latitude: number; longitude: number }
  | { ok: false; error: string }
> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Please log in to continue." };

  const parsed = coordsSchema.safeParse({ latitude, longitude });
  if (!parsed.success) return { ok: false, error: "Invalid coordinates." };

  if (!isLocationIQConfigured()) {
    return { ok: false, error: "Location lookup isn't configured yet. Enter your address manually." };
  }

  const limit = await rateLimit("location.reverse", [byUser(user.id)], { limit: 20, windowSeconds: 10 * 60 });
  if (!limit.ok) return { ok: false, error: limit.message };

  try {
    const line = await reverseGeocode(parsed.data.latitude, parsed.data.longitude);
    return { ok: true, line, latitude: parsed.data.latitude, longitude: parsed.data.longitude };
  } catch (err) {
    console.warn("[location] reverse lookup failed:", err instanceof Error ? err.message : err);
    return { ok: false, error: "Couldn't look up that location. Enter your address manually." };
  }
}

export async function autocompleteAddress(
  query: string,
): Promise<{ ok: true; suggestions: LocationSuggestion[] } | { ok: false; error: string }> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Please log in to continue." };

  const trimmed = query.trim();
  if (trimmed.length < 3) return { ok: true, suggestions: [] };
  if (trimmed.length > 120) return { ok: true, suggestions: [] };
  if (!isLocationIQConfigured()) return { ok: true, suggestions: [] };

  const limit = await rateLimit("location.search", [byUser(user.id)], { limit: 40, windowSeconds: 10 * 60 });
  if (!limit.ok) return { ok: false, error: limit.message };

  try {
    const suggestions = await searchLocations(trimmed);
    return { ok: true, suggestions };
  } catch (err) {
    console.warn("[location] autocomplete failed:", err instanceof Error ? err.message : err);
    return { ok: true, suggestions: [] };
  }
}

