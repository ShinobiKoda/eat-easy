import { clsx } from "clsx";

/** Crisp vector badge shown in empty cart states instead of a low-res raster illustration. */
export function EmptyCartIcon({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={clsx(
        "grid size-16 place-items-center rounded-2xl bg-accent-soft text-accent ring-1 ring-line",
        className,
      )}
    >
      <svg
        viewBox="0 0 24 24"
        className="size-8"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.75}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z" />
        <path d="M3 6h18" />
        <path d="M16 10a4 4 0 0 1-8 0" />
      </svg>
    </div>
  );
}

