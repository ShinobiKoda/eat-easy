import { clsx } from "clsx";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { card, Delta, Skeleton } from "@/features/admin/components/ui";
import { getDashboardStats } from "@/features/admin/data";
import { STATUS_LABEL } from "@/features/orders/data";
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
  const max = Math.max(1, ...s.daily.map((d) => d.revenue_kobo));
  const dayFmt = new Intl.DateTimeFormat("en-NG", { day: "numeric", month: "short", timeZone: "UTC" });

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-ink-500">Last {days} days, compared with the {days} days before.</p>
        <div className="flex gap-1 rounded-full bg-white p-1 ring-1 ring-ink-100 dark:bg-ink-800 dark:ring-ink-700">
          {PERIODS.map((p) => (
            <Link key={p} href={`/admin?days=${p}`} aria-current={p === days ? "page" : undefined}
              className={clsx("rounded-full px-4 py-1.5 text-sm font-semibold", p === days ? "bg-plum-500 text-white" : "text-ink-600 dark:text-ink-300")}>
              {p}d
            </Link>
          ))}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Revenue" value={formatMoney(s.revenue_kobo, s.currency)} delta={<Delta current={s.revenue_kobo} previous={s.revenue_prev_kobo} />} />
        <Stat label="Paid orders" value={s.orders.toLocaleString()} delta={<Delta current={s.orders} previous={s.orders_prev} />} />
        <Stat label="Average order" value={formatMoney(s.avg_order_kobo, s.currency)} />
        <Stat label="New customers" value={s.new_customers.toLocaleString()} delta={<Delta current={s.new_customers} previous={s.new_customers_prev} />} />
      </div>

      <section className={card}>
        <div className="mb-6 flex items-baseline justify-between">
          <h2 className="font-display text-lg font-bold">Revenue per day</h2>
          <Link href="/staff" className="text-sm font-semibold text-plum-500 hover:underline">{s.active_orders} active in kitchen →</Link>
        </div>
        <div className="flex h-48 items-end gap-[3px]" role="img" aria-label={`Daily revenue over the last ${days} days`}>
          {s.daily.map((d) => (
            <div key={d.day} className="group relative flex h-full flex-1 items-end">
              <div
                className="w-full rounded-t-md bg-gradient-to-t from-plum-500 to-plum-300 transition group-hover:from-brand-500 group-hover:to-brand-400"
                style={{ height: `${Math.max(d.revenue_kobo > 0 ? 3 : 1, (d.revenue_kobo / max) * 100)}%` }}
              />
              <div className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-2 hidden -translate-x-1/2 rounded-lg bg-ink-900 px-3 py-2 text-xs whitespace-nowrap text-white group-hover:block">
                {dayFmt.format(new Date(d.day))}: {formatMoney(d.revenue_kobo, s.currency)} · {d.orders} orders
              </div>
            </div>
          ))}
        </div>
        <div className="mt-2 flex justify-between text-xs text-ink-400">
          <span>{s.daily[0] && dayFmt.format(new Date(s.daily[0].day))}</span>
          <span>Today</span>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-3">
        <section className={card}>
          <h2 className="mb-4 font-display text-lg font-bold">Top dishes</h2>
          {s.top_items.length === 0 ? <Empty /> : (
            <ol className="flex flex-col gap-3">
              {s.top_items.map((t, i) => (
                <li key={t.name} className="flex items-center gap-3">
                  <span className="grid size-7 place-items-center rounded-full bg-brand-50 text-sm font-bold text-brand-600">{i + 1}</span>
                  <span className="flex-1 truncate">{t.name}</span>
                  <span className="text-sm text-ink-500">{t.quantity} sold</span>
                </li>
              ))}
            </ol>
          )}
        </section>
        <section className={card}>
          <h2 className="mb-4 font-display text-lg font-bold">By restaurant</h2>
          <ul className="flex flex-col gap-3">
            {s.by_restaurant.map((r) => (
              <li key={r.name} className="flex items-center justify-between gap-3">
                <span className="truncate">{r.name}</span>
                <span className="text-right text-sm"><span className="font-semibold">{formatMoney(r.revenue_kobo, s.currency)}</span><span className="block text-ink-500">{r.orders} orders</span></span>
              </li>
            ))}
          </ul>
        </section>
        <section className={card}>
          <h2 className="mb-4 font-display text-lg font-bold">Orders by status</h2>
          {Object.keys(s.status_counts).length === 0 ? <Empty /> : (
            <ul className="flex flex-col gap-2">
              {Object.entries(s.status_counts).map(([status, n]) => (
                <li key={status}>
                  <Link href={`/admin/orders?status=${status}`} className="flex justify-between rounded-xl px-2 py-1 hover:bg-ink-50 dark:hover:bg-ink-700">
                    <span>{STATUS_LABEL[status as keyof typeof STATUS_LABEL]}</span>
                    <span className="font-semibold">{n}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}

function Stat({ label, value, delta }: { label: string; value: string; delta?: React.ReactNode }) {
  return (
    <div className={card}>
      <p className="text-sm text-ink-500">{label}</p>
      <p className="mt-1 font-display text-2xl font-bold tabular-nums">{value}</p>
      <div className="mt-1 h-5">{delta}</div>
    </div>
  );
}

function Empty() {
  return <p className="py-6 text-center text-sm text-ink-400">No orders in this period yet</p>;
}

function OverviewSkeleton() {
  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-28" />)}</div>
      <Skeleton className="h-72" />
    </div>
  );
}
