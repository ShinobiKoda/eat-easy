"use client";

import { clsx } from "clsx";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { DishImage } from "@/components/ui/dish-image";
import { FormMessage } from "@/components/ui/field";
import { Quantity } from "@/components/ui/quantity";
import { EmptyCartIcon } from "@/features/cart/components/empty-cart-icon";
import { cart, cartTotals, useCart } from "@/features/cart/store";
import { AddressForm } from "@/features/profile/components/address-form";
import type { SavedAddress } from "@/features/profile/data";
import { MAX_ADDRESSES } from "@/features/profile/schemas";
import { estimateEta, generateScheduleSlots } from "@/lib/geo";
import { formatMoney } from "@/lib/money";
import { getQuote, placeOrder } from "../actions";
import type { CheckoutInput, Quote } from "../schemas";

export type AvailableCoupon = { code: string; description: string; expiresAt: string; minSubtotalKobo: number };

const TIPS = [0, 5, 10, 15] as const;

type Props = {
  isGuest: boolean;
  isPaystackTestMode: boolean;
  coupons: AvailableCoupon[];
  addresses: SavedAddress[];
  restaurantAddresses: Record<string, string>;
  restaurantCoords: Record<string, { latitude: number | null; longitude: number | null }>;
  serverNowMs: number;
  initialCoupon?: string;
};

export function CheckoutView({
  isGuest,
  isPaystackTestMode,
  coupons,
  addresses,
  restaurantAddresses,
  restaurantCoords,
  serverNowMs,
  initialCoupon,
}: Props) {
  const router = useRouter();
  const c = useCart();
  const { subtotalKobo: displaySubtotal } = cartTotals(c);
  const currency = c.restaurant?.currency ?? "NGN";

  const [guestEmail, setGuestEmail] = useState("");
  const [guestName, setGuestName] = useState("");
  const [guestDeliveryAddress, setGuestDeliveryAddress] = useState("");
  const [guestEmailError, setGuestEmailError] = useState<string>();
  const [copiedCard, setCopiedCard] = useState(false);

  const [fulfillment, setFulfillment] = useState<"delivery" | "pickup">("delivery");
  const [selectedAddressId, setSelectedAddressId] = useState<string | undefined>(
    () => addresses.find((a) => a.isDefault)?.id ?? addresses[0]?.id,
  );
  const [extraAddress, setExtraAddress] = useState<SavedAddress | null>(null);
  const [addingAddress, setAddingAddress] = useState(false);
  const [addressError, setAddressError] = useState<string>();

  const scheduleSlots = useMemo(() => generateScheduleSlots(serverNowMs, 12), [serverNowMs]);
  const [scheduleMode, setScheduleMode] = useState<"asap" | "scheduled">("asap");
  const [scheduledSlotIso, setScheduledSlotIso] = useState<string>(() => scheduleSlots[0]?.iso ?? "");
  const [scheduleError, setScheduleError] = useState<string>();

  const [tipPercent, setTipPercent] = useState<number>(0);
  const [couponInput, setCouponInput] = useState(initialCoupon ?? "");
  const [appliedCoupon, setAppliedCoupon] = useState<string | undefined>(initialCoupon);
  const [notes, setNotes] = useState("");
  const [quote, setQuote] = useState<Quote | null>(null);
  const [quoteError, setQuoteError] = useState<string>();
  const [couponError, setCouponError] = useState<string>();
  const [payError, setPayError] = useState<string>();
  const [quoteRetry, setQuoteRetry] = useState(0);
  const [quoting, startQuote] = useTransition();
  const [paying, startPay] = useTransition();

  const allAddresses = useMemo(() => {
    if (!extraAddress || addresses.some((a) => a.id === extraAddress.id)) return addresses;
    return [extraAddress, ...addresses];
  }, [addresses, extraAddress]);

  const activeAddressId =
    selectedAddressId && allAddresses.some((a) => a.id === selectedAddressId)
      ? selectedAddressId
      : (allAddresses.find((a) => a.isDefault)?.id ?? allAddresses[0]?.id);
  const activeAddress = allAddresses.find((a) => a.id === activeAddressId) ?? null;

  const tipKobo = Math.round((displaySubtotal * tipPercent) / 100);

  const input = useMemo<CheckoutInput | null>(() => {
    if (!c.restaurant || c.lines.length === 0) return null;
    return {
      restaurantId: c.restaurant.id,
      items: c.lines.map((l) => ({ menuItemId: l.menuItemId, quantity: l.quantity, optionIds: l.options.map((o) => o.id) })),
      couponCode: appliedCoupon,
      tipKobo,
      addressId: !isGuest && fulfillment === "delivery" ? activeAddressId : undefined,
      guestEmail: isGuest && guestEmail.trim() ? guestEmail.trim() : undefined,
      guestName: isGuest && guestName.trim() ? guestName.trim() : undefined,
      deliveryAddress:
        isGuest && fulfillment === "delivery" && guestDeliveryAddress.trim()
          ? guestDeliveryAddress.trim()
          : undefined,
      notes: notes || undefined,
      scheduledFor: scheduleMode === "scheduled" && scheduledSlotIso ? scheduledSlotIso : undefined,
    };
  }, [
    c,
    appliedCoupon,
    tipKobo,
    isGuest,
    fulfillment,
    activeAddressId,
    guestEmail,
    guestName,
    guestDeliveryAddress,
    notes,
    scheduleMode,
    scheduledSlotIso,
  ]);

  // Re-quote from the server whenever the cart, coupon or tip changes (notes/address/guest info/schedule don't affect price).
  const quoteKey = input
    ? JSON.stringify({
        restaurantId: input.restaurantId,
        items: input.items,
        couponCode: input.couponCode,
        tipKobo: input.tipKobo,
      })
    : null;
  useEffect(() => {
    if (!quoteKey) return;
    let cancelled = false;
    startQuote(async () => {
      if (typeof navigator !== "undefined" && navigator.onLine === false) {
        if (!cancelled) setQuoteError("You're offline. Reconnect to refresh your quote.");
        return;
      }
      try {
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
      } catch {
        if (!cancelled) {
          setQuoteError("Network error while calculating your total. Tap Retry below.");
        }
      }
    });
    return () => {
      cancelled = true;
    };
  }, [quoteKey, quoteRetry]);

  function applyCoupon(code: string) {
    const normalized = code.trim().toUpperCase();
    if (!normalized) return;
    setCouponInput(normalized);
    setCouponError(undefined);
    setAppliedCoupon(normalized);
  }

  function pay() {
    if (!input) return;
    if (typeof navigator !== "undefined" && navigator.onLine === false) {
      setPayError("You're offline. Reconnect before starting payment.");
      return;
    }
    if (isGuest && (!guestEmail.trim() || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(guestEmail.trim()))) {
      setGuestEmailError("Enter a valid email address for your receipt and order tracking link.");
      return;
    }
    if (fulfillment === "delivery") {
      if (isGuest && guestDeliveryAddress.trim().length < 5) {
        setAddressError("Enter a street address for delivery (at least 5 characters).");
        return;
      }
      if (!isGuest && !activeAddressId) {
        setAddressError("Select or add a delivery address to continue.");
        return;
      }
    }
    if (scheduleMode === "scheduled" && !scheduledSlotIso) {
      setScheduleError("Choose a scheduled time slot or switch to ASAP.");
      return;
    }
    setPayError(undefined);
    setGuestEmailError(undefined);
    setAddressError(undefined);
    setScheduleError(undefined);
    startPay(async () => {
      try {
        const res = await placeOrder(input);
        if (!res.ok) {
          if (res.field === "guestEmail") {
            setGuestEmailError(res.error);
          } else if (res.field === "coupon") {
            setCouponError(res.error);
            setAppliedCoupon(undefined);
          } else if (res.field === "address") {
            setAddressError(res.error);
            setSelectedAddressId(undefined);
            setExtraAddress(null);
            router.refresh();
          } else if (res.field === "schedule") {
            setScheduleError(res.error);
          } else {
            setPayError(res.error);
          }
          return;
        }
        cart.clear();
        window.location.assign(res.paymentUrl);
      } catch {
        setPayError("Network error starting checkout. Please check your connection and try again.");
      }
    });
  }

  async function copyTestCard() {
    try {
      await navigator.clipboard.writeText("4084084084084081");
      setCopiedCard(true);
      setTimeout(() => setCopiedCard(false), 2000);
    } catch {
      // Clipboard may be blocked; card number remains visible.
    }
  }

  if (!c.restaurant || c.lines.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-3xl bg-surface p-12 text-center shadow-sm ring-1 ring-line">
        <EmptyCartIcon className="mb-1" />
        <p className="text-lg font-semibold">Your cart is empty</p>
        <p className="max-w-sm text-sm text-fg-muted">Add dishes from any kitchen to check out.</p>
        <Link href="/restaurants" className="mt-1 font-semibold text-accent hover:underline">Browse restaurants</Link>
      </div>
    );
  }

  const card = "rounded-3xl bg-surface p-6 shadow-sm ring-1 ring-line";
  const restaurantAddress = restaurantAddresses[c.restaurant.id] ?? c.restaurant.name;
  const liveEta = estimateEta(isGuest ? null : activeAddress, restaurantCoords[c.restaurant.id], fulfillment);
  const needsAddress =
    fulfillment === "delivery" && (isGuest ? guestDeliveryAddress.trim().length < 5 : !activeAddressId);

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
      <div className="flex flex-col gap-6">
        {isGuest && (
          <section className={card}>
            <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <p className="text-xs font-bold tracking-[0.14em] text-accent uppercase">Guest checkout</p>
                <h2 className="font-display text-xl font-bold">Where should we send your receipt?</h2>
              </div>
              <Link href="/login?next=/checkout" className="text-xs font-semibold text-accent hover:underline">
                Already have an account? Log in →
              </Link>
            </div>
            <p className="mb-4 text-sm text-fg-muted">
              No sign-up needed. We email your confirmation and private tracking link right to your inbox.
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="flex flex-col gap-1.5">
                <span className="text-sm font-semibold text-fg">
                  Email address <span className="text-red-500">*</span>
                </span>
                <input
                  type="email"
                  required
                  value={guestEmail}
                  onChange={(e) => {
                    setGuestEmail(e.target.value);
                    if (guestEmailError) setGuestEmailError(undefined);
                  }}
                  placeholder="you@example.com"
                  aria-invalid={guestEmailError ? true : undefined}
                  className="h-12 rounded-xl border border-line-strong bg-surface px-4 text-sm outline-none focus:border-plum-500 focus:ring-2 focus:ring-plum-100 dark:focus:ring-plum-700"
                />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="text-sm font-semibold text-fg">Your name (optional)</span>
                <input
                  type="text"
                  value={guestName}
                  onChange={(e) => setGuestName(e.target.value.slice(0, 80))}
                  placeholder="Ada Lovelace"
                  className="h-12 rounded-xl border border-line-strong bg-surface px-4 text-sm outline-none focus:border-plum-500 focus:ring-2 focus:ring-plum-100 dark:focus:ring-plum-700"
                />
              </label>
            </div>
            {guestEmailError && (
              <div className="mt-3">
                <FormMessage>{guestEmailError}</FormMessage>
              </div>
            )}
          </section>
        )}

        <section className={card}>
          <div className="mb-4 flex items-baseline justify-between">
            <h2 className="font-display text-xl font-bold">Your order</h2>
            <Link href={`/restaurants/${c.restaurant.slug}`} className="text-sm font-semibold text-accent hover:underline">
              Add more from {c.restaurant.name}
            </Link>
          </div>
          <ul className="divide-y divide-line">
            {c.lines.map((l) => (
              <li key={l.key} className="flex items-center gap-4 py-4">
                <div className="relative size-16 shrink-0 overflow-hidden rounded-2xl bg-fill">
                  {l.imageUrl && <DishImage src={l.imageUrl} alt="" fill sizes="64px" className="object-cover" />}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{l.name}</p>
                  {l.options.length > 0 && <p className="text-sm text-fg-subtle">{l.options.map((o) => o.name).join(", ")}</p>}
                </div>
                <Quantity label={`Quantity of ${l.name}`} value={l.quantity} min={0} onChange={(n) => cart.setQuantity(l.key, n)} />
                <p className="w-24 text-right font-semibold tabular-nums">{formatMoney(l.unitPriceKobo * l.quantity, currency)}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className={card}>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-xl font-bold">Delivery or pickup</h2>
            {!isGuest && (
              <Link href="/profile" className="text-sm font-semibold text-accent hover:underline">
                Manage addresses
              </Link>
            )}
          </div>

          <div className="mb-4 grid grid-cols-2 gap-2 rounded-2xl bg-fill p-1" role="radiogroup" aria-label="Order fulfilment">
            {(
              [
                { value: "delivery", label: "Delivery" },
                { value: "pickup", label: "Pickup" },
              ] as const
            ).map((opt) => {
              const active = fulfillment === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => {
                    setFulfillment(opt.value);
                    setAddressError(undefined);
                  }}
                  className={clsx(
                    "h-10 rounded-xl text-sm font-semibold transition",
                    active ? "bg-surface text-fg shadow-sm" : "text-fg-muted hover:text-fg",
                  )}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          {addressError && (
            <div className="mb-4">
              <FormMessage>{addressError}</FormMessage>
            </div>
          )}

          {fulfillment === "pickup" ? (
            <div className="rounded-2xl border border-line bg-fill/40 p-4">
              <p className="text-sm font-semibold text-fg">Pickup at {c.restaurant.name}</p>
              <p className="mt-1 text-sm text-fg-muted">{restaurantAddress}</p>
              <p className="mt-2 text-xs text-fg-subtle">You&apos;ll pick this order up directly from the kitchen.</p>
            </div>
          ) : isGuest ? (
            <label className="flex flex-col gap-2">
              <span className="text-sm font-semibold text-fg">
                Delivery street address <span className="text-red-500">*</span>
              </span>
              <input
                type="text"
                value={guestDeliveryAddress}
                onChange={(e) => {
                  setGuestDeliveryAddress(e.target.value.slice(0, 300));
                  if (addressError) setAddressError(undefined);
                }}
                placeholder="e.g. 14 Admiralty Way, Lekki Phase 1, Lagos"
                className="h-12 rounded-xl border border-line-strong bg-surface px-4 text-sm outline-none focus:border-plum-500 focus:ring-2 focus:ring-plum-100 dark:focus:ring-plum-700"
              />
              <span className="text-xs text-fg-subtle">
                Want saved addresses &amp; automatic delivery ETAs?{" "}
                <Link href="/signup?next=/checkout" className="font-semibold text-accent hover:underline">
                  Create a free account
                </Link>
                .
              </span>
            </label>
          ) : allAddresses.length === 0 || addingAddress ? (
            <AddressForm
              isFirstAddress={allAddresses.length === 0}
              submitLabel="Save & use address"
              onSaved={(saved) => {
                setExtraAddress(saved);
                setSelectedAddressId(saved.id);
                setAddingAddress(false);
                setAddressError(undefined);
              }}
              onCancel={allAddresses.length > 0 ? () => setAddingAddress(false) : undefined}
            />
          ) : (
            <div className="flex flex-col gap-3">
              <div className="flex flex-col gap-2" role="radiogroup" aria-label="Delivery address">
                {allAddresses.map((addr) => {
                  const selected = activeAddressId === addr.id;
                  return (
                    <button
                      key={addr.id}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => {
                        setSelectedAddressId(addr.id);
                        setAddressError(undefined);
                      }}
                      className={clsx(
                        "flex w-full items-start gap-3 rounded-2xl border p-4 text-left transition",
                        selected
                          ? "border-plum-500 bg-accent-soft/45 ring-1 ring-plum-500 dark:bg-accent-soft/35"
                          : "border-line bg-surface hover:border-line-strong",
                      )}
                    >
                      <span
                        aria-hidden
                        className={clsx(
                          "mt-0.5 grid size-5 shrink-0 place-items-center rounded-full border-2",
                          selected ? "border-plum-500" : "border-line-strong",
                        )}
                      >
                        {selected && <span className="size-2.5 rounded-full bg-plum-500" />}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-fg">{addr.label}</span>
                          {addr.isDefault && (
                            <span className="rounded-full bg-accent-soft px-2 py-0.5 text-xs font-semibold text-accent">
                              Default
                            </span>
                          )}
                        </span>
                        <span className="mt-1 block break-words text-sm text-fg-muted">{addr.line}</span>
                      </span>
                    </button>
                  );
                })}
              </div>

              {allAddresses.length < MAX_ADDRESSES && (
                <div>
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => setAddingAddress(true)}
                    className="h-10 px-3 text-sm"
                  >
                    + Add new address
                  </Button>
                </div>
              )}
            </div>
          )}

          {liveEta && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-accent-soft px-4 py-3 text-xs text-fg">
              <span className="font-semibold">
                ⚡ Estimated {fulfillment === "delivery" ? "delivery" : "pickup"} time:{" "}
                <span className="font-bold text-accent">{liveEta.etaLabel}</span>
              </span>
              <span className="font-medium text-fg-muted tabular-nums">
                {liveEta.distanceLabel} from {c.restaurant.name}
              </span>
            </div>
          )}
        </section>

        <section className={card}>
          <h2 className="mb-1 font-display text-xl font-bold">When do you want it?</h2>
          <p className="mb-4 text-sm text-fg-subtle">
            {liveEta
              ? `Order right away (${liveEta.etaLabel}) or lock in an upcoming 30-minute window.`
              : "Order right away or pick a pre-order time window."}
          </p>

          <div className="mb-4 grid grid-cols-2 gap-2 rounded-2xl bg-fill p-1" role="radiogroup" aria-label="Order timing">
            {(
              [
                { value: "asap", label: liveEta ? `ASAP (${liveEta.etaLabel})` : "ASAP" },
                { value: "scheduled", label: "Schedule for later" },
              ] as const
            ).map((opt) => {
              const active = scheduleMode === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => {
                    setScheduleMode(opt.value);
                    setScheduleError(undefined);
                  }}
                  className={clsx(
                    "h-10 rounded-xl px-2 text-xs font-semibold transition sm:text-sm",
                    active ? "bg-surface text-fg shadow-sm" : "text-fg-muted hover:text-fg",
                  )}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          {scheduleError && (
            <div className="mb-3">
              <FormMessage>{scheduleError}</FormMessage>
            </div>
          )}

          {scheduleMode === "scheduled" && (
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3" role="radiogroup" aria-label="Scheduled time slots">
              {scheduleSlots.map((slot) => {
                const selected = scheduledSlotIso === slot.iso;
                return (
                  <button
                    key={slot.iso}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => {
                      setScheduledSlotIso(slot.iso);
                      setScheduleError(undefined);
                    }}
                    className={clsx(
                      "rounded-2xl border px-3 py-2.5 text-left text-xs transition",
                      selected
                        ? "border-plum-500 bg-accent-soft text-fg ring-1 ring-plum-500"
                        : "border-line bg-surface text-fg-muted hover:border-line-strong hover:text-fg",
                    )}
                  >
                    <span className="block font-bold text-accent">{slot.dayLabel}</span>
                    <span className="mt-0.5 block font-semibold text-fg tabular-nums">{slot.timeLabel}</span>
                  </button>
                );
              })}
            </div>
          )}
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
                className="h-12 w-full rounded-xl border border-line-strong bg-surface px-4 uppercase outline-none focus:border-plum-500 focus:ring-2 focus:ring-plum-100 dark:focus:ring-plum-700"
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
                  <span className="text-fg-muted">{cp.description}</span>
                  {cp.minSubtotalKobo > 0 && (
                    <span className="block text-xs text-fg-subtle">Min. {formatMoney(cp.minSubtotalKobo, currency)}</span>
                  )}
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
                  tipPercent === p ? "bg-plum-500 text-white" : "bg-fill text-fg-muted hover:bg-accent-soft",
                )}
              >
                {p === 0 ? "No tip" : `${p}%`}
              </button>
            ))}
          </div>
          <label className="mt-5 flex flex-col gap-2">
            <span className="text-sm font-semibold text-fg-muted">Notes for the kitchen (optional)</span>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value.slice(0, 500))}
              rows={2}
              placeholder="Allergies, no onions, extra spicy…"
              className="rounded-xl border border-line-strong bg-surface p-4 outline-none focus:border-plum-500 focus:ring-2 focus:ring-plum-100 dark:focus:ring-plum-700"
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
            <div className="my-2 h-px bg-fill" />
            <Row label="Total" value={quote?.totalKobo} currency={currency} bold />
          </dl>
          <FormMessage>{quoteError ?? payError}</FormMessage>
          {quoteError && (
            <button
              type="button"
              onClick={() => setQuoteRetry((n) => n + 1)}
              className="w-fit text-xs font-bold text-accent underline underline-offset-2"
            >
              Retry quote
            </button>
          )}
          <Button onClick={pay} pending={paying} disabled={!quote || quoting || !!quoteError || needsAddress}>
            {quote?.totalKobo === 0 ? "Place free order" : `Pay ${quote ? formatMoney(quote.totalKobo, currency) : ""}`}
          </Button>
          {needsAddress && (
            <p className="text-center text-xs font-medium text-fg-muted">
              {isGuest ? "Enter your delivery street address to continue." : "Select or add a delivery address to continue."}
            </p>
          )}
          {isPaystackTestMode && quote?.totalKobo !== 0 && (
            <div className="rounded-2xl border border-dashed border-plum-300 bg-accent-soft/50 p-3.5 text-xs text-fg">
              <div className="flex items-center justify-between gap-2">
                <p className="font-bold text-accent">Portfolio demo · Paystack test card</p>
                <button
                  type="button"
                  onClick={copyTestCard}
                  className="rounded-lg bg-surface px-2.5 py-1 text-[11px] font-semibold text-fg ring-1 ring-line transition hover:bg-hover"
                >
                  {copiedCard ? "Copied ✓" : "Copy card"}
                </button>
              </div>
              <p className="mt-1.5 font-mono text-[11px] font-semibold text-fg">
                4084 0840 8408 4081 · Exp 12/30 · CVV 408
              </p>
              <p className="mt-1 text-[11px] text-fg-subtle">No real money is charged in Paystack test mode.</p>
            </div>
          )}
          <p className="text-center text-xs text-fg-subtle">Secure payment by Paystack. Card, bank transfer and USSD accepted.</p>
        </section>
      </aside>
    </div>
  );
}

function Row({ label, value, currency, bold, accent }: { label: string; value?: number; currency: string; bold?: boolean; accent?: boolean }) {
  return (
    <div className={clsx("flex justify-between", bold && "text-lg font-bold", accent && "text-emerald-600")}>
      <dt>{label}</dt>
      <dd className="tabular-nums">{value === undefined ? <span className="inline-block h-4 w-16 animate-pulse rounded bg-fill" /> : formatMoney(value, currency)}</dd>
    </div>
  );
}
