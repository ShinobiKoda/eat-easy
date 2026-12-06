"use client";

export function Quantity({
  value,
  onChange,
  min = 1,
  max = 50,
  label,
}: {
  value: number;
  onChange: (n: number) => void;
  min?: number;
  max?: number;
  label: string;
}) {
  const btn =
    "grid size-9 place-items-center rounded-full text-lg font-bold text-plum-500 transition hover:bg-plum-50 disabled:opacity-40 dark:text-plum-100 dark:hover:bg-ink-700";
  return (
    <div className="inline-flex items-center gap-1 rounded-full border border-ink-200 p-0.5 dark:border-ink-700" role="group" aria-label={label}>
      <button type="button" className={btn} onClick={() => onChange(value - 1)} disabled={value <= min} aria-label="Decrease">
        −
      </button>
      <span className="w-7 text-center font-semibold tabular-nums" aria-live="polite">{value}</span>
      <button type="button" className={btn} onClick={() => onChange(value + 1)} disabled={value >= max} aria-label="Increase">
        +
      </button>
    </div>
  );
}
