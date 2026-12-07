import { clsx } from "clsx";
import type { CSSProperties } from "react";
import styles from "./cooking-loader.module.css";

/**
 * The flipping-pan animation from the original app. Use it inline (e.g. "the kitchen is
 * cooking") or as a full-screen overlay while a page loads.
 */
export function CookingLoader({ size = 220, label, className }: { size?: number; label?: string; className?: string }) {
  return (
    <div role="status" className={clsx("flex flex-col items-center", className)}>
      <div className={styles.root} style={{ "--size": `${size}px` } as CSSProperties} aria-hidden>
        <div className={styles.cooking}>
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className={styles.bubble} />
          ))}
          <div className={styles.area}>
            <div className={styles.sides}>
              <div className={styles.pan} />
              <div className={styles.handle} />
            </div>
            <div className={styles.pancake}>
              <div className={styles.pastry} />
            </div>
          </div>
        </div>
      </div>
      {label ? <p className="-mt-2 text-center font-semibold text-fg-muted">{label}</p> : <span className="sr-only">Loading</span>}
    </div>
  );
}

/** Full-page version for route loading states. */
export function CookingScreen({ label = "Getting things ready…" }: { label?: string }) {
  return (
    <div className="grid min-h-[60dvh] place-items-center px-5">
      <CookingLoader size={240} label={label} />
    </div>
  );
}
