import { clsx } from "clsx";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Pagination } from "@/components/ui/pagination";
import { CouponWallet } from "@/features/rewards/components/coupon-wallet";
import { LuckyDayStreakCard } from "@/features/rewards/components/lucky-day-streak-card";
import { RedeemTiers } from "@/features/rewards/components/redeem-tiers";
import { RewardsSkeleton } from "@/features/rewards/components/rewards-skeleton";
import { getRewardsPageData, WEEKLY_MILESTONES } from "@/features/rewards/data";
import { buildPageHref, parsePage } from "@/lib/pagination";

export const metadata: Metadata = {
  title: "Rewards",
  robots: { index: false, follow: false },
};

const dateFmt = new Intl.DateTimeFormat("en-NG", { dateStyle: "medium", timeStyle: "short" });

export default function RewardsPage({ searchParams }: PageProps<"/rewards">) {
  return (
    <main className="mx-auto w-full max-w-5xl px-5 py-10">
      <h1 className="mb-8 font-display text-3xl font-bold tracking-tight text-fg">Rewards</h1>
      <Suspense fallback={<RewardsSkeleton />}>
        <RewardsContent searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function RewardsContent({ searchParams }: { searchParams: PageProps<"/rewards">["searchParams"] }) {
  const sp = await searchParams;
  const requestedTxPage = parsePage(sp.txPage);
  const {
    balance,
    lifetimePoints,
    weeklyOrders,
    currentStreakWeeks,
    longestStreakWeeks,
    luckyDayOfWeek,
    luckyDayUpdatedAt,
    serverNowMs,
    tiers,
    activeCoupons,
    pastCoupons,
    transactions,
    txTotal,
    txPage,
    txTotalPages,
    txPageSize,
  } = await getRewardsPageData({ txPage: requestedTxPage });

  const maxThreshold = WEEKLY_MILESTONES[WEEKLY_MILESTONES.length - 1].threshold;
  const nextMilestone = WEEKLY_MILESTONES.find((m) => weeklyOrders < m.threshold);
  const progressPct = Math.min(100, Math.round((weeklyOrders / maxThreshold) * 100));
  const card = "rounded-3xl bg-surface p-6 shadow-sm ring-1 ring-line";

  return (
    <div className="flex flex-col gap-6">
      {/* Points hero */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-plum-500 to-plum-700 p-6 text-white shadow-lg sm:p-8">
        <div aria-hidden className="absolute -top-20 -right-16 size-64 rounded-full bg-brand-500/25 blur-3xl" />
        <div className="relative flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="text-xs font-bold tracking-[0.14em] text-plum-100 uppercase">Available balance</p>
            <p className="mt-2 font-display text-4xl font-bold tracking-tight tabular-nums sm:text-5xl">
              {balance.toLocaleString()} <span className="text-xl font-semibold text-plum-100">pts</span>
            </p>
            <p className="mt-2 text-sm text-plum-100">
              Earn 1 point per ₦100 spent on food · {lifetimePoints.toLocaleString()} lifetime points earned
            </p>
          </div>
          <Link
            href="/restaurants"
            className="inline-flex h-11 items-center rounded-2xl bg-white px-5 text-sm font-semibold text-plum-700 shadow-sm transition hover:bg-brand-50"
          >
            Order food to earn →
          </Link>
        </div>
      </section>

      {/* Redeem points */}
      <section className="flex flex-col gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-fg">Redeem points</h2>
          <p className="text-sm text-fg-subtle">Turn your points into personal discount codes you can apply at checkout.</p>
        </div>
        <RedeemTiers balance={balance} tiers={tiers} />
      </section>

      <LuckyDayStreakCard
        currentStreakWeeks={currentStreakWeeks}
        longestStreakWeeks={longestStreakWeeks}
        initialLuckyDay={luckyDayOfWeek}
        initialLuckyDayUpdatedAt={luckyDayUpdatedAt}
        serverNowMs={serverNowMs}
      />

      {/* Weekly milestones */}
      <section className={card}>
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2 className="font-display text-xl font-bold text-fg">Weekly order milestones</h2>
            <p className="mt-0.5 text-sm text-fg-subtle">
              {nextMilestone
                ? `${nextMilestone.threshold - weeklyOrders} more paid ${nextMilestone.threshold - weeklyOrders === 1 ? "order" : "orders"} this week to unlock ${nextMilestone.percent}% off`
                : "You've unlocked every weekly milestone this week!"}
            </p>
          </div>
          <span className="font-display text-lg font-bold text-fg tabular-nums">
            {weeklyOrders} {weeklyOrders === 1 ? "order" : "orders"} this week
          </span>
        </div>

        <div className="mt-4 h-3 overflow-hidden rounded-full bg-fill">
          <div
            className="h-full rounded-full bg-gradient-to-r from-brand-400 to-brand-500 transition-[width]"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-3">
          {WEEKLY_MILESTONES.map((m) => {
            const reached = weeklyOrders >= m.threshold;
            return (
              <div
                key={m.threshold}
                className={clsx(
                  "flex items-center justify-between rounded-2xl border p-4",
                  reached
                    ? "border-emerald-300 bg-emerald-50/60 dark:border-emerald-800 dark:bg-emerald-950/30"
                    : "border-line bg-fill/40",
                )}
              >
                <div>
                  <p className="font-display text-lg font-bold text-fg">{m.percent}% off</p>
                  <p className="text-xs text-fg-subtle">{m.threshold} orders / week</p>
                </div>
                <span
                  className={clsx(
                    "rounded-full px-2.5 py-1 text-xs font-semibold",
                    reached
                      ? "bg-emerald-600 text-white"
                      : "bg-surface text-fg-subtle ring-1 ring-line",
                  )}
                >
                  {reached ? "Unlocked" : `${Math.max(0, m.threshold - weeklyOrders)} left`}
                </span>
              </div>
            );
          })}
        </div>
      </section>

      {/* Coupon wallet */}
      <section className={card}>
        <h2 className="mb-1 font-display text-xl font-bold text-fg">Your coupons</h2>
        <p className="mb-5 text-sm text-fg-subtle">Personal codes granted from signup, milestones, and redeemed points.</p>
        <CouponWallet activeCoupons={activeCoupons} pastCoupons={pastCoupons} />
      </section>

      {/* Points ledger */}
      <section id="points-activity" className={card}>
        <h2 className="mb-1 font-display text-xl font-bold text-fg">Points activity</h2>
        <p className="mb-4 text-sm text-fg-subtle">Recent points earned on orders and spent on rewards.</p>
        {transactions.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-line-strong p-6 text-center text-sm text-fg-subtle">
            No points activity yet. Complete an order to earn your first points.
          </p>
        ) : (
          <>
            <ul className="divide-y divide-line">
              {transactions.map((tx) => (
                <li key={tx.id} className="flex items-center justify-between gap-4 py-3.5">
                  <div className="min-w-0">
                    <p className="truncate font-medium text-fg">
                      {tx.orderId ? (
                        <Link href={`/orders/${tx.orderId}`} className="hover:text-accent hover:underline">
                          {tx.description}
                        </Link>
                      ) : (
                        tx.description
                      )}
                    </p>
                    <p className="text-xs text-fg-subtle">{dateFmt.format(new Date(tx.createdAt))}</p>
                  </div>
                  <span
                    className={clsx(
                      "shrink-0 font-display text-base font-bold tabular-nums",
                      tx.points > 0 ? "text-emerald-600 dark:text-emerald-400" : "text-fg-muted",
                    )}
                  >
                    {tx.points > 0 ? `+${tx.points}` : tx.points} pts
                  </span>
                </li>
              ))}
            </ul>
            <Pagination
              page={txPage}
              totalPages={txTotalPages}
              totalItems={txTotal}
              pageSize={txPageSize}
              itemLabel="entry"
              hrefForPage={(nextPage) =>
                `${buildPageHref("/rewards", { txPage: nextPage }, "txPage")}#points-activity`
              }
              className="mt-4 border-t border-line pt-4"
            />
          </>
        )}
      </section>
    </div>
  );
}

