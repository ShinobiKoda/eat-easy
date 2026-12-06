"use client";

/*
 * A scroll-dealt deck of restaurants, adapted from Aakash Mehra's "Project Deck".
 * Each card is a full photo of the place. As you scroll, the next card rises from below
 * tilted towards you and out of focus, then flattens and sharpens as it lands; the cards
 * underneath lift, shrink a touch and dim. The bottom-right corner of each card is cut
 * away to hold the link into that restaurant's menu.
 */

import Image from "next/image";
import Link from "next/link";
import { useRef } from "react";
import { MotionConfig, motion, useReducedMotion, useScroll, useSpring, useTransform, type MotionValue } from "motion/react";

export type DeckCard = {
  href: string;
  name: string;
  /** Short line under the name on the visit button. */
  meta: string;
  summary: string;
  image: string;
  /** Up to three short tags shown on the card. */
  tags?: string[];
  accent: string;
};

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const easeOut = (t: number) => 1 - (1 - t) ** 3;
const ENTER = 0.72;

function arrived(j: number, v: number, count: number) {
  if (j <= 0) return 1;
  const span = Math.max(1, count - 1);
  return easeOut(clamp01((v * span - (j - 1)) / ENTER));
}

export function RestaurantDeck({ cards, ground = "#f6f6f9" }: { cards: DeckCard[]; ground?: string }) {
  const deck = useRef<HTMLElement>(null);
  const reduce = useReducedMotion() ?? false;
  const count = cards.length;
  const { scrollYProgress } = useScroll({ target: deck, offset: ["start start", "end end"] });
  const progress = useSpring(scrollYProgress, { stiffness: 500, damping: 60, mass: 0.2, restDelta: 0.0005 });

  return (
    <MotionConfig reducedMotion="user">
      <section ref={deck} aria-label="Restaurants" className="relative w-full" style={{ height: `${Math.max(1, count) * 100}svh` }}>
        <div className="sticky top-0 grid h-svh place-items-center overflow-hidden px-5 [perspective:1800px] sm:px-10 lg:px-14">
          {cards.map((c, i) => (
            <Card key={c.href} c={c} i={i} count={count} progress={progress} still={reduce} ground={ground} />
          ))}
        </div>
      </section>
    </MotionConfig>
  );
}

function Card({ c, i, count, progress, still, ground }: {
  c: DeckCard; i: number; count: number; progress: MotionValue<number>; still: boolean; ground: string;
}) {
  const above = (v: number) => {
    let n = 0;
    for (let j = i + 1; j < count; j++) n += arrived(j, v, count);
    return Math.min(3, n);
  };
  const y = useTransform(progress, (v) => `${(1 - arrived(i, v, count)) * 108 - above(v) * 5}svh`);
  const rotateX = useTransform(progress, (v) => -(1 - arrived(i, v, count)) * 30 + above(v) * 5);
  const scale = useTransform(progress, (v) => 0.9 + 0.1 * arrived(i, v, count) - above(v) * 0.05);
  const dim = useTransform(progress, (v) => above(v) * 0.15);
  const stillY = useTransform(progress, (v) => (arrived(i, v, count) >= 0.5 ? "0svh" : "110svh"));

  return (
    <motion.article
      aria-label={`${c.name}: ${c.summary}`}
      className="col-start-1 row-start-1 mt-[6svh] w-[min(100%,calc(78svh*16/9),1280px)] origin-[50%_25%] will-change-transform"
      style={{ zIndex: i + 1, ...(still ? { y: stillY } : { y, rotateX, scale }) }}
    >
      <div className="relative overflow-hidden rounded-[28px] shadow-[0_50px_90px_-35px_rgba(0,0,0,0.8)] ring-1 ring-white/10" style={{ background: ground }}>
        <div className="relative aspect-[16/9] w-full max-sm:aspect-[4/5]">
          <Image src={c.image} alt="" fill unoptimized sizes="(max-width: 1280px) 100vw, 1280px" className="object-cover" loading={i < 2 ? "eager" : "lazy"} />
          <div className="absolute inset-0 bg-gradient-to-t from-ink-900/85 via-ink-900/20 to-transparent" />
          <div className="absolute top-0 left-0 flex flex-col gap-3 p-6 sm:p-10">
            <span className="w-fit rounded-full bg-white/15 px-3 py-1 text-xs font-semibold tracking-[0.2em] text-white uppercase backdrop-blur">
              {String(i + 1).padStart(2, "0")} / {String(count).padStart(2, "0")}
            </span>
          </div>
          <div className="absolute bottom-0 left-0 flex max-w-xl flex-col gap-3 p-6 pr-40 sm:p-10 sm:pr-72">
            <h3 className="font-display text-3xl font-bold tracking-tight text-white sm:text-5xl">{c.name}</h3>
            <p className="line-clamp-2 text-sm text-ink-100 sm:text-base">{c.summary}</p>
            {c.tags && (
              <ul className="hidden flex-wrap gap-2 sm:flex">
                {c.tags.map((t) => (
                  <li key={t} className="rounded-full border border-white/25 px-3 py-1 text-xs font-semibold text-white">{t}</li>
                ))}
              </ul>
            )}
          </div>
        </div>
        <Visit c={c} ground={ground} />
        <motion.div aria-hidden className="pointer-events-none absolute inset-0 bg-ink-900" style={{ opacity: still ? 0 : dim }} />
      </div>
    </motion.article>
  );
}

function Visit({ c, ground }: { c: DeckCard; ground: string }) {
  const R = 18;
  const corner = (
    <svg aria-hidden width={R} height={R} viewBox={`0 0 ${R} ${R}`} className="block">
      <path d={`M${R} 0 V${R} H0 A${R} ${R} 0 0 0 ${R} 0 Z`} fill={ground} />
    </svg>
  );
  return (
    <div className="absolute right-0 bottom-0 z-10">
      <div className="absolute right-0 bottom-full">{corner}</div>
      <div className="absolute right-full bottom-0">{corner}</div>
      <Link
        href={c.href}
        aria-label={`See the ${c.name} menu`}
        className="group flex items-center gap-4 rounded-tl-[20px] py-3 pr-1 pl-5 text-white outline-none sm:gap-5 sm:py-4 sm:pl-7"
        style={{ background: ground }}
      >
        <span className="flex flex-col leading-tight">
          <span className="text-base font-bold tracking-tight sm:text-lg">See the menu</span>
          <span className="text-sm text-ink-300 underline-offset-4 group-hover:underline group-focus-visible:underline">{c.meta}</span>
        </span>
        <span
          className="grid size-11 place-items-center rounded-full text-white transition-transform duration-200 ease-out group-hover:rotate-45 group-focus-visible:outline-2 group-focus-visible:outline-offset-2 group-active:scale-90 sm:size-[52px]"
          style={{ background: c.accent, outlineColor: c.accent }}
        >
          <svg viewBox="0 0 24 24" className="size-5 sm:size-6" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M7 17 17 7M8 7h9v9" />
          </svg>
        </span>
      </Link>
    </div>
  );
}
