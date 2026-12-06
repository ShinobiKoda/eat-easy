"use client";

import { motion, useInView } from "motion/react";
import { useRef } from "react";
import { CountUp } from "./motion-bits";

/** The weekly rewards card: the bar fills, the days pop in, and the gift wiggles. */
export function RewardsMeter() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "-80px" });
  return (
    <div ref={ref} className="rounded-3xl bg-white/[0.06] p-6 ring-1 ring-white/10 backdrop-blur">
      <p className="text-sm text-plum-100">This week</p>
      <p className="mt-1 font-display text-3xl font-bold text-white">
        <CountUp to={3} /> of 5 orders
      </p>
      <div className="mt-4 h-3 overflow-hidden rounded-full bg-white/10">
        <motion.div
          className="h-full rounded-full bg-gradient-to-r from-brand-400 to-brand-500 shadow-[0_0_20px_rgba(255,123,44,0.7)]"
          initial={{ width: "0%" }}
          animate={inView ? { width: "60%" } : undefined}
          transition={{ duration: 1.6, ease: [0.22, 1, 0.36, 1], delay: 0.2 }}
        />
      </div>
      <div className="mt-6 grid grid-cols-5 gap-2">
        {[1, 2, 3, 4, 5].map((d, i) => (
          <motion.div
            key={d}
            initial={{ scale: 0.4, opacity: 0 }}
            animate={inView ? { scale: 1, opacity: 1 } : undefined}
            transition={{ type: "spring", stiffness: 380, damping: 16, delay: 0.5 + i * 0.12 }}
            className={`grid aspect-square place-items-center rounded-xl font-display text-sm font-bold ${d <= 3 ? "bg-gradient-to-br from-brand-400 to-brand-500 text-ink-900" : "bg-white/10 text-plum-100"}`}
          >
            {d === 5 ? (
              <motion.span animate={{ rotate: [0, -14, 12, -8, 0] }} transition={{ duration: 0.8, repeat: Infinity, repeatDelay: 2 }} className="text-lg">🎁</motion.span>
            ) : d}
          </motion.div>
        ))}
      </div>
      <p className="mt-5 text-xs text-ink-400">2 more orders and your next meal is free.</p>
    </div>
  );
}
