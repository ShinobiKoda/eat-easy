import { clsx } from "clsx";
import { useId } from "react";

/*
 * Eat Easy mark: a warm bowl on a plum tile, with three wisps of steam rising out of it.
 * The middle wisp curls over like a smile, so the bowl reads as a happy, hot meal.
 */
export function LogoMark({ className, animated = false }: { className?: string; animated?: boolean }) {
  const id = useId().replace(/:/g, "");
  return (
    <svg viewBox="0 0 48 48" className={clsx("shrink-0", className)} role="img" aria-label="Eat Easy">
      <defs>
        <linearGradient id={`${id}t`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#7a6fb0" />
          <stop offset="1" stopColor="#32324d" />
        </linearGradient>
        <linearGradient id={`${id}b`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffb01d" />
          <stop offset="1" stopColor="#ff7b2c" />
        </linearGradient>
      </defs>
      <rect width="48" height="48" rx="14" fill={`url(#${id}t)`} />
      <rect x="1" y="1" width="46" height="46" rx="13" fill="none" stroke="#fff" strokeOpacity=".12" />
      <g fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" className={animated ? "logo-steam" : undefined}>
        <path d="M17 21c-2-2.4 2-4.2 0-7" />
        <path d="M24 20c-3-3 3-5.5 0-10" />
        <path d="M31 21c-2-2.4 2-4.2 0-7" />
      </g>
      <path d="M9 25h30a15 13.5 0 0 1-30 0z" fill={`url(#${id}b)`} />
      <path d="M8 25h32" stroke="#fff2ea" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M18 31.5q6 4.5 12 0" fill="none" stroke="#fff2ea" strokeOpacity=".75" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export function Logo({ className, tone = "dark" }: { className?: string; tone?: "dark" | "light" }) {
  return (
    <span className={clsx("inline-flex items-center gap-2.5", className)}>
      <LogoMark className="size-9" animated />
      <span className={clsx("font-display text-lg font-bold tracking-tight", tone === "light" ? "text-white" : "text-ink-900 dark:text-white")}>
        Eat<span className="text-brand-400">Easy</span>
      </span>
    </span>
  );
}
