"use client";

import Link from "next/link";
import { motion, useMotionValue, useReducedMotion, useScroll, useSpring, useTransform } from "motion/react";
import { useRef, type ReactNode } from "react";

/** A giant wordmark whose letters rise in one by one as the footer scrolls into view. */
export function BigWordmark({ text }: { text: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end end"] });
  const shift = useTransform(scrollYProgress, [0, 1], ["8%", "0%"]);
  return (
    <motion.div ref={ref} aria-hidden style={{ y: shift }} className="mt-10 flex justify-center overflow-hidden px-2 select-none">
      {text.split("").map((ch, i) => (
        <motion.span
          key={i}
          className="bg-gradient-to-b from-white/20 to-white/[0.02] bg-clip-text font-display text-[22vw] leading-[0.85] font-bold tracking-tighter text-transparent"
          initial={{ y: "100%" }}
          whileInView={{ y: "0%" }}
          viewport={{ once: true }}
          transition={{ duration: 0.9, delay: i * 0.05, ease: [0.22, 1, 0.36, 1] }}
        >
          {ch === " " ? " " : ch}
        </motion.span>
      ))}
    </motion.div>
  );
}

/** A link that leans towards the pointer when it comes close. */
export function MagneticLink({ href, className, children }: { href: string; className?: string; children: ReactNode }) {
  const reduce = useReducedMotion();
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const sx = useSpring(x, { stiffness: 250, damping: 15 });
  const sy = useSpring(y, { stiffness: 250, damping: 15 });
  return (
    <motion.span
      className="inline-block"
      style={reduce ? undefined : { x: sx, y: sy }}
      onPointerMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        x.set((e.clientX - r.left - r.width / 2) * 0.25);
        y.set((e.clientY - r.top - r.height / 2) * 0.35);
      }}
      onPointerLeave={() => { x.set(0); y.set(0); }}
    >
      <Link href={href} className={className}>{children}</Link>
    </motion.span>
  );
}
