"use client";

import { useEffect } from "react";
import { favoritesStore } from "../store";

export function FavoritesHydrator({
  signedIn,
  restaurantIds,
  dishIds,
}: {
  signedIn: boolean;
  restaurantIds: string[];
  dishIds: string[];
}) {
  useEffect(() => {
    favoritesStore.hydrate(signedIn, restaurantIds, dishIds);
  }, [signedIn, restaurantIds, dishIds]);

  return null;
}

