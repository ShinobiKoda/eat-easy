"use client";

import { clsx } from "clsx";
import Link from "next/link";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { FormMessage } from "@/components/ui/field";
import { formatMoney } from "@/lib/money";
import { redeemPoints } from "../actions";
import type { RewardTier } from "../data";

export function RedeemTiers({ balance, tiers }: { balance: number; tiers: RewardTier[] }) {
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [error, setError] = useState<string>();
  const [redeemed, setRedeemed] = useState<{ code: string; description: string } | null>(null);
  const [copied, setCopied] = useState(false);
  const [pending, startTransition] = useTransition();

  function handleRedeem(tierId: string) {
    setError(undefined);
    setRedeemed(null);
    setCopied(false);

    startTransition(async () => {
      const res = await redeemPoints(tierId);
      setConfirmId(null);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setRedeemed({ code: res.coupon.code, description: res.coupon.description });
    });
  }

  async function copyCode(code: string) {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard may be blocked in non-HTTPS contexts; code stays selectable on screen.
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <FormMessage>{error}</FormMessage>

      {redeemed && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-100"
        >
          <div>
            <p className="font-semibold">Reward unlocked: {redeemed.description}</p>
            <p className="mt-0.5 text-sm">
              Use code <span className="font-mono font-bold">{redeemed.code}</span> at checkout.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => copyCode(redeemed.code)}
              className="rounded-xl bg-surface px-3.5 py-2 text-xs font-semibold text-fg ring-1 ring-line transition hover:bg-hover"
            >
              {copied ? "Copied!" : "Copy code"}
            </button>
            <Link
              href={`/checkout?coupon=${encodeURIComponent(redeemed.code)}`}
              className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-emerald-700"
            >
              Use at checkout →
            </Link>
          </div>
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-3">
        {tiers.map((tier) => {
          const canAfford = balance >= tier.pointsCost;
          const pct = Math.min(100, Math.round((balance / tier.pointsCost) * 100));
          const shortfall = Math.max(0, tier.pointsCost - balance);
          const isConfirming = confirmId === tier.id;

          return (
            <article
              key={tier.id}
              className={clsx(
                "flex flex-col justify-between gap-4 rounded-3xl bg-surface p-6 shadow-sm ring-1 transition",
                canAfford ? "ring-plum-300 dark:ring-plum-700" : "ring-line",
              )}
            >
              <div>
                <div className="flex items-baseline justify-between gap-2">
                  <h3 className="font-display text-2xl font-bold text-fg">{tier.name}</h3>
                  <span className="rounded-full bg-plum-500/10 px-3 py-1 text-xs font-bold text-plum-600 tabular-nums dark:text-plum-300">
                    {tier.pointsCost.toLocaleString()} pts
                  </span>
                </div>
                <p className="mt-2 text-sm text-fg-muted">{tier.description}</p>
                <p className="mt-2 text-xs text-fg-subtle">
                  {tier.minSubtotalKobo > 0
                    ? `Min. order ${formatMoney(tier.minSubtotalKobo, "NGN")} · `
                    : ""}
                  Valid for {tier.validDays} days
                </p>
              </div>

              {!canAfford ? (
                <div className="flex flex-col gap-2">
                  <div className="h-2 overflow-hidden rounded-full bg-fill">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-brand-400 to-brand-500 transition-[width]"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <p className="text-xs font-medium text-fg-subtle tabular-nums">
                    {shortfall.toLocaleString()} more {shortfall === 1 ? "point" : "points"} needed
                  </p>
                </div>
              ) : isConfirming ? (
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    pending={pending}
                    onClick={() => handleRedeem(tier.id)}
                    className="h-10 flex-1 px-3 text-sm"
                  >
                    Confirm ({tier.pointsCost} pts)
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    disabled={pending}
                    onClick={() => setConfirmId(null)}
                    className="h-10 px-3 text-sm"
                  >
                    Cancel
                  </Button>
                </div>
              ) : (
                <Button
                  type="button"
                  disabled={pending}
                  onClick={() => {
                    setError(undefined);
                    setConfirmId(tier.id);
                  }}
                  className="h-10 w-full text-sm"
                >
                  Redeem {tier.pointsCost.toLocaleString()} pts
                </Button>
              )}
            </article>
          );
        })}
      </div>
    </div>
  );
}

