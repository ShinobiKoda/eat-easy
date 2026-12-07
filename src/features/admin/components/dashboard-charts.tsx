"use client";

import { clsx } from "clsx";
import Link from "next/link";
import { useMemo, useState } from "react";
import { STATUS_LABEL, type OrderStatus } from "@/features/orders/status";
import { formatMoney } from "@/lib/money";

type DailyPoint = { day: string; revenue_kobo: number; orders: number };
type HourlyPoint = { hour: number; orders: number; revenueKobo: number };

const dayFmt = new Intl.DateTimeFormat("en-NG", { day: "numeric", month: "short", timeZone: "UTC" });

export function RevenueOrdersChart({
  daily,
  currency,
  days,
  activeOrders,
}: {
  daily: DailyPoint[];
  currency: string;
  days: number;
  activeOrders: number;
}) {
  const [metric, setMetric] = useState<"revenue" | "orders">("revenue");
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const width = 760;
  const height = 220;
  const padX = 16;
  const padTop = 18;
  const padBottom = 10;
  const chartW = width - padX * 2;
  const chartH = height - padTop - padBottom;

  const maxVal = useMemo(() => {
    const vals = daily.map((d) => (metric === "revenue" ? d.revenue_kobo : d.orders));
    return Math.max(1, ...vals);
  }, [daily, metric]);

  const points = useMemo(() => {
    const count = Math.max(1, daily.length);
    return daily.map((d, i) => {
      const val = metric === "revenue" ? d.revenue_kobo : d.orders;
      const x = count === 1 ? padX + chartW / 2 : padX + (i / (count - 1)) * chartW;
      const y = padTop + chartH - (val / maxVal) * chartH;
      return { x, y, val, day: d.day, revenue_kobo: d.revenue_kobo, orders: d.orders };
    });
  }, [daily, metric, chartW, chartH, maxVal]);

  const linePath = useMemo(() => {
    if (points.length === 0) return "";
    return points.map((p, i) => `${i === 0 ? "M" : "L"}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
  }, [points]);

  const areaPath = useMemo(() => {
    if (points.length === 0) return "";
    const baseline = padTop + chartH;
    const first = points[0];
    const last = points[points.length - 1];
    return `${linePath} L${last.x.toFixed(1)},${baseline} L${first.x.toFixed(1)},${baseline} Z`;
  }, [linePath, points, chartH]);

  const activePoint = hoverIdx !== null ? points[hoverIdx] : points[points.length - 1];
  const avgVal =
    activePoint && activePoint.orders > 0
      ? Math.round(activePoint.revenue_kobo / activePoint.orders)
      : 0;

  return (
    <section className="rounded-3xl bg-surface p-6 shadow-sm ring-1 ring-line">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="font-display text-lg font-bold text-fg">
              {metric === "revenue" ? "Revenue" : "Paid orders"} trend
            </h2>
            <Link href="/staff" className="text-xs font-semibold text-accent hover:underline">
              {activeOrders} active in kitchen →
            </Link>
          </div>
          {activePoint && (
            <p className="mt-1 text-sm text-fg-muted">
              <span className="font-semibold text-fg">{dayFmt.format(new Date(activePoint.day))}</span>
              {" · "}
              <span className="font-semibold text-accent tabular-nums">
                {formatMoney(activePoint.revenue_kobo, currency)}
              </span>
              {" · "}
              <span className="tabular-nums">{activePoint.orders} orders</span>
              {avgVal > 0 && (
                <span className="text-fg-subtle tabular-nums"> ({formatMoney(avgVal, currency)} avg)</span>
              )}
            </p>
          )}
        </div>

        <div className="flex gap-1 rounded-full bg-fill p-1" role="group" aria-label="Chart metric">
          {(
            [
              { id: "revenue", label: "Revenue" },
              { id: "orders", label: "Orders" },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              aria-pressed={metric === tab.id}
              onClick={() => setMetric(tab.id)}
              className={clsx(
                "rounded-full px-4 py-1.5 text-xs font-semibold transition",
                metric === tab.id ? "bg-surface text-fg shadow-xs" : "text-fg-muted hover:text-fg",
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="relative">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-56 w-full overflow-visible"
          role="img"
          aria-label={`Daily ${metric} over the last ${days} days`}
          onMouseLeave={() => setHoverIdx(null)}
        >
          <defs>
            <linearGradient id="admin-chart-area" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={metric === "revenue" ? "#ff7b2c" : "#615793"} stopOpacity="0.32" />
              <stop offset="100%" stopColor={metric === "revenue" ? "#ff7b2c" : "#615793"} stopOpacity="0.01" />
            </linearGradient>
          </defs>

          {/* Horizontal reference gridlines */}
          {[0, 0.5, 1].map((t) => {
            const y = padTop + chartH * (1 - t);
            return (
              <line
                key={t}
                x1={padX}
                x2={width - padX}
                y1={y}
                y2={y}
                stroke="currentColor"
                className="text-line"
                strokeDasharray={t === 0 ? undefined : "4 4"}
              />
            );
          })}

          {areaPath && <path d={areaPath} fill="url(#admin-chart-area)" />}
          {linePath && (
            <path
              d={linePath}
              fill="none"
              stroke={metric === "revenue" ? "#ff7b2c" : "#615793"}
              strokeWidth={2.5}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}

          {/* Hover vertical marker + dot */}
          {activePoint && (
            <>
              <line
                x1={activePoint.x}
                x2={activePoint.x}
                y1={padTop}
                y2={padTop + chartH}
                stroke="currentColor"
                className="text-line-strong"
                strokeDasharray="3 3"
              />
              <circle
                cx={activePoint.x}
                cy={activePoint.y}
                r={5}
                fill={metric === "revenue" ? "#ff7b2c" : "#615793"}
                stroke="var(--surface)"
                strokeWidth={2.5}
              />
            </>
          )}

          {/* Invisible hover columns for crisp pointer tracking */}
          {points.map((p, i) => {
            const colW = points.length > 1 ? chartW / points.length : chartW;
            return (
              <rect
                key={p.day}
                x={Math.max(0, p.x - colW / 2)}
                y={0}
                width={colW}
                height={height}
                fill="transparent"
                onMouseEnter={() => setHoverIdx(i)}
              />
            );
          })}
        </svg>

        <div className="mt-2 flex justify-between text-xs text-fg-subtle">
          <span>{daily[0] && dayFmt.format(new Date(daily[0].day))}</span>
          <span>
            Peak:{" "}
            {metric === "revenue"
              ? formatMoney(maxVal, currency)
              : `${maxVal.toLocaleString()} orders`}
          </span>
          <span>Today</span>
        </div>
      </div>
    </section>
  );
}

const STATUS_COLOR: Record<OrderStatus, string> = {
  completed: "#10b981",
  ready: "#3b82f6",
  preparing: "#ff7b2c",
  paid: "#615793",
  pending_payment: "#ffb01d",
  payment_failed: "#ef4444",
  cancelled: "#8e8ea9",
};

export function StatusDonutChart({
  statusCounts,
}: {
  statusCounts: Partial<Record<OrderStatus, number>>;
}) {
  const entries = (Object.entries(statusCounts) as [OrderStatus, number][])
    .filter(([, count]) => count > 0)
    .sort((a, b) => b[1] - a[1]);

  const total = entries.reduce((sum, [, n]) => sum + n, 0);
  const paidCount = entries
    .filter(([s]) => s === "paid" || s === "preparing" || s === "ready" || s === "completed")
    .reduce((sum, [, n]) => sum + n, 0);
  const conversionPct = total > 0 ? Math.round((paidCount / total) * 100) : 0;

  const radius = 54;
  const circumference = 2 * Math.PI * radius;

  const segments = entries.reduce<
    { status: OrderStatus; count: number; len: number; offset: number; color: string }[]
  >((acc, [status, count]) => {
    const prevOffset = acc.length > 0 ? acc[acc.length - 1].offset + acc[acc.length - 1].len : 0;
    const len = total > 0 ? (count / total) * circumference : 0;
    acc.push({
      status,
      count,
      len,
      offset: prevOffset,
      color: STATUS_COLOR[status] ?? "#8e8ea9",
    });
    return acc;
  }, []);

  return (
    <section className="rounded-3xl bg-surface p-6 shadow-sm ring-1 ring-line">
      <div className="mb-5 flex items-baseline justify-between gap-2">
        <h2 className="font-display text-lg font-bold text-fg">Order status breakdown</h2>
        <span className="text-xs font-semibold text-fg-subtle">{conversionPct}% paid rate</span>
      </div>

      {total === 0 ? (
        <p className="py-10 text-center text-sm text-fg-subtle">No orders in this period yet</p>
      ) : (
        <div className="flex flex-col items-center gap-6 sm:flex-row">
          <div className="relative size-40 shrink-0">
            <svg viewBox="0 0 140 140" className="size-full -rotate-90" role="img" aria-label="Order status distribution">
              <circle cx="70" cy="70" r={radius} fill="none" stroke="var(--fill)" strokeWidth="18" />
              {segments.map((seg) => (
                <circle
                  key={seg.status}
                  cx="70"
                  cy="70"
                  r={radius}
                  fill="none"
                  stroke={seg.color}
                  strokeWidth="18"
                  strokeDasharray={`${seg.len} ${circumference}`}
                  strokeDashoffset={-seg.offset}
                />
              ))}
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="font-display text-2xl font-bold text-fg tabular-nums">{total}</span>
              <span className="text-[11px] font-semibold text-fg-subtle">orders</span>
            </div>
          </div>

          <ul className="flex w-full flex-1 flex-col gap-1.5">
            {segments.map((seg) => {
              const pct = Math.round((seg.count / total) * 100);
              return (
                <li key={seg.status}>
                  <Link
                    href={`/admin/orders?status=${seg.status}`}
                    className="flex items-center justify-between gap-3 rounded-xl px-2.5 py-1.5 text-sm transition hover:bg-hover"
                  >
                    <span className="flex items-center gap-2 text-fg">
                      <span className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: seg.color }} aria-hidden />
                      <span>{STATUS_LABEL[seg.status]}</span>
                    </span>
                    <span className="font-semibold text-fg-muted tabular-nums">
                      {seg.count} <span className="text-xs font-normal text-fg-subtle">({pct}%)</span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </section>
  );
}

export function PeakHoursChart({ hourly, currency }: { hourly: HourlyPoint[]; currency: string }) {
  const maxOrders = Math.max(1, ...hourly.map((h) => h.orders));
  const peak = [...hourly].sort((a, b) => b.orders - a.orders)[0];
  const hasOrders = hourly.some((h) => h.orders > 0);

  return (
    <section className="rounded-3xl bg-surface p-6 shadow-sm ring-1 ring-line">
      <div className="mb-5 flex items-baseline justify-between gap-2">
        <h2 className="font-display text-lg font-bold text-fg">Peak ordering hours (WAT)</h2>
        {hasOrders && peak && (
          <span className="text-xs font-semibold text-accent">
            Peak: {String(peak.hour).padStart(2, "0")}:00 ({peak.orders})
          </span>
        )}
      </div>

      {!hasOrders ? (
        <p className="py-10 text-center text-sm text-fg-subtle">No paid orders in this period yet</p>
      ) : (
        <div>
          <div className="flex h-36 items-end gap-1" role="img" aria-label="Paid orders by hour of day">
            {hourly.map((h) => {
              const isPeak = peak && h.hour === peak.hour && h.orders > 0;
              return (
                <div key={h.hour} className="group relative flex h-full flex-1 items-end">
                  <div
                    className={clsx(
                      "w-full rounded-t-md transition",
                      isPeak ? "bg-brand-500" : h.orders > 0 ? "bg-plum-300 group-hover:bg-plum-500" : "bg-fill",
                    )}
                    style={{ height: `${Math.max(h.orders > 0 ? 8 : 3, (h.orders / maxOrders) * 100)}%` }}
                  />
                  <div className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-2 hidden -translate-x-1/2 rounded-lg bg-ink-900 px-2.5 py-1.5 text-[11px] whitespace-nowrap text-white shadow-lg group-hover:block">
                    {String(h.hour).padStart(2, "0")}:00 · {h.orders} orders · {formatMoney(h.revenueKobo, currency)}
                  </div>
                </div>
              );
            })}
          </div>
          <div className="mt-2 flex justify-between text-xs text-fg-subtle">
            <span>00:00</span>
            <span>06:00</span>
            <span>12:00</span>
            <span>18:00</span>
            <span>23:00</span>
          </div>
        </div>
      )}
    </section>
  );
}

