"use client";

import Image from "next/image";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";
import { Logo } from "@/components/brand/logo";

const SLIDES = [
  { title: "Full contactless experience", body: "From ordering to paying, it's all contactless." },
  { title: "Let your mood pick", body: "Tell the assistant how you feel and what you'd spend." },
  { title: "Rewards every week", body: "Every order fills your bar. Hit the goal, eat free." },
];
const SLIDE_MS = 4500;
const EASE = [0.22, 1, 0.36, 1] as const;

/** The floating card on the right of the auth screens: illustration plus rotating captions. */
export function AuthAside() {
  const reduce = useReducedMotion();
  const [i, setI] = useState(0);

  useEffect(() => {
    if (reduce) return;
    const t = setTimeout(() => setI((n) => (n + 1) % SLIDES.length), SLIDE_MS);
    return () => clearTimeout(t);
  }, [i, reduce]);

  return (
    <aside className="sticky top-0 hidden h-dvh p-6 lg:block">
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 16 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.8, ease: EASE }}
        className="relative flex h-full flex-col items-center justify-center overflow-hidden rounded-[32px] bg-gradient-to-br from-plum-500 via-[#4a4579] to-ink-900 px-10 text-white shadow-[0_40px_80px_-30px_rgba(33,33,52,0.6)] ring-1 ring-white/10"
      >
        <div aria-hidden className="absolute -top-24 -right-24 size-80 rounded-full bg-brand-500/30 blur-3xl" />
        <div aria-hidden className="absolute -bottom-32 -left-20 size-96 rounded-full bg-plum-300/20 blur-3xl" />

        <motion.div
          className="relative w-full max-w-[400px]"
          animate={reduce ? undefined : { y: [0, -14, 0], rotate: [0, -1, 0] }}
          transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
        >
          <Image
            src="/images/desktop-onboarding-illustration.webp"
            alt=""
            width={560}
            height={480}
            priority
            className="h-auto w-full drop-shadow-[0_30px_40px_rgba(0,0,0,0.35)]"
          />
        </motion.div>

        <div className="relative mt-10 flex w-full max-w-sm flex-col items-center gap-6 text-center">
          <div className="flex w-36 gap-1.5" aria-hidden>
            {SLIDES.map((_, k) => (
              <button
                key={k}
                type="button"
                tabIndex={-1}
                onClick={() => setI(k)}
                className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/15"
              >
                {k === i && (
                  <motion.span
                    key={i}
                    className="block h-full origin-left rounded-full bg-brand-400"
                    initial={{ scaleX: reduce ? 1 : 0 }}
                    animate={{ scaleX: 1 }}
                    transition={{ duration: SLIDE_MS / 1000, ease: "linear" }}
                  />
                )}
                {k < i && <span className="block h-full rounded-full bg-brand-400/60" />}
              </button>
            ))}
          </div>

          <div className="relative min-h-[96px] w-full" aria-live="polite">
            <AnimatePresence mode="wait">
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.45, ease: EASE }}
              >
                <h2 className="font-display text-3xl font-bold tracking-tight">{SLIDES[i].title}</h2>
                <p className="mt-2 text-plum-100">{SLIDES[i].body}</p>
              </motion.div>
            </AnimatePresence>
          </div>

          <Logo tone="light" />
        </div>
      </motion.div>
    </aside>
  );
}
