"use client";

import { clsx } from "clsx";
import { useEffect, useRef, type ReactNode } from "react";

/**
 * Accessible modal built on <dialog>: focus trap, Esc to close and inert background come free.
 * side="right" renders a drawer; side="bottom" a bottom sheet on mobile that centers on desktop.
 */
export function Sheet({
  open,
  onClose,
  side = "bottom",
  label,
  children,
}: {
  open: boolean;
  onClose: () => void;
  side?: "bottom" | "right";
  label: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-label={label}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && onClose()}
      className={clsx(
        "m-0 max-h-none max-w-none bg-transparent p-0 backdrop:bg-ink-900/50 backdrop:backdrop-blur-sm",
        side === "right"
          ? "ml-auto h-dvh w-full sm:w-[420px]"
          : "mt-auto w-full sm:m-auto sm:max-w-xl",
      )}
    >
      <div
        className={clsx(
          "flex flex-col overflow-hidden bg-white text-ink-800 shadow-2xl dark:bg-ink-900 dark:text-ink-50",
          side === "right" ? "h-full" : "max-h-[92dvh] rounded-t-3xl sm:max-h-[85dvh] sm:rounded-3xl",
        )}
      >
        {children}
      </div>
    </dialog>
  );
}

export function SheetClose({ onClick, label = "Close" }: { onClick: () => void; label?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className="grid size-10 place-items-center rounded-full bg-white/90 text-ink-700 shadow-sm transition hover:bg-white dark:bg-ink-800 dark:text-ink-100 dark:hover:bg-ink-700"
    >
      <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
        <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />
      </svg>
    </button>
  );
}
