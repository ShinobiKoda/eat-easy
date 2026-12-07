"use client";

import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { showBrowserNotification } from "@/lib/browser-notifications";
import { createClient } from "@/lib/supabase/client";

type ToastNotice = {
  id: string;
  reference: string;
  status: "ready" | "completed";
};

const TOAST_DURATION_MS = 6000;

export function OrderStatusToast({ userId }: { userId: string }) {
  const [notice, setNotice] = useState<ToastNotice | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const seenRef = useRef(new Set<string>());
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const audio = new Audio("/sounds/ding.mp3");
    audio.volume = 0.75;
    audioRef.current = audio;

    const supabase = createClient();
    const channel = supabase
      .channel(`customer-orders:${userId}`)
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "orders", filter: `user_id=eq.${userId}` },
        (payload) => {
          const row = payload.new as { id?: string; reference?: string; status?: string };
          if (!row?.id || (row.status !== "ready" && row.status !== "completed")) return;

          const dedupeKey = `${row.id}:${row.status}`;
          if (seenRef.current.has(dedupeKey)) return;
          seenRef.current.add(dedupeKey);

          if (audioRef.current) {
            audioRef.current.currentTime = 0;
            audioRef.current.play().catch(() => {
              // Browsers block audio autoplay if the user hasn't interacted yet.
            });
          }

          showBrowserNotification({
            title: row.status === "ready" ? "Order ready! 🎉" : "Order handed over! 🎉",
            body:
              row.status === "ready"
                ? `Order ${row.reference ? `#${row.reference.slice(-6)} ` : ""}is ready for pickup or dispatch.`
                : `Order ${row.reference ? `#${row.reference.slice(-6)} ` : ""}has been handed over. Enjoy your meal!`,
            tag: `order:${row.id}:${row.status}`,
            url: `/orders/${row.id}`,
          });

          setNotice({
            id: row.id,
            reference: row.reference ?? "",
            status: row.status,
          });

          if (timerRef.current) clearTimeout(timerRef.current);
          timerRef.current = setTimeout(() => setNotice(null), TOAST_DURATION_MS);
        },
      )
      .subscribe();

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      supabase.removeChannel(channel);
    };
  }, [userId]);

  function dismiss() {
    if (timerRef.current) clearTimeout(timerRef.current);
    setNotice(null);
  }

  return (
    <AnimatePresence>
      {notice && (
        <motion.div
          key={`${notice.id}:${notice.status}`}
          role="status"
          aria-live="polite"
          initial={{ y: -96, opacity: 0, scale: 0.94 }}
          animate={{ y: 0, opacity: 1, scale: 1 }}
          exit={{ y: -96, opacity: 0, scale: 0.94 }}
          transition={{ type: "spring", stiffness: 400, damping: 30 }}
          className="fixed top-5 left-1/2 z-[60] w-[92%] max-w-md -translate-x-1/2"
        >
          <div className="relative flex items-center gap-3.5 overflow-hidden rounded-2xl bg-surface p-4 text-fg shadow-2xl ring-1 ring-emerald-500/40">
            <div className="grid size-11 shrink-0 place-items-center rounded-full bg-emerald-500/15 text-emerald-500">
              <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="M20 6 9 17l-5-5" />
              </svg>
            </div>

            <div className="min-w-0 flex-1">
              <p className="font-display text-sm font-bold text-fg">
                {notice.status === "ready" ? "Order ready! 🎉" : "Order handed over! 🎉"}
              </p>
              <p className="mt-0.5 text-xs text-fg-muted">
                {notice.status === "ready"
                  ? "Your order is ready for pickup or dispatch."
                  : "Enjoy your meal!"}
                {notice.reference ? ` · #${notice.reference.slice(-6)}` : ""}
              </p>
              <Link
                href={`/orders/${notice.id}`}
                onClick={dismiss}
                className="mt-1.5 inline-block text-xs font-semibold text-accent hover:underline"
              >
                View order →
              </Link>
            </div>

            <button
              type="button"
              onClick={dismiss}
              aria-label="Dismiss notification"
              className="grid size-8 shrink-0 place-items-center rounded-lg text-fg-subtle transition hover:bg-hover hover:text-fg"
            >
              <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden>
                <path d="M6 6l12 12M18 6 6 18" />
              </svg>
            </button>

            <motion.div
              className="absolute bottom-0 left-0 h-[3px] bg-emerald-500/70"
              initial={{ width: "100%" }}
              animate={{ width: "0%" }}
              transition={{ duration: TOAST_DURATION_MS / 1000, ease: "linear" }}
            />
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

