"use client";

import { motion, useReducedMotion, type Variants } from "motion/react";
import type { ReactNode } from "react";

const EASE = [0.22, 1, 0.36, 1] as const;

const container: Variants = { hidden: {}, shown: { transition: { staggerChildren: 0.055, delayChildren: 0.04 } } };
const item: Variants = {
  hidden: { opacity: 0, y: 18, scale: 0.98 },
  shown: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.5, ease: EASE } },
};

/**
 * A grid whose children rise in one after another on mount. Change `replayKey` (e.g. the
 * active filter) to stagger the new set in again.
 */
export function StaggerGrid({ children, className, as = "div", replayKey }: { children: ReactNode; className?: string; as?: "div" | "ul"; replayKey?: string }) {
  const reduce = useReducedMotion();
  const Tag = as === "ul" ? motion.ul : motion.div;
  return (
    <Tag key={replayKey} className={className} variants={container} initial={reduce ? false : "hidden"} animate="shown">
      {children}
    </Tag>
  );
}

export function StaggerItem({ children, className, as = "div" }: { children: ReactNode; className?: string; as?: "div" | "li" }) {
  const Tag = as === "li" ? motion.li : motion.div;
  return (
    <Tag className={className} variants={item}>
      {children}
    </Tag>
  );
}
