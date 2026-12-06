import { clsx } from "clsx";

export const card = "rounded-3xl bg-white p-6 shadow-sm ring-1 ring-ink-100 dark:bg-ink-800 dark:ring-ink-700";

export function Skeleton({ className }: { className?: string }) {
  return <div className={clsx("animate-pulse rounded-3xl bg-ink-100 dark:bg-ink-800", className)} />;
}

export function Delta({ current, previous }: { current: number; previous: number }) {
  if (previous === 0) return current > 0 ? <span className="text-sm font-semibold text-emerald-600">New</span> : null;
  const pct = Math.round(((current - previous) / previous) * 100);
  return (
    <span className={clsx("text-sm font-semibold", pct >= 0 ? "text-emerald-600" : "text-red-600")}>
      {pct >= 0 ? "▲" : "▼"} {Math.abs(pct)}%
    </span>
  );
}
