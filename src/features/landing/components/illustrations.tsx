"use client";

/* Animated illustrations for the "how it works" steps, drawn in the brand palette for a dark page. */

import { motion } from "motion/react";

const inView = { initial: "hidden", whileInView: "shown", viewport: { once: true, margin: "-60px" } } as const;
const loop = { repeat: Infinity, repeatType: "loop" as const };

export function BrowseArt() {
  const tiles = ["#ffb01d", "#ff7b2c", "#8981ae", "#c4c0d7"];
  return (
    <motion.svg viewBox="0 0 220 160" className="h-auto w-full" aria-hidden {...inView}>
      <rect x="40" y="14" width="140" height="132" rx="18" fill="#32324d" stroke="#4a4a6a" strokeWidth="2" />
      <rect x="54" y="30" width="112" height="14" rx="7" fill="#4a4a6a" />
      <motion.rect x="66" y="34" height="6" rx="3" fill="#8e8ea9" variants={{ hidden: { width: 0 }, shown: { width: 60, transition: { duration: 1, delay: 0.3 } } }} />
      {tiles.map((c, k) => {
        const row = Math.floor(k / 2), col = k % 2;
        return (
          <motion.g
            key={k}
            variants={{ hidden: { opacity: 0, y: 12 }, shown: { opacity: 1, y: 0, transition: { delay: 0.5 + k * 0.12, duration: 0.5 } } }}
          >
            <g transform={`translate(${54 + col * 58} ${54 + row * 44})`}>
              <rect width="52" height="38" rx="10" fill={k === 0 ? "#4a3a3a" : "#2c2c45"} stroke={k === 0 ? "#ff7b2c" : "none"} strokeWidth="1.5" />
              <circle cx="16" cy="19" r="10" fill={c} />
              <rect x="30" y="13" width="16" height="4" rx="2" fill="#666687" />
              <rect x="30" y="21" width="10" height="4" rx="2" fill="#4a4a6a" />
            </g>
          </motion.g>
        );
      })}
      <motion.g animate={{ x: [30, 0, 0, 30], y: [20, 0, 0, 20] }} transition={{ duration: 4, times: [0, 0.3, 0.7, 1], ease: "easeInOut", ...loop }}>
        <motion.circle cx="70" cy="74" r="10" fill="none" stroke="#ffb01d" strokeWidth="2"
          animate={{ scale: [0, 0, 1.6], opacity: [0, 0.9, 0] }} transition={{ duration: 4, times: [0, 0.32, 0.5], ...loop }} />
        <path d="M66 70l14 26 5-12 12-3z" fill="#fff" stroke="#212134" strokeWidth="2" strokeLinejoin="round" />
      </motion.g>
    </motion.svg>
  );
}

export function PayArt() {
  return (
    <motion.svg viewBox="0 0 220 160" className="h-auto w-full" aria-hidden {...inView}>
      <motion.g variants={{ hidden: { x: -30, opacity: 0, rotate: -8 }, shown: { x: 0, opacity: 1, rotate: 0, transition: { duration: 0.8, ease: [0.22, 1, 0.36, 1] } } }}>
        <rect x="30" y="36" width="150" height="96" rx="16" fill="url(#card)" />
        <defs>
          <linearGradient id="card" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#7a6fb0" />
            <stop offset="1" stopColor="#4a4a6a" />
          </linearGradient>
        </defs>
        <rect x="30" y="58" width="150" height="16" fill="#32324d" />
        <rect x="46" y="92" width="44" height="10" rx="5" fill="#c4c0d7" />
        <rect x="46" y="108" width="28" height="8" rx="4" fill="#8981ae" />
        <circle cx="152" cy="106" r="12" fill="#ffb01d" opacity=".9" />
        <circle cx="140" cy="106" r="12" fill="#ff7b2c" opacity=".9" />
        <motion.rect x="30" y="36" width="40" height="96" fill="#fff" opacity=".12"
          animate={{ x: [-40, 190] }} transition={{ duration: 2.2, repeat: Infinity, repeatDelay: 1.6, ease: "easeInOut" }} style={{ clipPath: "inset(0 round 16px)" }} />
      </motion.g>
      <motion.g variants={{ hidden: { scale: 0 }, shown: { scale: 1, transition: { delay: 0.7, type: "spring", stiffness: 300, damping: 14 } } }} style={{ originX: "172px", originY: "40px" }}>
        <circle cx="172" cy="40" r="22" fill="#212134" stroke="#ff7b2c" strokeWidth="2" />
        <motion.path d="M162 41l7 7 14-15" fill="none" stroke="#ffb01d" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"
          variants={{ hidden: { pathLength: 0 }, shown: { pathLength: 1, transition: { delay: 1, duration: 0.5 } } }} />
      </motion.g>
    </motion.svg>
  );
}

export function TrackArt() {
  const route = "M44 118c26-6 22-44 56-46s34-36 72-40";
  return (
    <motion.svg viewBox="0 0 220 160" className="h-auto w-full" aria-hidden {...inView}>
      <rect x="20" y="20" width="180" height="120" rx="18" fill="#2c2c45" />
      {[50, 80, 110].map((y) => <path key={y} d={`M20 ${y}h180`} stroke="#32324d" strokeWidth="1" />)}
      {[70, 120, 170].map((x) => <path key={x} d={`M${x} 20v120`} stroke="#32324d" strokeWidth="1" />)}
      <path d={route} fill="none" stroke="#4a4a6a" strokeWidth="10" strokeLinecap="round" />
      <motion.path d={route} fill="none" stroke="url(#route)" strokeWidth="5" strokeLinecap="round"
        variants={{ hidden: { pathLength: 0 }, shown: { pathLength: 1, transition: { duration: 2, delay: 0.3, ease: "easeInOut" } } }} />
      <defs>
        <linearGradient id="route" x1="0" x2="1">
          <stop offset="0" stopColor="#ffb01d" />
          <stop offset="1" stopColor="#ff7b2c" />
        </linearGradient>
      </defs>
      <circle cx="44" cy="118" r="7" fill="#8981ae" />
      <motion.circle cx="44" cy="118" r="7" fill="none" stroke="#8981ae" strokeWidth="2"
        animate={{ r: [7, 18], opacity: [0.8, 0] }} transition={{ duration: 1.6, repeat: Infinity }} />
      <motion.g variants={{ hidden: { y: -30, opacity: 0 }, shown: { y: 0, opacity: 1, transition: { delay: 2.2, type: "spring", stiffness: 260, damping: 12 } } }}>
        <path d="M172 4c-7 0-12 5-12 12 0 9 12 22 12 22s12-13 12-22c0-7-5-12-12-12z" fill="#ff7b2c" />
        <circle cx="172" cy="16" r="5" fill="#fff" />
      </motion.g>
    </motion.svg>
  );
}
