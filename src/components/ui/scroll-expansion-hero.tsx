"use client";

import Image from "next/image";
import { useRef, type ReactNode } from "react";
import { motion, useReducedMotion, useScroll, useSpring, useTransform } from "motion/react";

/*
 * Scroll-expanding media hero. A framed photo sits in the middle of the screen over a
 * full-bleed backdrop; as you scroll, the frame grows to fill the window, the backdrop
 * fades, and the two halves of the title slide apart. Driven by the page's own scroll
 * through a sticky stage (no wheel hijacking), so keyboard, touch and scrollbars all
 * work. Reduced motion shows the expanded state straight away.
 */

type Props = {
  mediaSrc: string;
  mediaAlt: string;
  bgImageSrc: string;
  /** The title is split on its first space: the first word slides left, the rest right. */
  title: string;
  eyebrow?: string;
  hint?: string;
  /** Initial action shown below the scroll hint before expansion. */
  cta?: ReactNode;
  /** Sits over the fully expanded photo. */
  overlay?: ReactNode;
  children?: ReactNode;
};

export function ScrollExpandMedia({ mediaSrc, mediaAlt, bgImageSrc, title, eyebrow, hint, cta, overlay, children }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion() ?? false;
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const p = useSpring(scrollYProgress, { stiffness: 500, damping: 60, mass: 0.2, restDelta: 0.0005 });

  // Reveal a full-screen photo through a shrinking inset: clip-path is paint-only, so no layout per frame.
  const clip = useTransform(p, [0, 0.6], [0, 1]);
  const clipPath = useTransform(clip, (t) => {
    const x = `calc((50vw - min(150px, 35vw)) * ${(1 - t).toFixed(4)})`;
    const y = `calc((50svh - min(200px, 27.5svh)) * ${(1 - t).toFixed(4)})`;
    return `inset(${y} ${x} round ${(28 * (1 - t)).toFixed(1)}px)`;
  });
  const mediaScale = useTransform(p, [0, 0.6], [1.15, 1]);
  const bgOpacity = useTransform(p, [0, 0.5], [1, 0]);
  const shade = useTransform(p, [0, 0.6, 0.75], [0.55, 0.3, 0.55]);
  const left = useTransform(p, [0, 0.6], ["0vw", "-70vw"]);
  const right = useTransform(p, [0, 0.6], ["0vw", "70vw"]);
  const overlayOpacity = useTransform(p, [0.6, 0.78, 0.9, 1], [0, 1, 1, 0]);
  const fadeOut = useTransform(p, [0.88, 1], [0, 1]);
  const overlayY = useTransform(p, [0.6, 0.78], [32, 0]);

  const [first, ...rest] = title.split(" ");

  return (
    <div ref={ref} className="relative" style={{ height: reduce ? "100svh" : "280svh" }}>
      <div className="sticky top-0 h-svh overflow-hidden bg-ink-900">
        <motion.div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-[45svh] bg-gradient-to-b from-transparent to-[#212134]" style={{ opacity: reduce ? 0 : fadeOut }} />
        <motion.div className="absolute inset-0" style={{ opacity: reduce ? 0 : bgOpacity }}>
          <Image src={bgImageSrc} alt="" fill priority unoptimized sizes="100vw" className="object-cover" />
          <div className="absolute inset-0 bg-gradient-to-b from-ink-900/60 via-ink-900/30 to-ink-900/80" />
        </motion.div>

        <motion.div className="absolute inset-0 will-change-[clip-path]" style={reduce ? undefined : { clipPath }}>
          <motion.div className="absolute inset-0" style={reduce ? undefined : { scale: mediaScale }}>
            <Image src={mediaSrc} alt={mediaAlt} fill priority unoptimized sizes="100vw" className="object-cover" />
          </motion.div>
          <motion.div className="absolute inset-0 bg-ink-900" style={{ opacity: reduce ? 0.4 : shade }} />
        </motion.div>

        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-2 px-5 text-center">
          {eyebrow && (
            <motion.p style={{ x: reduce ? 0 : left }} className="mb-2 text-sm font-semibold tracking-[0.3em] text-brand-400 uppercase">
              {eyebrow}
            </motion.p>
          )}
          <h1 className="sr-only">{title}</h1>
          <motion.p
            style={{ x: reduce ? 0 : left }}
            aria-hidden
            className="font-display text-6xl leading-none font-bold tracking-tight text-white sm:text-8xl lg:text-9xl"
          >
            {first}
          </motion.p>
          <motion.p
            style={{ x: reduce ? 0 : right }}
            aria-hidden
            className="font-display text-6xl leading-none font-bold tracking-tight text-transparent sm:text-8xl lg:text-9xl [-webkit-text-stroke:2px_#ffb01d]"
          >
            {rest.join(" ")}
          </motion.p>
          {hint && !reduce && (
            <motion.p style={{ x: right, opacity: bgOpacity }} className="mt-8 flex items-center gap-2 text-sm font-semibold text-ink-200">
              <span className="inline-block h-8 w-5 rounded-full border-2 border-ink-300 p-1">
                <span className="block size-1.5 animate-bounce rounded-full bg-brand-400" />
              </span>
              {hint}
            </motion.p>
          )}
          {cta && (
            <motion.div style={reduce ? undefined : { opacity: bgOpacity }} className="pointer-events-auto mt-6">
              {cta}
            </motion.div>
          )}
        </div>

        {overlay && (
          <motion.div
            className="absolute inset-0 flex items-end px-5 pb-16 sm:px-10 lg:px-16"
            style={reduce ? undefined : { opacity: overlayOpacity, y: overlayY }}
          >
            {overlay}
          </motion.div>
        )}
      </div>
      {children}
    </div>
  );
}
