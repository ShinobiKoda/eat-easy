"use client";

import { useState } from "react";
import { cartTotals, useCart } from "../store";
import { CartDrawer } from "./cart-drawer";

export function CartButton() {
  const [open, setOpen] = useState(false);
  const { count } = cartTotals(useCart());

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={`Open cart, ${count} item${count === 1 ? "" : "s"}`}
        className="relative grid size-11 place-items-center rounded-full bg-white text-ink-800 shadow-sm ring-1 ring-ink-100 transition hover:ring-plum-300 dark:bg-ink-800 dark:text-ink-50 dark:ring-ink-700"
      >
        <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
          <path d="M3 4h2l2.4 11.2a2 2 0 0 0 2 1.6h7.7a2 2 0 0 0 2-1.5L21 8H6" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="10" cy="20" r="1.3" />
          <circle cx="17" cy="20" r="1.3" />
        </svg>
        {count > 0 && (
          <span className="absolute -top-1 -right-1 grid min-w-5 place-items-center rounded-full bg-brand-500 px-1 text-xs font-bold text-white">
            {count}
          </span>
        )}
      </button>
      <CartDrawer open={open} onClose={() => setOpen(false)} />
    </>
  );
}
