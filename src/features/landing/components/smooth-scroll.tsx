"use client";

import Lenis from "lenis";
import "lenis/dist/lenis.css";
import { useEffect } from "react";

/**
 * Inertial smooth scrolling for the landing page. Lenis still moves the real window
 * scroll, so Motion's useScroll, sticky sections and anchor links all keep working.
 * Skipped for people who ask for reduced motion.
 */
export function SmoothScroll() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const lenis = new Lenis({ autoRaf: true, lerp: 0.09, wheelMultiplier: 1, anchors: true });
    return () => lenis.destroy();
  }, []);
  return null;
}
