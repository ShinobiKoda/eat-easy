"use client";

import { animate, motion, useInView, useMotionValue, useReducedMotion, useScroll, useSpring, useTransform, useVelocity, useAnimationFrame } from "motion/react";
import { useEffect, useRef, useState, type ReactNode } from "react";

const EASE = [0.22, 1, 0.36, 1] as const;

/** A heading whose words rise out of a mask one after another when scrolled into view. */
export function SplitHeading({ text, accent, className }: { text: string; accent?: string; className?: string }) {
  const words = text.split(" ");
  const accentWords = accent ? accent.split(" ") : [];
  return (
    <h2 className={className}>
      <span className="sr-only">{text}{accent ? ` ${accent}` : ""}</span>
      <span aria-hidden>
        {[...words.map((w) => ({ w, a: false })), ...accentWords.map((w) => ({ w, a: true }))].map(({ w, a }, i) => (
          <span key={i} className="inline-block overflow-hidden pb-[0.12em] align-bottom">
            <motion.span
              className={`inline-block ${a ? "bg-gradient-to-r from-brand-400 to-brand-500 bg-clip-text text-transparent" : ""}`}
              initial={{ y: "110%", rotate: 4 }}
              whileInView={{ y: "0%", rotate: 0 }}
              viewport={{ once: true, margin: "-60px" }}
              transition={{ duration: 0.8, delay: i * 0.06, ease: EASE }}
            >
              {w}&nbsp;
            </motion.span>
          </span>
        ))}
      </span>
    </h2>
  );
}

/** Small uppercase label with a line that draws in. */
export function Kicker({ children }: { children: ReactNode }) {
  return (
    <motion.p
      className="flex items-center gap-3 text-xs font-bold tracking-[0.3em] text-brand-400 uppercase"
      initial={{ opacity: 0 }}
      whileInView={{ opacity: 1 }}
      viewport={{ once: true }}
      transition={{ duration: 0.6 }}
    >
      <motion.span
        className="h-px w-10 origin-left bg-brand-400"
        initial={{ scaleX: 0 }}
        whileInView={{ scaleX: 1 }}
        viewport={{ once: true }}
        transition={{ duration: 0.8, ease: EASE }}
      />
      {children}
    </motion.p>
  );
}

/** Fades and lifts children in once when they scroll into view. */
export function Reveal({ children, delay = 0, className, y = 32 }: { children: ReactNode; delay?: number; className?: string; y?: number }) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-80px" }}
      transition={{ duration: 0.8, delay, ease: EASE }}
    >
      {children}
    </motion.div>
  );
}

/** A card that tilts towards the pointer and lights up where it's being hovered. */
export function TiltCard({ children, className }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const mx = useMotionValue(0.5);
  const my = useMotionValue(0.5);
  const rx = useSpring(useTransform(my, [0, 1], [7, -7]), { stiffness: 200, damping: 20 });
  const ry = useSpring(useTransform(mx, [0, 1], [-7, 7]), { stiffness: 200, damping: 20 });
  const glow = useTransform(() =>
    `radial-gradient(420px circle at ${mx.get() * 100}% ${my.get() * 100}%, rgba(255,176,29,0.16), transparent 60%)`,
  );
  return (
    <motion.div
      ref={ref}
      className={`relative [transform-style:preserve-3d] ${className ?? ""}`}
      style={reduce ? undefined : { rotateX: rx, rotateY: ry, transformPerspective: 900 }}
      onPointerMove={(e) => {
        const r = ref.current!.getBoundingClientRect();
        mx.set((e.clientX - r.left) / r.width);
        my.set((e.clientY - r.top) / r.height);
      }}
      onPointerLeave={() => { mx.set(0.5); my.set(0.5); }}
    >
      <motion.div aria-hidden className="pointer-events-none absolute inset-0 rounded-[inherit]" style={{ background: glow }} />
      {children}
    </motion.div>
  );
}

/** Counts up from zero the first time it scrolls into view. */
export function CountUp({ to, decimals = 0, prefix = "", suffix = "" }: { to: number; decimals?: number; prefix?: string; suffix?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "-40px" });
  const [v, setV] = useState(0);
  useEffect(() => {
    if (!inView) return;
    const c = animate(0, to, { duration: 1.6, ease: EASE, onUpdate: setV });
    return () => c.stop();
  }, [inView, to]);
  return <span ref={ref} className="tabular-nums">{prefix}{v.toFixed(decimals)}{suffix}</span>;
}

/**
 * A ticker whose speed follows how fast you scroll, and which flips direction when you
 * scroll back up.
 */
export function VelocityMarquee({ items, baseSpeed = 40, reverse = false, className }: { items: string[]; baseSpeed?: number; reverse?: boolean; className?: string }) {
  const reduce = useReducedMotion();
  const x = useMotionValue(0);
  const { scrollY } = useScroll();
  const velocity = useSpring(useVelocity(scrollY), { damping: 50, stiffness: 300 });
  const factor = useTransform(velocity, [-2000, 0, 2000], [-4, 0, 4], { clamp: false });
  const dir = useRef(reverse ? -1 : 1);
  const width = useRef(0);
  const rowRef = useRef<HTMLDivElement>(null);

  useAnimationFrame((_, delta) => {
    if (reduce) return;
    if (!width.current) width.current = (rowRef.current?.scrollWidth ?? 0) / 2;
    const f = factor.get();
    if (f < 0) dir.current = reverse ? 1 : -1;
    else if (f > 0) dir.current = reverse ? -1 : 1;
    let next = x.get() - dir.current * baseSpeed * (delta / 1000) * (1 + Math.abs(f));
    if (width.current) {
      if (next <= -width.current) next += width.current;
      if (next > 0) next -= width.current;
    }
    x.set(next);
  });

  const row = [...items, ...items];
  return (
    <div className={`overflow-hidden [mask-image:linear-gradient(90deg,transparent,#000_10%,#000_90%,transparent)] ${className ?? ""}`} aria-hidden>
      <motion.div ref={rowRef} className="flex w-max gap-8" style={{ x }}>
        {row.map((t, i) => (
          <span key={i} className="flex items-center gap-8 font-display text-3xl font-bold whitespace-nowrap sm:text-5xl">
            {t}
            <svg viewBox="0 0 24 24" className="size-5 text-brand-500 sm:size-7" aria-hidden><path fill="currentColor" d="M12 0l2.6 9.4L24 12l-9.4 2.6L12 24l-2.6-9.4L0 12l9.4-2.6z" /></svg>
          </span>
        ))}
      </motion.div>
    </div>
  );
}

/** Soft colour orbs drifting behind a section, moving at different speeds as you scroll. */
export function Glow({ className }: { className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const y1 = useTransform(scrollYProgress, [0, 1], [-120, 120]);
  const y2 = useTransform(scrollYProgress, [0, 1], [140, -140]);
  return (
    <div ref={ref} aria-hidden className={`pointer-events-none absolute inset-0 overflow-hidden ${className ?? ""}`}>
      <motion.div style={{ y: y1 }} className="absolute -top-20 -left-32 size-[520px] rounded-full bg-plum-500/25 blur-[120px]" />
      <motion.div style={{ y: y2 }} className="absolute -right-32 bottom-0 size-[460px] rounded-full bg-brand-500/15 blur-[120px]" />
    </div>
  );
}

/** Wraps an SVG illustration so its strokes draw in and it bobs gently once visible. */
export function DrawIn({ children }: { children: ReactNode }) {
  return (
    <motion.div
      className="draw-in"
      initial="hidden"
      whileInView="shown"
      viewport={{ once: true, margin: "-60px" }}
      variants={{ hidden: { opacity: 0, scale: 0.92 }, shown: { opacity: 1, scale: 1, transition: { duration: 0.8, ease: EASE } } }}
    >
      <motion.div animate={{ y: [0, -6, 0] }} transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}>
        {children}
      </motion.div>
    </motion.div>
  );
}
