"use client";

import { useEffect } from "react";
import { locationStore } from "../store";

export function LocationHydrator({
  label,
  line,
  latitude,
  longitude,
}: {
  label: string | null;
  line: string | null;
  latitude: number | null;
  longitude: number | null;
}) {
  useEffect(() => {
    locationStore.hydrate({ label, line, latitude, longitude });
  }, [label, line, latitude, longitude]);

  return null;
}

