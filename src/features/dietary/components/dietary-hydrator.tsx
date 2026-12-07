"use client";

import { useEffect } from "react";
import { dietaryStore } from "../store";

export function DietaryHydrator({
  signedIn,
  allergens,
  dietaryTags,
}: {
  signedIn: boolean;
  allergens: string[];
  dietaryTags: string[];
}) {
  useEffect(() => {
    dietaryStore.hydrate(signedIn, allergens, dietaryTags);
  }, [signedIn, allergens, dietaryTags]);

  return null;
}

