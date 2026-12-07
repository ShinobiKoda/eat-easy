"use client";

import { clsx } from "clsx";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { DishImage } from "@/components/ui/dish-image";
import { Pagination } from "@/components/ui/pagination";
import { analyzeDishSafety } from "@/features/dietary/matcher";
import { FavoriteButton } from "@/features/favorites/components/favorite-button";
import { EtaBadge } from "@/features/location/components/eta-badge";
import { ReorderButton } from "@/features/orders/components/reorder-button";
import { StatusBadge } from "@/features/orders/components/status-badge";
import { estimateEta } from "@/lib/geo";
import { formatMoney } from "@/lib/money";
import type { HomeDashboardData, HomeDeal } from "../data";

const CRAVINGS_PAGE_SIZE = 6;

const watHourFmt = new Intl.DateTimeFormat("en-NG", {
  timeZone: "Africa/Lagos",
  hour: "numeric",
  hour12: false,
});

const dateFmt = new Intl.DateTimeFormat("en-NG", { dateStyle: "medium" });
const schedFmt = new Intl.DateTimeFormat("en-NG", {
  timeZone: "Africa/Lagos",
  month: "short",
  day: "numeric",
  hour: "numeric",
  minute: "2-digit",
});

function greetingFor(ms: number): string {
  const hour = Number.parseInt(watHourFmt.format(new Date(ms)), 10);
  if (Number.isFinite(hour)) {
    if (hour < 12) return "Good morning";
    if (hour < 17) return "Good afternoon";
    return "Good evening";
  }
  return "Welcome back";
}

function formatCountdown(expiresAtIso: string, nowMs: number): string {
  const diff = Date.parse(expiresAtIso) - nowMs;
  if (diff <= 0) return "Ending soon";
  const mins = Math.floor(diff / 60_000);
  const hours = Math.floor(mins / 60);
  const days = Math.floor(hours / 24);
  if (days >= 1) return `${days}d ${hours % 24}h left`;
  if (hours >= 1) return `${hours}h ${mins % 60}m left`;
  return `${Math.max(1, mins)}m left`;
}

function dealHeadline(deal: HomeDeal): string {
  if (deal.percentOff > 0) return `${deal.percentOff}% OFF`;
  if (deal.amountOffKobo > 0) return `${formatMoney(deal.amountOffKobo, "NGN")} OFF`;
  return "SPECIAL OFFER";
}

function previewDealPrice(priceKobo: number, deal: HomeDeal | undefined): number | null {
  if (!deal) return null;
  let off = 0;
  if (deal.percentOff > 0) off += Math.floor((priceKobo * deal.percentOff) / 100);
  if (deal.amountOffKobo > 0 && priceKobo >= deal.minSubtotalKobo) off += deal.amountOffKobo;
  if (deal.maxDiscountKobo !== null) off = Math.min(off, deal.maxDiscountKobo);
  off = Math.min(off, priceKobo);
  return off > 0 ? priceKobo - off : null;
}

export function HomeExperience({ data }: { data: HomeDashboardData }) {
  const [nowMs, setNowMs] = useState(data.serverNowMs);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [selectedCuisine, setSelectedCuisine] = useState<string>("all");
  const [safeOnly, setSafeOnly] = useState(false);
  const [cravingsPage, setCravingsPage] = useState(1);

  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 30_000);
    return () => clearInterval(id);
  }, []);

  const hasAllergens = data.allergens.length > 0;
  const bestDeal = data.deals[0];

  const nearestEta = useMemo(() => {
    if (!data.defaultAddress) return null;
    let fastest: ReturnType<typeof estimateEta> = null;
    for (const rc of data.restaurantCoords) {
      const candidate = estimateEta(data.defaultAddress, rc, "delivery");
      if (candidate && (!fastest || candidate.minMinutes < fastest.minMinutes)) {
        fastest = candidate;
      }
    }
    return fastest;
  }, [data.defaultAddress, data.restaurantCoords]);

  const { filteredCravings, totalCravingPages, pagedCravings } = useMemo(() => {
    const filtered = data.topRatedDishes.filter((dish) => {
      if (selectedCuisine !== "all" && dish.cuisine !== selectedCuisine) return false;
      if (safeOnly && hasAllergens) {
        const safety = analyzeDishSafety(dish, { allergens: data.allergens, dietaryTags: data.dietaryTags });
        if (safety.hasAllergenRisk) return false;
      }
      return true;
    });

    const pages = Math.max(1, Math.ceil(filtered.length / CRAVINGS_PAGE_SIZE));
    const clampedPage = Math.min(cravingsPage, pages);
    const slice = filtered.slice(
      (clampedPage - 1) * CRAVINGS_PAGE_SIZE,
      clampedPage * CRAVINGS_PAGE_SIZE,
    );

    return { filteredCravings: filtered, totalCravingPages: pages, pagedCravings: slice };
  }, [data.topRatedDishes, data.allergens, data.dietaryTags, selectedCuisine, safeOnly, hasAllergens, cravingsPage]);

  async function copyCode(id: string, code: string) {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedId(id);
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 2000);
    } catch {
      // Clipboard may be blocked; code text remains visible.
    }
  }

  return (
    <div className="flex flex-col gap-10">
      {/* 1. Animated Personalized Hero Bento */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className="relative overflow-hidden rounded-[32px] bg-gradient-to-br from-plum-500 to-plum-700 p-6 text-white shadow-xl sm:p-8"
      >
        <div
          aria-hidden
          className="pointer-events-none absolute -top-24 -right-20 size-72 rounded-full bg-brand-500/25 blur-3xl"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -bottom-24 left-12 size-64 rounded-full bg-plum-300/20 blur-3xl"
        />

        <div className="relative flex flex-col gap-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-xs font-bold tracking-[0.16em] text-plum-100 uppercase">
                {data.isGuest ? "Explore Eat Easy" : "Your Eat Easy hub"}
              </p>
              <h1 className="mt-1 font-display text-3xl font-bold tracking-tight sm:text-4xl">
                {data.isGuest
                  ? "Hungry? Let's find your next favorite 👋"
                  : `${greetingFor(nowMs)}, ${data.firstName} 👋`}
              </h1>
              <p className="mt-1.5 text-sm text-plum-100">
                {data.isGuest
                  ? "Browse local kitchens, run 1 free AI pick or meal combo, and check out as a guest with email tracking."
                  : "Personalized picks, live deals, and quick reorders tailored to your taste."}
              </p>
            </div>

            {data.isGuest ? (
              <div className="flex flex-wrap items-center gap-2">
                <Link
                  href="/signup?next=/home"
                  className="inline-flex h-10 items-center rounded-full bg-white px-4 text-xs font-bold text-plum-700 shadow-sm transition hover:bg-brand-50"
                >
                  Create free account
                </Link>
                <Link
                  href="/login?next=/home"
                  className="inline-flex h-10 items-center rounded-full bg-white/15 px-4 text-xs font-semibold text-white backdrop-blur-md ring-1 ring-white/20 transition hover:bg-white/25"
                >
                  Log in
                </Link>
              </div>
            ) : (
              <Link
                href="/profile#addresses"
                className="inline-flex max-w-full items-center gap-2 rounded-full bg-white/15 px-4 py-2 text-xs font-semibold text-white backdrop-blur-md ring-1 ring-white/20 transition hover:bg-white/25"
              >
                <span className="size-2 shrink-0 rounded-full bg-brand-400" aria-hidden />
                {data.defaultAddress ? (
                  <span className="truncate">
                    {data.defaultAddress.label} · {data.defaultAddress.line}
                    {nearestEta ? ` · Fastest ${nearestEta.etaLabel}` : ""}
                  </span>
                ) : (
                  <span>Set delivery address →</span>
                )}
              </Link>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {data.isGuest ? (
              <>
                <Link
                  href="/restaurants"
                  className="group rounded-2xl bg-white/10 p-4 backdrop-blur-md ring-1 ring-white/15 transition hover:-translate-y-0.5 hover:bg-white/15"
                >
                  <p className="text-[11px] font-bold tracking-wide text-plum-100 uppercase">Kitchens</p>
                  <p className="mt-1 font-display text-2xl font-bold tabular-nums">
                    {data.restaurantCoords.length || "Live"} <span className="text-sm font-medium">open</span>
                  </p>
                  <p className="mt-1 text-xs text-white/75 group-hover:text-white">
                    Browse all restaurants →
                  </p>
                </Link>

                <Link
                  href="/assistant"
                  className="group rounded-2xl bg-white/10 p-4 backdrop-blur-md ring-1 ring-white/15 transition hover:-translate-y-0.5 hover:bg-white/15"
                >
                  <p className="text-[11px] font-bold tracking-wide text-plum-100 uppercase">AI Assistant</p>
                  <p className="mt-1 font-display text-2xl font-bold tabular-nums">
                    {data.guestAiTrialUsed ? "Used" : "1 free"}{" "}
                    <span className="text-sm font-medium">{data.guestAiTrialUsed ? "trial" : "try"}</span>
                  </p>
                  <p className="mt-1 text-xs text-white/75 group-hover:text-white">
                    {data.guestAiTrialUsed ? "Sign up for unlimited →" : "Mood picks & combos →"}
                  </p>
                </Link>

                <a
                  href="#deals"
                  className="group rounded-2xl bg-white/10 p-4 backdrop-blur-md ring-1 ring-white/15 transition hover:-translate-y-0.5 hover:bg-white/15"
                >
                  <p className="text-[11px] font-bold tracking-wide text-plum-100 uppercase">Active deals</p>
                  <p className="mt-1 font-display text-2xl font-bold tabular-nums">
                    {data.deals.length} <span className="text-sm font-medium">{data.deals.length === 1 ? "offer" : "offers"}</span>
                  </p>
                  <p className="mt-1 text-xs text-white/75 group-hover:text-white">
                    {bestDeal ? `Up to ${dealHeadline(bestDeal)}` : "Check flash bites →"}
                  </p>
                </a>

                <Link
                  href="/signup?next=/home"
                  className="group rounded-2xl bg-white/10 p-4 backdrop-blur-md ring-1 ring-white/15 transition hover:-translate-y-0.5 hover:bg-white/15"
                >
                  <p className="text-[11px] font-bold tracking-wide text-plum-100 uppercase">Personalize</p>
                  <p className="mt-1 font-display text-2xl font-bold">
                    30% <span className="text-sm font-medium">welcome off</span>
                  </p>
                  <p className="mt-1 text-xs text-white/75 group-hover:text-white">
                    Favorites, streaks &amp; diet safety →
                  </p>
                </Link>
              </>
            ) : (
              <>
                <Link
                  href="/rewards"
                  className="group rounded-2xl bg-white/10 p-4 backdrop-blur-md ring-1 ring-white/15 transition hover:-translate-y-0.5 hover:bg-white/15"
                >
                  <p className="text-[11px] font-bold tracking-wide text-plum-100 uppercase">Reward points</p>
                  <p className="mt-1 font-display text-2xl font-bold tabular-nums">
                    {data.pointsBalance.toLocaleString()} <span className="text-sm font-medium">pts</span>
                  </p>
                  <p className="mt-1 text-xs text-white/75 group-hover:text-white">
                    {data.isLuckyDayToday ? "✨ Lucky Day 2× points active →" : "Redeem discounts →"}
                  </p>
                </Link>

                <Link
                  href="/rewards"
                  className="group rounded-2xl bg-white/10 p-4 backdrop-blur-md ring-1 ring-white/15 transition hover:-translate-y-0.5 hover:bg-white/15"
                >
                  <p className="text-[11px] font-bold tracking-wide text-plum-100 uppercase">
                    {data.currentStreakWeeks > 0 ? `Streak · 🔥 ${data.currentStreakWeeks}w` : "Weekly streak"}
                  </p>
                  <p className="mt-1 font-display text-2xl font-bold tabular-nums">
                    {data.weeklyOrders}{" "}
                    <span className="text-sm font-medium">
                      {data.nextMilestone ? `/ ${data.nextMilestone.threshold} orders` : "orders"}
                    </span>
                  </p>
                  <p className="mt-1 text-xs text-white/75 group-hover:text-white">
                    {data.nextMilestone
                      ? `${data.nextMilestone.threshold - data.weeklyOrders} away from ${data.nextMilestone.percent}% off`
                      : "All milestones unlocked!"}
                  </p>
                </Link>

                <a
                  href="#deals"
                  className="group rounded-2xl bg-white/10 p-4 backdrop-blur-md ring-1 ring-white/15 transition hover:-translate-y-0.5 hover:bg-white/15"
                >
                  <p className="text-[11px] font-bold tracking-wide text-plum-100 uppercase">Active deals</p>
                  <p className="mt-1 font-display text-2xl font-bold tabular-nums">
                    {data.deals.length} <span className="text-sm font-medium">{data.deals.length === 1 ? "offer" : "offers"}</span>
                  </p>
                  <p className="mt-1 text-xs text-white/75 group-hover:text-white">
                    {bestDeal ? `Up to ${dealHeadline(bestDeal)}` : "Check flash bites →"}
                  </p>
                </a>

                <Link
                  href="/profile#dietary"
                  className="group rounded-2xl bg-white/10 p-4 backdrop-blur-md ring-1 ring-white/15 transition hover:-translate-y-0.5 hover:bg-white/15"
                >
                  <p className="text-[11px] font-bold tracking-wide text-plum-100 uppercase">Guardrails</p>
                  <p className="mt-1 font-display text-2xl font-bold tabular-nums">
                    {data.allergens.length + data.dietaryTags.length}
                    <span className="text-sm font-medium"> saved</span>
                  </p>
                  <p className="mt-1 text-xs text-white/75 group-hover:text-white">
                    {hasAllergens ? "Filtering menus for safety →" : "Set allergies & diet →"}
                  </p>
                </Link>
              </>
            )}
          </div>
        </div>
      </motion.section>

      {/* 2. Live Active Order Banners */}
      {data.activeOrders.length > 0 && (
        <section className="flex flex-col gap-3" aria-label="Active orders">
          {data.activeOrders.map((o) => (
            <Link
              key={o.id}
              href={o.guestToken ? `/orders/${o.id}?t=${encodeURIComponent(o.guestToken)}` : `/orders/${o.id}`}
              className="flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-surface p-5 shadow-sm ring-1 ring-line transition hover:-translate-y-0.5 hover:ring-plum-300"
            >
              <div className="flex items-center gap-3.5">
                <span className="relative flex size-3 shrink-0" aria-hidden>
                  <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex size-3 rounded-full bg-emerald-500" />
                </span>
                <div>
                  <p className="font-display text-base font-bold text-fg">
                    Live order from {o.restaurantName}
                  </p>
                  <p className="text-xs text-fg-muted">
                    {o.scheduledFor
                      ? `Scheduled for ${schedFmt.format(new Date(o.scheduledFor))} · Tap to view updates →`
                      : "Tap to track kitchen progress →"}
                  </p>
                </div>
              </div>
              <StatusBadge status={o.status} />
            </Link>
          ))}
        </section>
      )}

      {/* 3. Flash Deals & Discount Spotlights */}
      <section id="deals" className="scroll-mt-24 flex flex-col gap-5">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <div>
            <p className="text-xs font-bold tracking-[0.14em] text-brand-500 uppercase">Limited-time savings</p>
            <h2 className="font-display text-2xl font-bold text-fg">Flash deals &amp; active offers</h2>
          </div>
          <Link
            href={data.isGuest ? "/signup?next=/rewards" : "/rewards"}
            className="text-sm font-semibold text-accent hover:underline"
          >
            {data.isGuest ? "Sign up for welcome perks →" : "All coupons & rewards →"}
          </Link>
        </div>

        {data.deals.length > 0 && (
          <div className="grid gap-4 md:grid-cols-2">
            {data.deals.map((deal) => (
              <motion.article
                key={deal.id}
                whileHover={{ y: -2 }}
                className="flex flex-col justify-between gap-4 rounded-3xl border border-dashed border-brand-400 bg-brand-50/60 p-5 shadow-xs dark:bg-ink-900/60"
              >
                <div className="flex flex-col gap-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="rounded-full bg-brand-500 px-3 py-0.5 text-xs font-bold text-white">
                      {dealHeadline(deal)}
                    </span>
                    <span className="rounded-full bg-surface px-2.5 py-0.5 text-xs font-semibold text-fg-muted ring-1 ring-line tabular-nums">
                      ⏱ {formatCountdown(deal.expiresAt, nowMs)}
                    </span>
                  </div>
                  <p className="font-semibold text-fg">{deal.description}</p>
                  <p className="text-xs text-fg-subtle">
                    {deal.isPersonal ? "Personal offer for you" : "Public promo"}
                    {deal.minSubtotalKobo > 0 ? ` · Min. ${formatMoney(deal.minSubtotalKobo, "NGN")}` : ""}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3">
                  <button
                    type="button"
                    onClick={() => copyCode(deal.id, deal.code)}
                    className="inline-flex items-center gap-2 rounded-xl bg-surface px-3 py-1.5 font-mono text-xs font-bold text-fg ring-1 ring-line transition hover:bg-hover"
                  >
                    <span>{deal.code}</span>
                    <span className="font-sans text-[11px] font-semibold text-accent">
                      {copiedId === deal.id ? "Copied ✓" : "Copy"}
                    </span>
                  </button>
                  <Link
                    href={`/checkout?coupon=${encodeURIComponent(deal.code)}`}
                    className="text-xs font-bold text-accent hover:underline"
                  >
                    Use at checkout →
                  </Link>
                </div>
              </motion.article>
            ))}
          </div>
        )}

        {data.flashSpotlights.length > 0 && (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {data.flashSpotlights.slice(0, 3).map((dish) => {
              const discounted = previewDealPrice(dish.priceKobo, bestDeal);
              return (
                <div key={dish.id} className="relative h-full">
                  <Link
                    href={`/restaurants/${dish.restaurant.slug}/${dish.slug}`}
                    className="group flex h-full flex-col overflow-hidden rounded-3xl bg-surface shadow-sm ring-1 ring-line transition hover:-translate-y-0.5 hover:shadow-lg"
                  >
                    <div className="skeleton relative aspect-[16/10] w-full overflow-hidden">
                      {dish.imageUrl && (
                        <DishImage
                          src={dish.imageUrl}
                          alt={dish.name}
                          fill
                          sizes="(min-width:1024px) 33vw, (min-width:640px) 50vw, 100vw"
                          className="object-cover transition duration-500 group-hover:scale-105"
                        />
                      )}
                      {discounted !== null && bestDeal ? (
                        <span className="absolute top-3 left-3 rounded-full bg-brand-500 px-3 py-1 text-xs font-bold text-white shadow-sm">
                          {dealHeadline(bestDeal)} with {bestDeal.code}
                        </span>
                      ) : (
                        <span className="absolute top-3 left-3 rounded-full bg-ink-900/75 px-3 py-1 text-xs font-semibold text-white backdrop-blur-md">
                          Popular pick
                        </span>
                      )}
                      <div className="absolute bottom-3 left-3">
                        <EtaBadge
                          latitude={dish.restaurant.latitude}
                          longitude={dish.restaurant.longitude}
                          variant="overlay"
                        />
                      </div>
                    </div>
                    <div className="flex flex-1 flex-col gap-1.5 p-4">
                      <p className="text-[11px] font-bold tracking-wide text-accent uppercase">
                        {dish.restaurant.name}
                      </p>
                      <h3 className="font-display font-bold text-fg transition group-hover:text-accent">
                        {dish.name}
                      </h3>
                      <div className="mt-auto flex items-baseline justify-between gap-2 pt-2">
                        {discounted !== null ? (
                          <div className="flex items-baseline gap-2 tabular-nums">
                            <span className="font-display font-bold text-brand-500">
                              {formatMoney(discounted, dish.restaurant.currency)}
                            </span>
                            <span className="text-xs text-fg-subtle line-through">
                              {formatMoney(dish.priceKobo, dish.restaurant.currency)}
                            </span>
                          </div>
                        ) : (
                          <span className="font-display font-bold text-accent tabular-nums">
                            {formatMoney(dish.priceKobo, dish.restaurant.currency)}
                          </span>
                        )}
                        <span className="text-xs font-semibold text-fg-subtle">
                          <span className="text-brand-400">★</span> {dish.rating.toFixed(1)}
                        </span>
                      </div>
                    </div>
                  </Link>
                  <div className="absolute top-3 right-3 z-10">
                    <FavoriteButton kind="dish" targetId={dish.id} label={dish.name} variant="overlay" />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* 4. Top-Rated Cravings (Food-first showcase with filters & pagination) */}
      <section className="flex flex-col gap-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-bold tracking-[0.14em] text-accent uppercase">Curated for you</p>
            <h2 className="font-display text-2xl font-bold text-fg">Top-rated dishes right now</h2>
          </div>
          <Link href="/restaurants" className="text-sm font-semibold text-accent hover:underline">
            Browse all kitchens →
          </Link>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {["all", ...data.cuisines].map((cuisine) => {
            const active = selectedCuisine === cuisine;
            return (
              <button
                key={cuisine}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  setSelectedCuisine(cuisine);
                  setCravingsPage(1);
                }}
                className={clsx(
                  "rounded-full px-4 py-1.5 text-xs font-semibold transition",
                  active
                    ? "bg-plum-500 text-white shadow-sm"
                    : "bg-surface text-fg-muted ring-1 ring-line hover:ring-plum-300",
                )}
              >
                {cuisine === "all" ? "All cuisines" : cuisine}
              </button>
            );
          })}

          {hasAllergens && (
            <button
              type="button"
              aria-pressed={safeOnly}
              onClick={() => {
                setSafeOnly((v) => !v);
                setCravingsPage(1);
              }}
              className={clsx(
                "ml-auto rounded-full px-3.5 py-1.5 text-xs font-semibold transition",
                safeOnly
                  ? "bg-emerald-600 text-white"
                  : "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:ring-emerald-800",
              )}
            >
              {safeOnly ? "Allergen-safe only ✓" : "Filter allergen conflicts"}
            </button>
          )}
        </div>

        {pagedCravings.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-line-strong bg-surface p-10 text-center text-sm text-fg-subtle">
            No top-rated dishes match those filters. Try switching cuisines or adjusting your guardrails.
          </div>
        ) : (
          <>
            <AnimatePresence mode="wait">
              <motion.ul
                key={`${selectedCuisine}|${safeOnly}|${cravingsPage}`}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3"
              >
                {pagedCravings.map((dish) => {
                  const safety = hasAllergens
                    ? analyzeDishSafety(dish, { allergens: data.allergens, dietaryTags: data.dietaryTags })
                    : null;
                  return (
                    <li key={dish.id} className="relative h-full">
                      <Link
                        href={`/restaurants/${dish.restaurant.slug}/${dish.slug}`}
                        className="group flex h-full flex-col overflow-hidden rounded-3xl bg-surface shadow-sm ring-1 ring-line transition hover:-translate-y-0.5 hover:shadow-lg"
                      >
                        <div className="skeleton relative aspect-[4/3] w-full overflow-hidden">
                          {dish.imageUrl && (
                            <DishImage
                              src={dish.imageUrl}
                              alt={dish.name}
                              fill
                              sizes="(min-width:1024px) 33vw, (min-width:640px) 50vw, 100vw"
                              className="object-cover transition duration-500 group-hover:scale-105"
                            />
                          )}
                          {safety?.hasAllergenRisk ? (
                            <span className="absolute top-3 left-3 rounded-full bg-red-600/90 px-3 py-1 text-xs font-semibold text-white backdrop-blur-md">
                              ⚠ Contains {safety.matchedAllergens.map((a) => a.label).join(", ")}
                            </span>
                          ) : (
                            dish.cuisine && (
                              <span className="absolute top-3 left-3 rounded-full bg-ink-900/70 px-3 py-1 text-xs font-semibold text-white backdrop-blur-md">
                                {dish.cuisine}
                              </span>
                            )
                          )}
                          <span className="absolute right-3 bottom-3 inline-flex items-center gap-1 rounded-full bg-ink-900/75 px-2.5 py-1 text-xs font-semibold text-white backdrop-blur-md">
                            <span className="text-brand-400" aria-hidden>★</span>
                            {dish.rating.toFixed(1)}
                          </span>
                          <div className="absolute bottom-3 left-3">
                            <EtaBadge
                              latitude={dish.restaurant.latitude}
                              longitude={dish.restaurant.longitude}
                              variant="overlay"
                            />
                          </div>
                        </div>
                        <div className="flex flex-1 flex-col gap-1.5 p-5">
                          <p className="text-[11px] font-bold tracking-wide text-accent uppercase">
                            {dish.restaurant.name}
                          </p>
                          <div className="flex items-start justify-between gap-3">
                            <h3 className="font-display font-bold text-fg transition group-hover:text-accent">
                              {dish.name}
                            </h3>
                            <span className="shrink-0 font-bold text-accent tabular-nums">
                              {formatMoney(dish.priceKobo, dish.restaurant.currency)}
                            </span>
                          </div>
                          {dish.description && (
                            <p className="line-clamp-2 text-sm text-fg-muted">{dish.description}</p>
                          )}
                        </div>
                      </Link>
                      <div className="absolute top-3 right-3 z-10">
                        <FavoriteButton kind="dish" targetId={dish.id} label={dish.name} variant="overlay" />
                      </div>
                    </li>
                  );
                })}
              </motion.ul>
            </AnimatePresence>

            <Pagination
              page={Math.min(cravingsPage, totalCravingPages)}
              totalPages={totalCravingPages}
              totalItems={filteredCravings.length}
              pageSize={CRAVINGS_PAGE_SIZE}
              itemLabel="dish"
              hideWhenSinglePage
              onPageChange={setCravingsPage}
            />
          </>
        )}
      </section>

      {/* 5. Jump Back In (Order Again) */}
      {data.reorderableOrders.length > 0 && (
        <section className="flex flex-col gap-4">
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="font-display text-2xl font-bold text-fg">Order again</h2>
            <Link href="/orders" className="text-sm font-semibold text-accent hover:underline">
              All orders →
            </Link>
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            {data.reorderableOrders.map((o) => (
              <article
                key={o.id}
                className="flex flex-col justify-between gap-4 rounded-3xl bg-surface p-5 shadow-sm ring-1 ring-line"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <Link
                      href={
                        o.guestToken ? `/orders/${o.id}?t=${encodeURIComponent(o.guestToken)}` : `/orders/${o.id}`
                      }
                      className="truncate font-display text-base font-bold text-fg hover:text-accent"
                    >
                      {o.restaurantName}
                    </Link>
                    <span className="shrink-0 text-xs text-fg-subtle">{dateFmt.format(new Date(o.createdAt))}</span>
                  </div>
                  <p className="mt-1 line-clamp-2 text-xs text-fg-muted">{o.preview}</p>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3">
                  <span className="text-sm font-bold text-fg tabular-nums">
                    {formatMoney(o.totalKobo, o.currency)} · {o.itemCount} {o.itemCount === 1 ? "item" : "items"}
                  </span>
                  <ReorderButton orderId={o.id} guestToken={o.guestToken} />
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* 5b. Guest Personalization Callout */}
      {data.isGuest && (
        <section className="flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-surface p-6 shadow-sm ring-1 ring-line">
          <div className="max-w-xl">
            <p className="text-xs font-bold tracking-[0.14em] text-accent uppercase">Personalized experience</p>
            <h2 className="mt-1 font-display text-xl font-bold text-fg">
              Want Eat Easy tailored to your taste?
            </h2>
            <p className="mt-1 text-sm text-fg-muted">
              Sign up free to save favorite dishes, screen menus for allergies automatically, unlock 30% off your first account order, and earn weekly streak rewards.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              href="/signup?next=/home"
              className="inline-flex h-10 items-center rounded-xl bg-gradient-to-r from-brand-400 to-brand-500 px-4 text-sm font-semibold text-white shadow-sm transition hover:brightness-105"
            >
              Create free account
            </Link>
            <Link
              href="/login?next=/home"
              className="inline-flex h-10 items-center rounded-xl bg-fill px-4 text-sm font-semibold text-fg transition hover:bg-hover"
            >
              Log in
            </Link>
          </div>
        </section>
      )}

      {/* 6. Your Favorites Strip */}
      {data.favorites.length > 0 && (
        <section className="flex flex-col gap-4">
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="font-display text-2xl font-bold text-fg">Your favorites</h2>
            <Link href="/favorites" className="text-sm font-semibold text-accent hover:underline">
              View all ({data.favoritesTotal}) →
            </Link>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {data.favorites.map((entry) =>
              entry.kind === "restaurant" ? (
                <div
                  key={entry.id}
                  className="relative flex items-center gap-3 rounded-2xl bg-surface p-3 shadow-sm ring-1 ring-line transition hover:ring-plum-300"
                >
                  <Link href={`/restaurants/${entry.restaurant.slug}`} className="flex min-w-0 flex-1 items-center gap-3">
                    <div className="relative size-14 shrink-0 overflow-hidden rounded-xl bg-fill">
                      {entry.restaurant.imageUrl && (
                        <DishImage
                          src={entry.restaurant.imageUrl}
                          alt=""
                          fill
                          unoptimized
                          sizes="56px"
                          className="object-cover"
                        />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-[11px] font-bold tracking-wide text-accent uppercase">Kitchen</p>
                      <p className="truncate font-semibold text-fg">{entry.restaurant.name}</p>
                    </div>
                  </Link>
                  <FavoriteButton
                    kind="restaurant"
                    targetId={entry.restaurant.id}
                    label={entry.restaurant.name}
                    variant="inline"
                    initialFavorited
                  />
                </div>
              ) : (
                <div
                  key={entry.id}
                  className="relative flex items-center gap-3 rounded-2xl bg-surface p-3 shadow-sm ring-1 ring-line transition hover:ring-plum-300"
                >
                  <Link
                    href={`/restaurants/${entry.dish.restaurant.slug}/${entry.dish.slug}`}
                    className="flex min-w-0 flex-1 items-center gap-3"
                  >
                    <div className="relative size-14 shrink-0 overflow-hidden rounded-xl bg-fill">
                      {entry.dish.imageUrl && (
                        <DishImage
                          src={entry.dish.imageUrl}
                          alt={entry.dish.name}
                          fill
                          sizes="56px"
                          className="object-cover"
                        />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[11px] font-semibold text-fg-subtle">{entry.dish.restaurant.name}</p>
                      <p className="truncate font-semibold text-fg">{entry.dish.name}</p>
                      <p className="text-xs font-bold text-accent tabular-nums">
                        {formatMoney(entry.dish.priceKobo, entry.dish.restaurant.currency)}
                      </p>
                    </div>
                  </Link>
                  <FavoriteButton
                    kind="dish"
                    targetId={entry.dish.id}
                    label={entry.dish.name}
                    variant="inline"
                    initialFavorited
                  />
                </div>
              ),
            )}
          </div>
        </section>
      )}

      {/* 7. Under ₦10,000 Value Bites */}
      {data.under10kDishes.length > 0 && (
        <section className="flex flex-col gap-4">
          <div className="flex items-baseline justify-between gap-4">
            <div>
              <p className="text-xs font-bold tracking-[0.14em] text-emerald-600 uppercase dark:text-emerald-400">
                Pocket-friendly
              </p>
              <h2 className="font-display text-2xl font-bold text-fg">Great bites under ₦10,000</h2>
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {data.under10kDishes.map((dish) => (
              <Link
                key={dish.id}
                href={`/restaurants/${dish.restaurant.slug}/${dish.slug}`}
                className="group flex items-center gap-4 rounded-3xl bg-surface p-3.5 shadow-sm ring-1 ring-line transition hover:-translate-y-0.5 hover:ring-plum-300"
              >
                <div className="skeleton relative size-20 shrink-0 overflow-hidden rounded-2xl">
                  {dish.imageUrl && (
                    <DishImage src={dish.imageUrl} alt={dish.name} fill sizes="80px" className="object-cover" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[11px] font-semibold text-fg-subtle">{dish.restaurant.name}</p>
                  <p className="truncate font-display font-bold text-fg transition group-hover:text-accent">
                    {dish.name}
                  </p>
                  <div className="mt-1 flex items-center gap-2 text-xs">
                    <span className="font-bold text-accent tabular-nums">
                      {formatMoney(dish.priceKobo, dish.restaurant.currency)}
                    </span>
                    <span className="text-fg-subtle">· ★ {dish.rating.toFixed(1)}</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* 8. Smart Assistant & Explore Kitchens Bento */}
      <section className="grid gap-4 md:grid-cols-2">
        <Link
          href="/assistant"
          className="group relative overflow-hidden rounded-3xl bg-gradient-to-br from-brand-500 to-brand-600 p-6 text-white shadow-lg transition hover:-translate-y-0.5"
        >
          <p className="text-xs font-bold tracking-[0.14em] text-brand-50 uppercase">AI Meal Planner</p>
          <h2 className="mt-1 font-display text-2xl font-bold">Can&apos;t decide what to eat?</h2>
          <p className="mt-1.5 text-sm text-white/90">
            Let Smart Assistant match your mood or assemble a balanced multi-course combo from one kitchen.
          </p>
          <span className="mt-4 inline-flex items-center rounded-full bg-white px-4 py-2 text-xs font-bold text-brand-600 transition group-hover:bg-brand-50">
            Build a meal combo →
          </span>
        </Link>

        <Link
          href="/restaurants"
          className="group flex flex-col justify-between rounded-3xl bg-surface p-6 shadow-sm ring-1 ring-line transition hover:-translate-y-0.5 hover:ring-plum-300"
        >
          <div>
            <p className="text-xs font-bold tracking-[0.14em] text-accent uppercase">Full directory</p>
            <h2 className="mt-1 font-display text-2xl font-bold text-fg">Explore all kitchens</h2>
            <p className="mt-1.5 text-sm text-fg-muted">
              Browse every restaurant menu, check live delivery ETAs, and discover new local spots.
            </p>
          </div>
          <span className="mt-4 inline-flex w-fit items-center rounded-full bg-accent-soft px-4 py-2 text-xs font-bold text-accent">
            Open restaurants →
          </span>
        </Link>
      </section>
    </div>
  );
}
