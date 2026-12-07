"use client";

import { useSyncExternalStore } from "react";
import { sanitizeAllergens, sanitizeDietaryTags, type AllergenId, type DietaryId } from "./constants";

type DietarySnapshot = {
  signedIn: boolean;
  loaded: boolean;
  allergens: AllergenId[];
  dietaryTags: DietaryId[];
};

let state: DietarySnapshot = {
  signedIn: false,
  loaded: false,
  allergens: [],
  dietaryTags: [],
};

let lastHydrationKey = "";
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

export const dietaryStore = {
  hydrate(signedIn: boolean, allergens: readonly string[], dietaryTags: readonly string[]) {
    const cleanAllergens = sanitizeAllergens(allergens);
    const cleanDietary = sanitizeDietaryTags(dietaryTags);
    const key = `${signedIn ? 1 : 0}|${[...cleanAllergens].sort().join(",")}|${[...cleanDietary].sort().join(",")}`;
    if (key === lastHydrationKey && state.loaded) return;
    lastHydrationKey = key;
    state = {
      signedIn,
      loaded: true,
      allergens: cleanAllergens,
      dietaryTags: cleanDietary,
    };
    emit();
  },

  setLocal(allergens: readonly string[], dietaryTags: readonly string[]) {
    const cleanAllergens = sanitizeAllergens(allergens);
    const cleanDietary = sanitizeDietaryTags(dietaryTags);
    lastHydrationKey = "";
    state = {
      signedIn: true,
      loaded: true,
      allergens: cleanAllergens,
      dietaryTags: cleanDietary,
    };
    emit();
  },
};

export function useDietaryPreferences(): DietarySnapshot {
  return useSyncExternalStore(subscribe, getSnapshot, () => state);
}

