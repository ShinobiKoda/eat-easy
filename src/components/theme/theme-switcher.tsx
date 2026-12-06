"use client";

import { clsx } from "clsx";
import { motion } from "motion/react";
import { useSyncExternalStore } from "react";
import type { Theme } from "./theme";

declare global {
  interface Window {
    __setTheme?: (theme: Theme) => void;
  }
}

const OPTIONS: { value: Theme; label: string; icon: React.ReactNode }[] = [
  {
    value: "system",
    label: "System",
    icon: <path d="M3 5h18v11H3zM8 20h8M12 16v4" />,
  },
  {
    value: "light",
    label: "Light",
    icon: (
      <>
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
      </>
    ),
  },
  {
    value: "dark",
    label: "Dark",
    icon: <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" />,
  },
];

// The theme lives on <html data-theme>, set by the head script; watch it so every switcher agrees.
export function subscribeTheme(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  return () => observer.disconnect();
}
export const getTheme = () => (document.documentElement.dataset.theme as Theme | undefined) ?? "system";

/** Three-way System / Light / Dark switch. */
export function ThemeSwitcher({ className }: { className?: string }) {
  const theme = useSyncExternalStore(subscribeTheme, getTheme, () => "system" as Theme);

  return (
    <div role="radiogroup" aria-label="Colour theme" className={clsx("inline-flex gap-1 rounded-full bg-white/5 p-1 ring-1 ring-white/10", className)}>
      {OPTIONS.map((o) => {
        const active = theme === o.value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={active}
            aria-label={o.label}
            title={o.label}
            onClick={() => window.__setTheme?.(o.value)}
            className={clsx("relative grid size-8 place-items-center rounded-full transition-colors", active ? "text-white" : "text-ink-400 hover:text-ink-100")}
          >
            {active && (
              <motion.span
                layoutId="theme-pill"
                className="absolute inset-0 rounded-full bg-gradient-to-br from-brand-400 to-brand-500"
                transition={{ type: "spring", stiffness: 500, damping: 35 }}
              />
            )}
            <svg viewBox="0 0 24 24" className="relative size-4" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              {o.icon}
            </svg>
          </button>
        );
      })}
    </div>
  );
}
