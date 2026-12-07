"use client";

import { useSyncExternalStore } from "react";
import { hasCoords, type Coords } from "@/lib/geo";

type LocationSnapshot = {
  loaded: boolean;
  label: string | null;
  line: string | null;
  coords: Coords | null;
};

let state: LocationSnapshot = {
  loaded: false,
  label: null,
  line: null,
  coords: null,
};

let lastKey = "";
const listeners = new Set<() => void>();

function emit() {
  for (const l of listeners) l();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function getSnapshot() {
  return state;
}

export const locationStore = {
  hydrate(
    payload: {
      label: string | null;
      line: string | null;
      latitude: number | null;
      longitude: number | null;
    } | null,
  ) {
    const coords = hasCoords(payload)
      ? { latitude: payload.latitude, longitude: payload.longitude }
      : null;
    const key = `${payload?.label ?? ""}|${payload?.line ?? ""}|${coords?.latitude ?? ""}|${coords?.longitude ?? ""}`;
    if (key === lastKey && state.loaded) return;
    lastKey = key;
    state = {
      loaded: true,
      label: payload?.label ?? null,
      line: payload?.line ?? null,
      coords,
    };
    emit();
  },
};

export function useUserLocation(): LocationSnapshot {
  return useSyncExternalStore(subscribe, getSnapshot, () => state);
}

