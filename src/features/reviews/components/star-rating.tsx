"use client";

import { clsx } from "clsx";

export function StarRatingDisplay({
  rating,
  size = "sm",
}: {
  rating: number;
  size?: "sm" | "md";
}) {
  const filled = Math.round(rating);
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`${rating.toFixed(1)} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((star) => (
        <span
          key={star}
          aria-hidden
          className={clsx(
            size === "md" ? "text-base" : "text-xs",
            star <= filled ? "text-brand-400" : "text-line-strong",
          )}
        >
          ★
        </span>
      ))}
    </span>
  );
}

export function StarRatingInput({
  value,
  onChange,
  disabled,
}: {
  value: number;
  onChange: (rating: number) => void;
  disabled?: boolean;
}) {
  return (
    <div className="inline-flex items-center gap-1" role="radiogroup" aria-label="Star rating">
      {[1, 2, 3, 4, 5].map((star) => {
        const active = star <= value;
        return (
          <button
            key={star}
            type="button"
            role="radio"
            aria-checked={value === star}
            aria-label={`${star} star${star === 1 ? "" : "s"}`}
            disabled={disabled}
            onClick={() => onChange(star)}
            className={clsx(
              "grid size-9 place-items-center rounded-xl text-xl transition hover:scale-110 disabled:opacity-50",
              active ? "text-brand-400" : "text-fg-subtle hover:text-brand-400",
            )}
          >
            ★
          </button>
        );
      })}
    </div>
  );
}

