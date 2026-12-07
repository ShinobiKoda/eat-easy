"use client";

import { DishImage } from "@/components/ui/dish-image";
import Link from "next/link";
import { Quantity } from "@/components/ui/quantity";
import { Sheet, SheetClose } from "@/components/ui/sheet";
import { formatMoney } from "@/lib/money";
import { cart, cartTotals, useCart } from "../store";
import { EmptyCartIcon } from "./empty-cart-icon";

export function CartDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const c = useCart();
  const { subtotalKobo, count } = cartTotals(c);
  const currency = c.restaurant?.currency ?? "NGN";

  return (
    <Sheet open={open} onClose={onClose} side="right" label="Your cart">
      <header className="flex items-center justify-between border-b border-line px-6 py-5">
        <div>
          <h2 className="font-display text-xl font-bold">Your cart</h2>
          {c.restaurant && <p className="text-sm text-fg-subtle">from {c.restaurant.name}</p>}
        </div>
        <SheetClose onClick={onClose} />
      </header>

      {c.lines.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-3 p-8 text-center">
          <EmptyCartIcon className="mb-1" />
          <p className="font-semibold">Your cart is empty</p>
          <p className="max-w-xs text-sm text-fg-muted">Add dishes from any kitchen to get started.</p>
          <Link href="/restaurants" onClick={onClose} className="mt-1 font-semibold text-accent hover:underline">
            Browse restaurants
          </Link>
        </div>
      ) : (
        <>
          <ul className="flex-1 divide-y divide-line overflow-y-auto px-6">
            {c.lines.map((l) => (
              <li key={l.key} className="flex gap-4 py-4">
                <div className="relative size-16 shrink-0 overflow-hidden rounded-2xl bg-fill">
                  {l.imageUrl && <DishImage src={l.imageUrl} alt="" fill sizes="64px" className="object-cover" />}
                </div>
                <div className="flex min-w-0 flex-1 flex-col gap-2">
                  <div className="flex justify-between gap-3">
                    <p className="truncate font-semibold">{l.name}</p>
                    <p className="font-semibold tabular-nums">{formatMoney(l.unitPriceKobo * l.quantity, currency)}</p>
                  </div>
                  {l.options.length > 0 && (
                    <p className="text-sm text-fg-subtle">{l.options.map((o) => o.name).join(", ")}</p>
                  )}
                  <Quantity
                    label={`Quantity of ${l.name}`}
                    value={l.quantity}
                    min={0}
                    onChange={(n) => cart.setQuantity(l.key, n)}
                  />
                </div>
              </li>
            ))}
          </ul>
          <footer className="flex flex-col gap-4 border-t border-line px-6 py-5">
            <div className="flex justify-between text-lg font-bold">
              <span>Subtotal · {count} item{count === 1 ? "" : "s"}</span>
              <span className="tabular-nums">{formatMoney(subtotalKobo, currency)}</span>
            </div>
            <p className="text-sm text-fg-subtle">Tax, tip and discounts are calculated at checkout.</p>
            <Link
              href="/checkout"
              onClick={onClose}
              className="inline-flex h-12 items-center justify-center rounded-xl bg-gradient-to-r from-brand-400 to-brand-500 font-semibold text-white shadow-sm hover:brightness-105"
            >
              Go to checkout
            </Link>
          </footer>
        </>
      )}
    </Sheet>
  );
}
