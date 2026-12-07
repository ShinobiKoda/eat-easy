"use client";

import { useSyncExternalStore } from "react";
import { toggleFavorite } from "./actions";

export type FavoriteKind = "restaurant" | "dish";

type FavoritesSnapshot = {
  signedIn: boolean;
  loaded: boolean;
  restaurants: Set<string>;
  dishes: Set<string>;
  pending: Set<string>;
};

let state: FavoritesSnapshot = {
  signedIn: false,
  loaded: false,
  restaurants: new Set(),
  dishes: new Set(),
  pending: new Set(),
};

let lastHydrationKey = "";
const listeners = new Set<() => void>();

function emit() {
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function getSnapshot() {
  return state;
}

function keyFor(kind: FavoriteKind, targetId: string) {
  return `${kind}:${targetId}`;
}

function setMembership(kind: FavoriteKind, targetId: string, active: boolean) {
  const restaurants = new Set(state.restaurants);
  const dishes = new Set(state.dishes);
  const target = kind === "restaurant" ? restaurants : dishes;
  if (active) target.add(targetId);
  else target.delete(targetId);
  state = { ...state, restaurants, dishes };
}

function setPending(key: string, busy: boolean) {
  const pending = new Set(state.pending);
  if (busy) pending.add(key);
  else pending.delete(key);
  state = { ...state, pending };
}

const REQUEST_TIMEOUT_MS = 10_000;

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("Request timed out")), ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      },
    );
  });
}

export const favoritesStore = {
  hydrate(signedIn: boolean, restaurantIds: string[], dishIds: string[]) {
    const key = `${signedIn ? 1 : 0}|${[...restaurantIds].sort().join(",")}|${[...dishIds].sort().join(",")}`;
    if (key === lastHydrationKey && state.loaded) return;
    lastHydrationKey = key;
    state = {
      signedIn,
      loaded: true,
      restaurants: new Set(restaurantIds),
      dishes: new Set(dishIds),
      pending: state.pending,
    };
    emit();
  },

  async toggle(
    kind: FavoriteKind,
    targetId: string,
  ): Promise<{ ok: true; favorited: boolean } | { ok: false; error: string; code: string }> {
    const key = keyFor(kind, targetId);
    if (state.pending.has(key)) {
      const current = kind === "restaurant" ? state.restaurants.has(targetId) : state.dishes.has(targetId);
      return { ok: true, favorited: current };
    }

    if (typeof navigator !== "undefined" && navigator.onLine === false) {
      return { ok: false, code: "offline", error: "You're offline. Reconnect to save favorites." };
    }

    const previous = kind === "restaurant" ? state.restaurants.has(targetId) : state.dishes.has(targetId);
    const desired = !previous;

    setMembership(kind, targetId, desired);
    setPending(key, true);
    emit();

    try {
      const res = await withTimeout(toggleFavorite({ kind, targetId, desired }), REQUEST_TIMEOUT_MS);
      if (!res.ok) {
        setMembership(kind, targetId, previous);
        setPending(key, false);
        emit();
        return { ok: false, code: res.code, error: res.error };
      }

      setMembership(kind, targetId, res.favorited);
      setPending(key, false);
      lastHydrationKey = "";
      emit();
      return { ok: true, favorited: res.favorited };
    } catch {
      setMembership(kind, targetId, previous);
      setPending(key, false);
      emit();
      return { ok: false, code: "network", error: "Network error — please try again." };
    }
  },
};

export function useIsFavorite(kind: FavoriteKind, targetId: string, initial?: boolean): boolean {
  const snap = useSyncExternalStore(subscribe, getSnapshot, () => state);
  if (!snap.loaded && typeof initial === "boolean") return initial;
  return kind === "restaurant" ? snap.restaurants.has(targetId) : snap.dishes.has(targetId);
}

export function useFavoritePending(kind: FavoriteKind, targetId: string): boolean {
  const snap = useSyncExternalStore(subscribe, getSnapshot, () => state);
  return snap.pending.has(keyFor(kind, targetId));
}

export function useFavoritesAuth(): { signedIn: boolean; loaded: boolean } {
  const snap = useSyncExternalStore(subscribe, getSnapshot, () => state);
  return { signedIn: snap.signedIn, loaded: snap.loaded };
}

