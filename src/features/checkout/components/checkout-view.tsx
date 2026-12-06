"use client";

import { clsx } from "clsx";
import Image from "next/image";
import { DishImage } from "@/components/ui/dish-image";
import Link from "next/link";
import { useEffect, useMemo, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { FormMessage } from "@/components/ui/field";
import { Quantity } from "@/components/ui/quantity";
import { cart, cartTotals, useCart } from "@/features/cart/store";
import { formatMoney } from "@/lib/money";
import { getQuote, placeOrder } from "../actions";
import type { CheckoutInput, Quote } from "../schemas";

export type AvailableCoupon = { code: string; description: string; expiresAt: string };

const TIPS = [0, 5, 10, 15] as const;

export function CheckoutView({ coupons }: { coupons: AvailableCoupon[] }) {
  const c = useCart();
  const { subtotalKobo: displaySubtotal } = cartTotals(c);
  const currency = c.restaurant?.currency ?? "NGN";

  const [tipPercent, setTipPercent] = useState<number>(0);
  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<string | undefined>();
  const [notes, setNotes] = useState("");
  const [quote, setQuote] = useState<Quote | null>(null);
  const [quoteError, setQuoteError] = useState<string>();
  const [couponError, setCouponError] = useState<string>();
  const [payError, setPayError] = useState<string>();
  const [quoting, startQuote] = useTransition();
  const [paying, startPay] = useTransition();

  const tipKobo = Math.round((displaySubtotal * tipPercent) / 100);

  const input = useMemo<CheckoutInput | null>(() => {
    if (!c.restaurant || c.lines.length === 0) return null;
    return {
      restaurantId: c.restaurant.id,
      items: c.lines.map((l) => ({ menuItemId: l.menuItemId, quantity: l.quantity, optionIds: l.options.map((o) => o.id) })),
      couponCode: appliedCoupon,
      tipKobo,
      notes: notes || undefined,
    };
  }, [c, appliedCoupon, tipKobo, notes]);

  // Re-quote from the server whenever the cart, coupon or tip changes (notes don't affect price).
  const quoteKey = input ? JSON.stringify({ ...input, notes: undefined }) : null;
  useEffect(() => {
    if (!quoteKey) return;
    let cancelled = false;
    startQuote(async () => {
      const res = await getQuote(JSON.parse(quoteKey));
      if (cancelled) return;
      if (res.ok) {
        setQuote(res.quote);
        setQuoteError(undefined);
        setCouponError(undefined);
      } else if (res.field === "coupon") {
        setCouponError(res.error);
        setAppliedCoupon(undefined);
      } else {
        setQuote(null);
        setQuoteError(res.error);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [quoteKey]);

  function applyCoupon(code: string) {
    const normalized = code.trim().toUpperCase();
    if (!normalized) return;
    setCouponInput(normalized);
    setCouponError(undefined);
    setAppliedCoupon(normalized);
  }

  function pay() {
    if (!input) return;
    setPayError(undefined);
    startPay(async () => {
      const res = await placeOrder(input);
      if (!res.ok) {
        if (res.field === "coupon") {
          setCouponError(res.error);
          setAppliedCoupon(undefined);
        } else setPayError(res.error);
        return;
      }
      cart.clear();
      window.location.assign(res.paymentUrl);
    });
  }

  if (!c.restaurant || c.lines.length === 0) {
    return (
      <div className="flex flex-col items-center gap-4 rounded-3xl bg-white p-12 text-center shadow-sm ring-1 ring-ink-100 dark:bg-ink-800 dark:ring-ink-700">
        <Image src="/images/cart-img.png" alt="" width={140} height={140} />
        <p className="text-lg font-semibold">Your cart is empty</p>
        <Link href="/restaurants" className="font-semibold text-plum-500 hover:underline">Browse restaurants</Link>
      </div>
    );
  }

  const card = "rounded-3xl bg-white p-6 shadow-sm ring-1 ring-ink-100 dark:bg-ink-800 dark:ring-ink-700";

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
      <div className="flex flex-col gap-6">
        <section className={card}>
          <div className="mb-4 flex items-baseline justify-between">
            <h2 className="font-display text-xl font-bold">Your order</h2>
            <Link href={`/restaurants/${c.restaurant.slug}`} className="text-sm font-semibold text-plum-500 hover:underline">
              Add more from {c.restaurant.name}
            </Link>
          </div>
          <ul className="divide-y divide-ink-100 dark:divide-ink-700">
            {c.lines.map((l) => (
              <li key={l.key} className="flex items-center gap-4 py-4">
                <div className="relative size-16 shrink-0 overflow-hidden rounded-2xl bg-ink-100">
                  {l.imageUrl && <DishImage src={l.imageUrl} alt="" fill sizes="64px" className="object-cover" />}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{l.name}</p>
                  {l.options.length > 0 && <p className="text-sm text-ink-500">{l.options.map((o) => o.name).join(", ")}</p>}
                </div>
                <Quantity label={`Quantity of ${l.name}`} value={l.quantity} min={0} onChange={(n) => cart.setQuantity(l.key, n)} />
                <p className="w-24 text-right font-semibold tabular-nums">{formatMoney(l.unitPriceKobo * l.quantity, currency)}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className={card}>
          <h2 className="mb-4 font-display text-xl font-bold">Discount code</h2>
          <form
            className="flex gap-3"
            onSubmit={(e) => {
              e.preventDefault();
              applyCoupon(couponInput);
            }}
          >
            <label className="flex-1">
              <span className="sr-only">Discount code</span>
              <input
                value={couponInput}
                onChange={(e) => setCouponInput(e.target.value)}
                placeholder="Enter code"
                aria-invalid={couponError ? true : undefined}
                className="h-12 w-full rounded-xl border border-ink-200 bg-white px-4 uppercase outline-none focus:border-plum-500 focus:ring-2 focus:ring-plum-100 dark:border-ink-700 dark:bg-ink-900"
              />
            </label>
            {appliedCoupon && !couponError ? (
              <Button type="button" variant="secondary" onClick={() => { setAppliedCoupon(undefined); setCouponInput(""); }}>Remove</Button>
            ) : (
              <Button type="submit" variant="secondary">Apply</Button>
            )}
          </form>
          {couponError && <p className="mt-2 text-sm text-red-600" role="alert">{couponError}</p>}
          {appliedCoupon && !couponError && quote && quote.discountKobo > 0 && (
            <p className="mt-2 text-sm font-semibold text-emerald-600">
              {appliedCoupon} applied: you save {formatMoney(quote.discountKobo, currency)}
            </p>
          )}
          {coupons.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-2">
              {coupons.map((cp) => (
                <button
                  key={cp.code}
                  type="button"
                  onClick={() => applyCoupon(cp.code)}
                  className="rounded-2xl border border-dashed border-brand-400 bg-brand-50 px-4 py-2 text-left text-sm transition hover:bg-brand-400/20 dark:bg-ink-900"
                >
                  <span className="block font-bold text-brand-600">{cp.code}</span>
                  <span className="text-ink-600 dark:text-ink-300">{cp.description}</span>
                </button>
              ))}
            </div>
          )}
        </section>

        <section className={card}>
          <h2 className="mb-4 font-display text-xl font-bold">Tip the kitchen</h2>
          <div className="grid grid-cols-4 gap-2" role="radiogroup" aria-label="Tip">
            {TIPS.map((p) => (
              <button
                key={p}
                type="button"
                role="radio"
                aria-checked={tipPercent === p}
                onClick={() => setTipPercent(p)}
                className={clsx(
                  "h-12 rounded-xl font-semibold transition",
                  tipPercent === p ? "bg-plum-500 text-white" : "bg-ink-50 text-ink-700 hover:bg-plum-50 dark:bg-ink-900 dark:text-ink-200 dark:hover:bg-ink-700",
                )}
              >
                {p === 0 ? "No tip" : `${p}%`}
              </button>
            ))}
          </div>
          <label className="mt-5 flex flex-col gap-2">
            <span className="text-sm font-semibold text-ink-700 dark:text-ink-200">Notes for the kitchen (optional)</span>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value.slice(0, 500))}
              rows={2}
              placeholder="Allergies, no onions, extra spicy…"
              className="rounded-xl border border-ink-200 bg-white p-4 outline-none focus:border-plum-500 focus:ring-2 focus:ring-plum-100 dark:border-ink-700 dark:bg-ink-900"
            />
          </label>
        </section>
      </div>

      <aside className="lg:sticky lg:top-24 lg:self-start">
        <section className={clsx(card, "flex flex-col gap-4")}>
          <h2 className="font-display text-xl font-bold">Summary</h2>
          <dl className={clsx("flex flex-col gap-2 transition", quoting && "opacity-60")} aria-busy={quoting}>
            <Row label="Subtotal" value={quote?.subtotalKobo} currency={currency} />
            {!!quote?.discountKobo && <Row label="Discount" value={-quote.discountKobo} currency={currency} accent />}
            <Row label="VAT" value={quote?.taxKobo} currency={currency} />
            <Row label="Tip" value={quote?.tipKobo} currency={currency} />
            <div className="my-2 h-px bg-ink-100 dark:bg-ink-700" />
            <Row label="Total" value={quote?.totalKobo} currency={currency} bold />
          </dl>
          <FormMessage>{quoteError ?? payError}</FormMessage>
          <Button onClick={pay} pending={paying} disabled={!quote || quoting || !!quoteError}>
            Pay {quote ? formatMoney(quote.totalKobo, currency) : ""}
          </Button>
          <p className="text-center text-xs text-ink-500">Secure payment by Paystack. Card, bank transfer and USSD accepted.</p>
        </section>
      </aside>
    </div>
  );
}

function Row({ label, value, currency, bold, accent }: { label: string; value?: number; currency: string; bold?: boolean; accent?: boolean }) {
  return (
    <div className={clsx("flex justify-between", bold && "text-lg font-bold", accent && "text-emerald-600")}>
      <dt>{label}</dt>
      <dd className="tabular-nums">{value === undefined ? <span className="inline-block h-4 w-16 animate-pulse rounded bg-ink-100" /> : formatMoney(value, currency)}</dd>
    </div>
  );
}
