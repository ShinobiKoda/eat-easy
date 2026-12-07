"use client";

import { clsx } from "clsx";
import { estimateEta } from "@/lib/geo";
import { useUserLocation } from "../store";

type Props = {
  latitude: number | null | undefined;
  longitude: number | null | undefined;
  mode?: "delivery" | "pickup";
  variant?: "overlay" | "pill";
  className?: string;
};

export function EtaBadge({
  latitude,
  longitude,
  mode = "delivery",
  variant = "pill",
  className,
}: Props) {
  const location = useUserLocation();
  const eta = estimateEta(location.coords, { latitude, longitude }, mode);
  if (!eta) return null;

  return (
    <span
      title={`Estimated ${mode} time (${eta.distanceLabel} away)`}
      className={clsx(
        "inline-flex items-center gap-1 rounded-full font-semibold tabular-nums",
        variant === "overlay"
          ? "bg-ink-900/75 px-2.5 py-1 text-[11px] text-white backdrop-blur-md"
          : "bg-fill px-3 py-1.5 text-xs text-fg",
        className,
      )}
    >
      <span className="text-brand-400" aria-hidden>⚡</span>
      <span>{eta.etaLabel}</span>
      <span className={clsx(variant === "overlay" ? "text-white/70" : "text-fg-subtle")}>
        · {eta.distanceLabel}
      </span>
    </span>
  );
}

