import { clsx } from "clsx";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PeakHoursChart, RevenueOrdersChart, StatusDonutChart } from "@/features/admin/components/dashboard-charts";
import { card, Delta, Skeleton } from "@/features/admin/components/ui";
import { getDashboardStats } from "@/features/admin/data";
import { formatMoney } from "@/lib/money";

export const metadata: Metadata = { title: "Admin" };

const PERIODS = [7, 30, 90] as const;

export default function AdminOverviewPage({ searchParams }: PageProps<"/admin">) {
  return (
    <Suspense fallback={<OverviewSkeleton />}>
      <Overview searchParams={searchParams} />
    </Suspense>
  );
}

async function Overview({ searchParams }: { searchParams: PageProps<"/admin">["searchParams"] }) {
  const raw = Number((await searchParams).days);
  const days = PERIODS.includes(raw as (typeof PERIODS)[number]) ? raw : 30;
  const s = await getDashboardStats(days);

  const totalStatusOrders = Object.values(s.status_counts).reduce((sum, n) => sum + (n ?? 0), 0);
  const conversionPct = totalStatusOrders > 0 ? Math.round((s.orders / totalStatusOrders) * 100) : 0;

  const topMaxQty = Math.max(1, ...s.top_items.map((t) => t.quantity));
  const restMaxRev = Math.max(1, ...s.by_restaurant.map((r) => r.revenue_kobo));
  const totalFulfillment = s.fulfillment.deliveryOrders + s.fulfillment.pickupOrders;
  const deliveryPct =
    totalFulfillment > 0 ? Math.round((s.fulfillment.deliveryOrders / totalFulfillment) * 100) : 0;

  return (
    <div className="flex flex-col gap-6">
      {/* Header controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-fg-muted">
          Showing the last <span className="font-semibold text-fg">{days} days</span> compared against the prior {days} days.
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/staff"
            className="inline-flex h-10 items-center gap-2 rounded-full bg-surface px-4 text-xs font-semibold text-fg ring-1 ring-line transition hover:bg-hover"
          >
            <span className="size-2 rounded-full bg-emerald-500" aria-hidden />
            {s.active_orders} active in kitchen
          </Link>
          <div className="flex gap-1 rounded-full bg-surface p-1 ring-1 ring-line">
            {PERIODS.map((p) => (
              <Link
                key={p}
                href={`/admin?days=${p}`}
                aria-current={p === days ? "page" : undefined}
                className={clsx(
                  "rounded-full px-4 py-1.5 text-xs font-semibold transition",
                  p === days ? "bg-plum-500 text-white" : "text-fg-muted hover:text-fg",
                )}
              >
                {p}d
              </Link>
            ))}
          </div>
        </div>
      </div>

      {/* Hero KPI strip */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <Stat
          label="Revenue"
          value={formatMoney(s.revenue_kobo, s.currency)}
          delta={<Delta current={s.revenue_kobo} previous={s.revenue_prev_kobo} />}
        />
        <Stat
          label="Paid orders"
          value={s.orders.toLocaleString()}
          delta={<Delta current={s.orders} previous={s.orders_prev} />}
        />
        <Stat label="Avg order value" value={formatMoney(s.avg_order_kobo, s.currency)} />
        <Stat
          label="New customers"
          value={s.new_customers.toLocaleString()}
          delta={<Delta current={s.new_customers} previous={s.new_customers_prev} />}
        />
        <Stat
          label="Paid conversion"
          value={`${conversionPct}%`}
          sub={`${totalStatusOrders.toLocaleString()} total checkouts`}
        />
      </div>

      {/* Interactive daily trend */}
      <RevenueOrdersChart
        daily={s.daily}
        currency={s.currency}
        days={days}
        activeOrders={s.active_orders}
      />

      {/* Mid-row visualizations */}
      <div className="grid gap-6 lg:grid-cols-2">
        <StatusDonutChart statusCounts={s.status_counts} />
        <PeakHoursChart hourly={s.hourly} currency={s.currency} />
      </div>

      {/* Bottom breakdowns */}
      <div className="grid gap-6 lg:grid-cols-3">
        <section className={card}>
          <h2 className="mb-4 font-display text-lg font-bold text-fg">Top dishes</h2>
          {s.top_items.length === 0 ? (
            <Empty />
          ) : (
            <ol className="flex flex-col gap-3.5">
              {s.top_items.map((t, i) => (
                <li key={t.name} className="flex flex-col gap-1.5">
                  <div className="flex items-center gap-2.5 text-sm">
                    <span className="grid size-6 shrink-0 place-items-center rounded-full bg-brand-50 text-xs font-bold text-brand-600 dark:bg-ink-800 dark:text-brand-400">
                      {i + 1}
                    </span>
                    <span className="flex-1 truncate font-medium text-fg">{t.name}</span>
                    <span className="shrink-0 text-xs font-semibold text-fg-muted tabular-nums">
                      {t.quantity} sold · {formatMoney(t.revenue_kobo, s.currency)}
                    </span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-fill">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-brand-400 to-brand-500"
                      style={{ width: `${Math.round((t.quantity / topMaxQty) * 100)}%` }}
                    />
                  </div>
                </li>
              ))}
            </ol>
          )}
        </section>

        <section className={card}>
          <h2 className="mb-4 font-display text-lg font-bold text-fg">Revenue by restaurant</h2>
          <ul className="flex flex-col gap-3.5">
            {s.by_restaurant.map((r) => (
              <li key={r.name} className="flex flex-col gap-1.5">
                <div className="flex items-baseline justify-between gap-3 text-sm">
                  <span className="truncate font-medium text-fg">{r.name}</span>
                  <span className="shrink-0 text-xs text-fg-muted tabular-nums">
                    <span className="font-semibold text-fg">{formatMoney(r.revenue_kobo, s.currency)}</span> · {r.orders}
                  </span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-fill">
                  <div
                    className="h-full rounded-full bg-plum-500"
                    style={{ width: `${Math.round((r.revenue_kobo / restMaxRev) * 100)}%` }}
                  />
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section className={card}>
          <h2 className="mb-4 font-display text-lg font-bold text-fg">Fulfilment &amp; economics</h2>

          <div className="flex flex-col gap-5">
            <div>
              <div className="mb-1.5 flex justify-between text-xs font-semibold text-fg-muted">
                <span>Delivery ({s.fulfillment.deliveryOrders})</span>
                <span>Pickup ({s.fulfillment.pickupOrders})</span>
              </div>
              <div className="flex h-3 overflow-hidden rounded-full bg-fill">
                {totalFulfillment > 0 && (
                  <>
                    <div className="bg-plum-500" style={{ width: `${deliveryPct}%` }} />
                    <div className="bg-brand-400" style={{ width: `${100 - deliveryPct}%` }} />
                  </>
                )}
              </div>
            </div>

            <dl className="grid grid-cols-2 gap-3">
              <div className="rounded-2xl bg-fill/50 p-3.5">
                <dt className="text-xs text-fg-subtle">Kitchen tips</dt>
                <dd className="mt-1 font-display text-lg font-bold text-fg tabular-nums">
                  {formatMoney(s.economics.totalTipsKobo, s.currency)}
                </dd>
              </div>
              <div className="rounded-2xl bg-fill/50 p-3.5">
                <dt className="text-xs text-fg-subtle">Coupon discounts</dt>
                <dd className="mt-1 font-display text-lg font-bold text-fg tabular-nums">
                  {formatMoney(s.economics.totalDiscountsKobo, s.currency)}
                </dd>
              </div>
              <div className="rounded-2xl bg-fill/50 p-3.5">
                <dt className="text-xs text-fg-subtle">Points earned</dt>
                <dd className="mt-1 font-display text-lg font-bold text-emerald-600 tabular-nums dark:text-emerald-400">
                  +{s.economics.pointsEarned.toLocaleString()}
                </dd>
              </div>
              <div className="rounded-2xl bg-fill/50 p-3.5">
                <dt className="text-xs text-fg-subtle">Points redeemed</dt>
                <dd className="mt-1 font-display text-lg font-bold text-accent tabular-nums">
                  {s.economics.pointsRedeemed.toLocaleString()}
                </dd>
              </div>
            </dl>
          </div>
        </section>
      </div>
    </div>
  );
}

function Stat({
  label,
  value,
  delta,
  sub,
}: {
  label: string;
  value: string;
  delta?: React.ReactNode;
  sub?: string;
}) {
  return (
    <div className={card}>
      <p className="text-xs font-semibold tracking-wide text-fg-subtle uppercase">{label}</p>
      <p className="mt-1.5 font-display text-2xl font-bold text-fg tabular-nums">{value}</p>
      <div className="mt-1 min-h-5">
        {delta ?? (sub ? <span className="text-xs text-fg-subtle">{sub}</span> : null)}
      </div>
    </div>
  );
}

function Empty() {
  return <p className="py-6 text-center text-sm text-fg-subtle">No orders in this period yet</p>;
}

function OverviewSkeleton() {
  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {[0, 1, 2, 3, 4].map((i) => (
          <Skeleton key={i} className="h-28" />
        ))}
      </div>
      <Skeleton className="h-72" />
      <div className="grid gap-6 lg:grid-cols-2">
        <Skeleton className="h-64" />
        <Skeleton className="h-64" />
      </div>
    </div>
  );
}
