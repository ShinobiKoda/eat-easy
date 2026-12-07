"use client";

import { clsx } from "clsx";
import Link from "next/link";
import { useState } from "react";
import { Pagination } from "@/components/ui/pagination";
import { formatMoney } from "@/lib/money";
import type { CouponKind, RewardCoupon } from "../data";

const PAST_PAGE_SIZE = 6;

const KIND_LABEL: Record<CouponKind, string> = {
  welcome: "Welcome gift",
  points: "Points reward",
  milestone: "Weekly milestone",
  promo: "Promo",
  free_item: "Free item",
};

const dateFmt = new Intl.DateTimeFormat("en-NG", { dateStyle: "medium" });

function headlineFor(c: RewardCoupon): string {
  if (c.percentOff > 0) return `${c.percentOff}% OFF`;
  if (c.amountOffKobo > 0) return `${formatMoney(c.amountOffKobo, "NGN")} OFF`;
  return "FREE ITEM";
}

export function CouponWallet({
  activeCoupons,
  pastCoupons,
}: {
  activeCoupons: RewardCoupon[];
  pastCoupons: RewardCoupon[];
}) {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [showPast, setShowPast] = useState(false);
  const [pastPage, setPastPage] = useState(1);

  const pastTotalPages = Math.max(1, Math.ceil(pastCoupons.length / PAST_PAGE_SIZE));
  const safePastPage = Math.min(pastPage, pastTotalPages);
  const pagedPast = pastCoupons.slice(
    (safePastPage - 1) * PAST_PAGE_SIZE,
    safePastPage * PAST_PAGE_SIZE,
  );

  async function copyCode(id: string, code: string) {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedId(id);
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 2000);
    } catch {
      // Clipboard may be blocked; the code text remains selectable.
    }
  }

  return (
    <div className="flex flex-col gap-5">
      {activeCoupons.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line-strong p-6 text-center">
          <p className="font-semibold text-fg">No active coupons right now</p>
          <p className="mt-1 text-sm text-fg-subtle">
            Redeem your points above or hit a weekly order milestone to unlock discounts.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {activeCoupons.map((c) => (
            <article
              key={c.id}
              className="flex flex-col justify-between gap-4 rounded-2xl border border-dashed border-brand-400 bg-brand-50/50 p-5 dark:bg-ink-900/60"
            >
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-full bg-brand-500/15 px-2.5 py-0.5 text-xs font-semibold text-brand-600 dark:text-brand-400">
                    {KIND_LABEL[c.kind]}
                  </span>
                  <span className="text-xs text-fg-subtle">Expires {dateFmt.format(new Date(c.expiresAt))}</span>
                </div>
                <p className="font-display text-2xl font-bold text-fg">{headlineFor(c)}</p>
                <p className="text-sm text-fg-muted">{c.description}</p>
                {c.minSubtotalKobo > 0 && (
                  <p className="text-xs text-fg-subtle">Min. order {formatMoney(c.minSubtotalKobo, "NGN")}</p>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
                <button
                  type="button"
                  onClick={() => copyCode(c.id, c.code)}
                  className="inline-flex items-center gap-2 rounded-xl bg-surface px-3 py-1.5 font-mono text-xs font-bold text-fg ring-1 ring-line transition hover:bg-hover"
                  title="Copy coupon code"
                >
                  <span>{c.code}</span>
                  <span className="font-sans text-[11px] font-semibold text-accent">
                    {copiedId === c.id ? "Copied!" : "Copy"}
                  </span>
                </button>
                <Link
                  href={`/checkout?coupon=${encodeURIComponent(c.code)}`}
                  className="text-xs font-semibold text-accent hover:underline"
                >
                  Use at checkout →
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}

      {pastCoupons.length > 0 && (
        <div>
          <button
            type="button"
            onClick={() => setShowPast((v) => !v)}
            aria-expanded={showPast}
            className="text-sm font-semibold text-fg-muted transition hover:text-fg"
          >
            {showPast ? "Hide" : "Show"} used &amp; expired coupons ({pastCoupons.length})
          </button>

          {showPast && (
            <div className="mt-3 flex flex-col gap-3">
              <div className="grid gap-3 sm:grid-cols-2">
                {pagedPast.map((c) => (
                  <article
                    key={c.id}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-line bg-fill/40 p-4 opacity-75"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-fg">{c.code}</span>
                        <span
                          className={clsx(
                            "rounded-full px-2 py-0.5 text-[11px] font-semibold",
                            c.status === "used"
                              ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                              : "bg-fill text-fg-subtle",
                          )}
                        >
                          {c.status === "used" ? "Used" : "Expired"}
                        </span>
                      </div>
                      <p className="mt-1 truncate text-xs text-fg-muted">{c.description}</p>
                    </div>
                    <span className="shrink-0 font-display text-sm font-bold text-fg-muted">{headlineFor(c)}</span>
                  </article>
                ))}
              </div>
              <Pagination
                page={safePastPage}
                totalPages={pastTotalPages}
                totalItems={pastCoupons.length}
                pageSize={PAST_PAGE_SIZE}
                itemLabel="coupon"
                hideWhenSinglePage
                onPageChange={setPastPage}
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
}

