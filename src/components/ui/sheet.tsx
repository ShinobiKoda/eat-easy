"use client";

import { clsx } from "clsx";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, type ReactNode } from "react";

const DRAWER_EASE = [0.32, 0.72, 0, 1] as const;
const BACKDROP_EASE = [0.23, 1, 0.32, 1] as const;

/**
 * Accessible modal built on <dialog>: focus trap, Esc to close and inert background come free,
 * with smooth enter/exit transitions inside the top layer.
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
  const openRef = useRef(open);
  const reduce = useReducedMotion() ?? false;

  useEffect(() => {
    openRef.current = open;
    const d = ref.current;
    if (d && open && !d.open) d.showModal();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-label={label}
      onClose={onClose}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      className="fixed inset-0 m-0 h-dvh w-screen max-h-none max-w-none overflow-hidden border-0 bg-transparent p-0 backdrop:bg-transparent"
    >
      <AnimatePresence
        onExitComplete={() => {
          const d = ref.current;
          if (!openRef.current && d?.open) d.close();
        }}
      >
        {open && (
          <div
            key="sheet-frame"
            className={clsx(
              "fixed inset-0 flex",
              side === "right" ? "justify-end" : "items-end justify-center sm:items-center sm:p-4",
            )}
          >
            <motion.div
              aria-hidden
              onClick={onClose}
              className="absolute inset-0 bg-ink-900/50 backdrop-blur-sm"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1, transition: { duration: 0.22, ease: BACKDROP_EASE } }}
              exit={{ opacity: 0, transition: { duration: 0.18, ease: BACKDROP_EASE } }}
            />
            <motion.div
              className={clsx(
                "relative z-10 flex flex-col overflow-hidden bg-surface text-fg shadow-2xl",
                side === "right"
                  ? "h-dvh w-full sm:w-[420px]"
                  : "max-h-[92dvh] w-full rounded-t-3xl sm:max-h-[85dvh] sm:max-w-xl sm:rounded-3xl",
              )}
              initial={reduce ? { opacity: 0 } : side === "right" ? { x: "100%" } : { y: 36, opacity: 0 }}
              animate={
                reduce
                  ? { opacity: 1, transition: { duration: 0.15 } }
                  : side === "right"
                    ? { x: 0, transition: { duration: 0.3, ease: DRAWER_EASE } }
                    : { y: 0, opacity: 1, transition: { duration: 0.28, ease: DRAWER_EASE } }
              }
              exit={
                reduce
                  ? { opacity: 0, transition: { duration: 0.15 } }
                  : side === "right"
                    ? { x: "100%", transition: { duration: 0.22, ease: DRAWER_EASE } }
                    : { y: 24, opacity: 0, transition: { duration: 0.2, ease: DRAWER_EASE } }
              }
            >
              {children}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </dialog>
  );
}

export function SheetClose({ onClick, label = "Close" }: { onClick: () => void; label?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className="grid size-10 place-items-center rounded-full bg-surface/90 text-fg shadow-sm transition hover:bg-hover"
    >
      <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
        <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />
      </svg>
    </button>
  );
}
