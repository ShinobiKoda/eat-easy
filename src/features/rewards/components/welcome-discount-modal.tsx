"use client";

import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { dismissWelcomePopup } from "../actions";
import type { WelcomeOffer } from "../data";

const dateFmt = new Intl.DateTimeFormat("en-NG", { dateStyle: "medium" });

export function WelcomeDiscountModal({ offer }: { offer: WelcomeOffer }) {
  const [open, setOpen] = useState(Boolean(offer));
  const [copied, setCopied] = useState(false);

  function close() {
    if (!open) return;
    setOpen(false);
    dismissWelcomePopup().catch(() => {});
  }

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        dismissWelcomePopup().catch(() => {});
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  if (!offer) return null;

  async function copyCode() {
    if (!offer) return;
    try {
      await navigator.clipboard.writeText(offer.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard may be unavailable; code is displayed plainly.
    }
  }

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="welcome-offer-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-ink-900/60 backdrop-blur-sm"
            onClick={close}
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 16 }}
            transition={{ type: "spring", stiffness: 380, damping: 28 }}
            className="relative z-10 w-full max-w-md overflow-hidden rounded-[28px] bg-surface shadow-2xl ring-1 ring-line"
          >
            <div className="relative overflow-hidden bg-gradient-to-br from-brand-400 to-brand-500 p-7 text-center text-white">
              <div aria-hidden className="absolute -top-12 -right-10 size-36 rounded-full bg-white/15 blur-xl" />
              <div aria-hidden className="absolute -bottom-12 -left-10 size-36 rounded-full bg-white/15 blur-xl" />
              <button
                type="button"
                onClick={close}
                aria-label="Close welcome offer"
                className="absolute top-4 right-4 grid size-9 place-items-center rounded-full bg-white/15 text-white transition hover:bg-white/25"
              >
                <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden>
                  <path d="M6 6l12 12M18 6 6 18" />
                </svg>
              </button>

              <p className="text-xs font-bold tracking-[0.16em] uppercase text-white/85">Welcome gift</p>
              <h2 id="welcome-offer-title" className="mt-2 font-display text-4xl font-bold tracking-tight">
                {offer.percentOff}% OFF
              </h2>
              <p className="mt-1 text-sm font-medium text-white/90">{offer.description}</p>
            </div>

            <div className="flex flex-col gap-5 p-6 text-center">
              <div className="rounded-2xl border border-dashed border-brand-400 bg-brand-50/60 p-4 dark:bg-ink-900">
                <p className="text-xs font-semibold tracking-wide text-fg-subtle uppercase">Your personal code</p>
                <div className="mt-2 flex items-center justify-center gap-3">
                  <span className="font-mono text-xl font-bold text-fg">{offer.code}</span>
                  <button
                    type="button"
                    onClick={copyCode}
                    className="rounded-lg bg-surface px-3 py-1 text-xs font-semibold text-accent ring-1 ring-line transition hover:bg-hover"
                  >
                    {copied ? "Copied!" : "Copy"}
                  </button>
                </div>
                <p className="mt-2 text-xs text-fg-subtle">Valid until {dateFmt.format(new Date(offer.expiresAt))}</p>
              </div>

              <div className="flex flex-col gap-2.5">
                <Link
                  href="/restaurants"
                  onClick={close}
                  className="inline-flex h-12 items-center justify-center rounded-xl bg-gradient-to-r from-brand-400 to-brand-500 px-5 font-semibold text-white shadow-sm transition hover:brightness-105"
                >
                  Start ordering
                </Link>
                <Link
                  href="/rewards"
                  onClick={close}
                  className="inline-flex h-10 items-center justify-center rounded-xl text-sm font-semibold text-fg-muted transition hover:bg-hover hover:text-fg"
                >
                  View in My Rewards
                </Link>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

