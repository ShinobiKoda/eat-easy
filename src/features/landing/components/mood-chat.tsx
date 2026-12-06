"use client";

import { AnimatePresence, motion, useInView, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";

export type MoodPick = { mood: string; emoji: string; ask: string; dish: string; restaurant: string; price: string; why: string };

/**
 * A looping mock conversation with the menu assistant: a mood chip lights up, the
 * question types out, the assistant "thinks", then a recommendation card slides in.
 */
export function MoodChat({ picks }: { picks: MoodPick[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { margin: "-100px" });
  const reduce = useReducedMotion();
  const [i, setI] = useState(0);
  const [stage, setStage] = useState<"ask" | "think" | "answer">("answer");

  useEffect(() => {
    if (!inView || reduce) return;
    const t0 = setTimeout(() => setStage("ask"), 0);
    const t1 = setTimeout(() => setStage("think"), 1300);
    const t2 = setTimeout(() => setStage("answer"), 2400);
    const t3 = setTimeout(() => setI((n) => (n + 1) % picks.length), 5600);
    return () => [t0, t1, t2, t3].forEach(clearTimeout);
  }, [i, inView, reduce, picks.length]);

  const p = picks[i];
  return (
    <div ref={ref} className="flex flex-col gap-5">
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Moods">
        {picks.map((m, k) => (
          <button
            key={m.mood}
            type="button"
            role="tab"
            aria-selected={k === i}
            onClick={() => setI(k)}
            className="relative rounded-full px-4 py-2 text-sm font-semibold text-ink-200 transition hover:text-white"
          >
            {k === i && <motion.span layoutId="mood-pill" className="absolute inset-0 rounded-full bg-gradient-to-r from-brand-400 to-brand-500" transition={{ type: "spring", stiffness: 400, damping: 32 }} />}
            <span className="relative">{m.emoji} {m.mood}</span>
          </button>
        ))}
      </div>

      <div className="flex min-h-[280px] flex-col gap-3 rounded-3xl bg-ink-900/60 p-5 ring-1 ring-white/10" aria-live="polite">
        <AnimatePresence mode="popLayout">
          <motion.div key={`q${i}`} initial={{ opacity: 0, y: 12, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -8 }}
            className="ml-auto max-w-[80%] rounded-2xl rounded-br-md bg-plum-500 px-4 py-3 text-sm text-white">
            {p.ask}
          </motion.div>
          {stage === "think" && (
            <motion.div key={`t${i}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex w-fit gap-1.5 rounded-2xl rounded-bl-md bg-white/10 px-4 py-3">
              {[0, 1, 2].map((d) => (
                <motion.span key={d} className="size-2 rounded-full bg-ink-300" animate={{ y: [0, -5, 0] }} transition={{ duration: 0.6, repeat: Infinity, delay: d * 0.12 }} />
              ))}
            </motion.div>
          )}
          {stage === "answer" && (
            <motion.div key={`a${i}`} initial={{ opacity: 0, y: 20, filter: "blur(6px)" }} animate={{ opacity: 1, y: 0, filter: "blur(0px)" }} exit={{ opacity: 0 }}
              transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
              className="max-w-[90%] rounded-2xl rounded-bl-md bg-white/[0.06] p-4 ring-1 ring-white/10">
              <p className="text-sm text-ink-300">{p.why}</p>
              <div className="mt-3 flex items-center justify-between gap-4 rounded-xl bg-gradient-to-r from-brand-400/15 to-brand-500/5 p-3 ring-1 ring-brand-400/30">
                <div>
                  <p className="font-display font-bold text-white">{p.dish}</p>
                  <p className="text-xs text-ink-400">{p.restaurant}</p>
                </div>
                <span className="font-display font-bold text-brand-400">{p.price}</span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
