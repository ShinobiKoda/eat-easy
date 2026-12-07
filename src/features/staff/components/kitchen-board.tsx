"use client";

import { clsx } from "clsx";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import {
  getBrowserNotificationState,
  requestBrowserNotifications,
  setBrowserNotificationsEnabled,
  showBrowserNotification,
} from "@/lib/browser-notifications";
import { formatMoney } from "@/lib/money";
import { createClient } from "@/lib/supabase/client";
import { advanceOrder } from "../actions";
import type { KitchenOrder } from "../data";

const COLUMNS = [
  { status: "paid", title: "New", next: "preparing", action: "Start preparing", tone: "border-t-plum-500", dot: "bg-plum-500" },
  { status: "preparing", title: "Preparing", next: "ready", action: "Mark ready", tone: "border-t-brand-500", dot: "bg-brand-500" },
  { status: "ready", title: "Ready", next: "completed", action: "Hand over", tone: "border-t-emerald-500", dot: "bg-emerald-500" },
] as const;

type QuickFilter = "all" | "late" | "scheduled" | "delivery" | "pickup";

const schedFmt = new Intl.DateTimeFormat("en-NG", {
  timeZone: "Africa/Lagos",
  month: "short",
  day: "numeric",
  hour: "numeric",
  minute: "2-digit",
});

export function KitchenBoard({ orders, completedToday }: { orders: KitchenOrder[]; completedToday: number }) {
  const router = useRouter();
  const [restaurantId, setRestaurantId] = useState<string>("all");
  const [quickFilter, setQuickFilter] = useState<QuickFilter>("all");
  const [search, setSearch] = useState("");
  const [compact, setCompact] = useState(false);
  const [soundOn, setSoundOn] = useState(false);
  const [desktopAlertsOn, setDesktopAlertsOn] = useState(() => getBrowserNotificationState().enabled);
  const [liveState, setLiveState] = useState<"connecting" | "live" | "polling">("connecting");
  const [refreshing, startRefresh] = useTransition();
  const now = useNow(30_000);

  // Live: any order change (new payment, status move) refreshes the board.
  useEffect(() => {
    const supabase = createClient();
    const channel = supabase
      .channel("kitchen")
      .on("postgres_changes", { event: "*", schema: "public", table: "orders" }, () => router.refresh())
      .subscribe((status) => {
        if (status === "SUBSCRIBED") setLiveState("live");
        else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") setLiveState("polling");
      });
    const poll = setInterval(() => router.refresh(), 60_000);
    return () => {
      clearInterval(poll);
      supabase.removeChannel(channel);
    };
  }, [router]);

  // Ding + optional desktop notification when a new paid order appears.
  const newIds = orders.filter((o) => o.status === "paid").map((o) => o.id).join(",");
  const seen = useRef<Set<string> | null>(null);
  useEffect(() => {
    const ids = new Set(newIds ? newIds.split(",") : []);
    const incomingIds = seen.current ? [...ids].filter((id) => !seen.current!.has(id)) : [];
    if (incomingIds.length > 0) {
      if (soundOn) {
        new Audio("/sounds/ding.mp3").play().catch(() => {});
      }
      if (desktopAlertsOn) {
        showBrowserNotification({
          title: incomingIds.length === 1 ? "New kitchen ticket!" : `${incomingIds.length} new kitchen tickets!`,
          body: "Open the kitchen board to start preparing.",
          tag: "eat-easy:kitchen-new",
          url: "/staff",
        });
      }
    }
    seen.current = ids;
  }, [newIds, soundOn, desktopAlertsOn]);

  const restaurants = useMemo(() => {
    const m = new Map<string, string>();
    for (const o of orders) if (o.restaurant) m.set(o.restaurant.id, o.restaurant.name);
    return [...m.entries()];
  }, [orders]);

  const kpis = useMemo(() => {
    let newCount = 0;
    let prepCount = 0;
    let readyCount = 0;
    let lateCount = 0;
    let scheduledCount = 0;
    let waitSum = 0;

    for (const o of orders) {
      if (o.status === "paid") newCount++;
      else if (o.status === "preparing") prepCount++;
      else if (o.status === "ready") readyCount++;

      const futureScheduled = o.scheduledFor ? new Date(o.scheduledFor).getTime() > now : false;
      if (o.scheduledFor) scheduledCount++;

      const mins = Math.max(0, Math.floor((now - new Date(o.paidAt).getTime()) / 60_000));
      waitSum += mins;
      if (o.status !== "ready" && !futureScheduled && mins >= 15) lateCount++;
    }

    const avgWait = orders.length > 0 ? Math.round(waitSum / orders.length) : 0;
    return { newCount, prepCount, readyCount, lateCount, scheduledCount, avgWait };
  }, [orders, now]);

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((o) => {
      if (restaurantId !== "all" && o.restaurant?.id !== restaurantId) return false;
      const futureScheduled = o.scheduledFor ? new Date(o.scheduledFor).getTime() > now : false;
      const mins = Math.max(0, Math.floor((now - new Date(o.paidAt).getTime()) / 60_000));
      if (quickFilter === "late" && (o.status === "ready" || futureScheduled || mins < 15)) return false;
      if (quickFilter === "scheduled" && !o.scheduledFor) return false;
      if (quickFilter === "delivery" && !o.deliveryAddress) return false;
      if (quickFilter === "pickup" && Boolean(o.deliveryAddress)) return false;
      if (q) {
        const matchRef = o.reference.toLowerCase().includes(q);
        const matchCustomer = o.customer.toLowerCase().includes(q);
        const matchDish = o.items.some((i) => i.name.toLowerCase().includes(q));
        if (!matchRef && !matchCustomer && !matchDish) return false;
      }
      return true;
    });
  }, [orders, restaurantId, quickFilter, search, now]);

  return (
    <div className="flex flex-col gap-6">
      {/* KPI strip */}
      <section aria-label="Kitchen summary" className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <div className="rounded-2xl bg-surface p-4 shadow-sm ring-1 ring-line">
          <p className="text-xs font-semibold text-fg-subtle">New</p>
          <p className="mt-1 font-display text-2xl font-bold text-fg tabular-nums">{kpis.newCount}</p>
        </div>
        <div className="rounded-2xl bg-surface p-4 shadow-sm ring-1 ring-line">
          <p className="text-xs font-semibold text-fg-subtle">Preparing</p>
          <p className="mt-1 font-display text-2xl font-bold text-brand-500 tabular-nums">{kpis.prepCount}</p>
        </div>
        <div className="rounded-2xl bg-surface p-4 shadow-sm ring-1 ring-line">
          <p className="text-xs font-semibold text-fg-subtle">Ready</p>
          <p className="mt-1 font-display text-2xl font-bold text-emerald-600 tabular-nums dark:text-emerald-400">
            {kpis.readyCount}
          </p>
        </div>
        <div className="rounded-2xl bg-surface p-4 shadow-sm ring-1 ring-line">
          <p className="text-xs font-semibold text-fg-subtle">Completed today</p>
          <p className="mt-1 font-display text-2xl font-bold text-fg tabular-nums">{completedToday}</p>
        </div>
        <div className="rounded-2xl bg-surface p-4 shadow-sm ring-1 ring-line">
          <p className="text-xs font-semibold text-fg-subtle">Avg wait</p>
          <p className="mt-1 font-display text-2xl font-bold text-fg tabular-nums">{kpis.avgWait}m</p>
        </div>
        <div
          className={clsx(
            "rounded-2xl p-4 shadow-sm ring-1",
            kpis.lateCount > 0
              ? "bg-red-50 ring-red-200 dark:bg-red-950/30 dark:ring-red-900"
              : "bg-surface ring-line",
          )}
        >
          <p className={clsx("text-xs font-semibold", kpis.lateCount > 0 ? "text-red-700 dark:text-red-300" : "text-fg-subtle")}>
            Overdue (15m+)
          </p>
          <p className={clsx("mt-1 font-display text-2xl font-bold tabular-nums", kpis.lateCount > 0 ? "text-red-600 dark:text-red-400" : "text-fg")}>
            {kpis.lateCount}
          </p>
        </div>
      </section>

      {/* Controls & filters */}
      <div className="flex flex-col gap-3 rounded-3xl bg-surface p-4 shadow-sm ring-1 ring-line">
        <div className="flex flex-wrap items-center gap-2">
          {[["all", "All kitchens"] as const, ...restaurants].map(([id, name]) => (
            <button
              key={id}
              type="button"
              onClick={() => setRestaurantId(id)}
              aria-pressed={restaurantId === id}
              className={clsx(
                "rounded-full px-4 py-2 text-xs font-semibold transition",
                restaurantId === id ? "bg-plum-500 text-white" : "bg-fill/60 text-fg-muted hover:bg-hover hover:text-fg",
              )}
            >
              {name}
            </button>
          ))}

          <div className="ml-auto flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-fill/60 px-3 py-1.5 text-xs font-semibold text-fg-muted">
              <span
                className={clsx(
                  "size-2 rounded-full",
                  liveState === "live"
                    ? "bg-emerald-500"
                    : liveState === "connecting"
                      ? "bg-brand-400 animate-pulse"
                      : "bg-amber-500",
                )}
                aria-hidden
              />
              {liveState === "live" ? "Live" : liveState === "connecting" ? "Connecting…" : "Polling"}
            </span>

            <button
              type="button"
              onClick={() => startRefresh(() => router.refresh())}
              disabled={refreshing}
              className="rounded-full bg-fill/60 px-3.5 py-1.5 text-xs font-semibold text-fg transition hover:bg-hover disabled:opacity-60"
            >
              {refreshing ? "Refreshing…" : "Refresh"}
            </button>

            <button
              type="button"
              onClick={() => setCompact((v) => !v)}
              aria-pressed={compact}
              className="rounded-full bg-fill/60 px-3.5 py-1.5 text-xs font-semibold text-fg transition hover:bg-hover"
            >
              {compact ? "Detailed cards" : "Compact view"}
            </button>

            <button
              type="button"
              onClick={() => setSoundOn((s) => !s)}
              aria-pressed={soundOn}
              className={clsx(
                "rounded-full px-3.5 py-1.5 text-xs font-semibold transition",
                soundOn ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300" : "bg-fill/60 text-fg-muted",
              )}
            >
              {soundOn ? "🔔 Sound on" : "🔕 Sound off"}
            </button>

            <button
              type="button"
              onClick={() => new Audio("/sounds/ding.mp3").play().catch(() => {})}
              className="rounded-full bg-fill/60 px-3.5 py-1.5 text-xs font-semibold text-accent transition hover:bg-hover"
            >
              Test ding
            </button>

            <button
              type="button"
              onClick={async () => {
                if (desktopAlertsOn) {
                  setBrowserNotificationsEnabled(false);
                  setDesktopAlertsOn(false);
                } else {
                  const next = await requestBrowserNotifications();
                  setDesktopAlertsOn(next.enabled);
                }
              }}
              aria-pressed={desktopAlertsOn}
              className={clsx(
                "rounded-full px-3.5 py-1.5 text-xs font-semibold transition",
                desktopAlertsOn
                  ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                  : "bg-fill/60 text-fg-muted hover:bg-hover",
              )}
            >
              {desktopAlertsOn ? "Desktop alerts on" : "Desktop alerts"}
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 border-t border-line pt-3">
          <label className="relative flex-1 min-w-[200px]">
            <span className="sr-only">Search tickets</span>
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search order #, customer, or dish…"
              className="h-10 w-full rounded-xl border border-line-strong bg-canvas px-4 text-sm text-fg outline-none placeholder:text-fg-subtle focus:border-plum-500"
            />
          </label>

          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Ticket filters">
            {(
              [
                { id: "all", label: "All tickets" },
                { id: "late", label: `Late 15m+ (${kpis.lateCount})` },
                { id: "scheduled", label: `Scheduled (${kpis.scheduledCount})` },
                { id: "delivery", label: "Delivery" },
                { id: "pickup", label: "Pickup" },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                aria-pressed={quickFilter === f.id}
                onClick={() => setQuickFilter(f.id)}
                className={clsx(
                  "rounded-xl px-3.5 py-2 text-xs font-semibold transition",
                  quickFilter === f.id
                    ? "bg-brand-500 text-white"
                    : "bg-fill/60 text-fg-muted hover:bg-hover hover:text-fg",
                )}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Kanban columns */}
      <div className="grid gap-5 lg:grid-cols-3">
        {COLUMNS.map((col) => {
          const list = visible.filter((o) => o.status === col.status);
          return (
            <section
              key={col.status}
              aria-label={col.title}
              className={clsx("flex flex-col gap-3 rounded-3xl border-t-4 bg-fill/50 p-4 ring-1 ring-line", col.tone)}
            >
              <h2 className="flex items-center justify-between px-1 font-display text-lg font-bold text-fg">
                <span className="flex items-center gap-2">
                  <span className={clsx("size-2.5 rounded-full", col.dot)} aria-hidden />
                  {col.title}
                </span>
                <span className="rounded-full bg-surface px-3 py-0.5 text-sm tabular-nums ring-1 ring-line">
                  {list.length}
                </span>
              </h2>
              {list.length === 0 && (
                <p className="rounded-2xl border border-dashed border-line-strong px-3 py-10 text-center text-sm text-fg-subtle">
                  No tickets in {col.title.toLowerCase()}
                </p>
              )}
              {list.map((o) => (
                <OrderTicket
                  key={o.id}
                  order={o}
                  now={now}
                  next={col.next}
                  action={col.action}
                  compact={compact}
                />
              ))}
            </section>
          );
        })}
      </div>
    </div>
  );
}

function OrderTicket({
  order,
  now,
  next,
  action,
  compact,
}: {
  order: KitchenOrder;
  now: number;
  next: string;
  action: string;
  compact: boolean;
}) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string>();
  const [checkedIds, setCheckedIds] = useState<Set<string>>(() => new Set());
  const [confirmCancel, setConfirmCancel] = useState(false);

  const minutes = Math.max(0, Math.floor((now - new Date(order.paidAt).getTime()) / 60_000));
  const futureScheduled = order.scheduledFor ? new Date(order.scheduledFor).getTime() > now : false;
  const critical = order.status !== "ready" && !futureScheduled && minutes >= 20;
  const warn = order.status !== "ready" && !futureScheduled && minutes >= 10 && minutes < 20;

  function toggleItem(itemId: string) {
    setCheckedIds((prev) => {
      const nextSet = new Set(prev);
      if (nextSet.has(itemId)) nextSet.delete(itemId);
      else nextSet.add(itemId);
      return nextSet;
    });
  }

  const doneCount = order.items.filter((i) => checkedIds.has(i.id)).length;

  return (
    <article
      className={clsx(
        "flex flex-col gap-3 rounded-2xl bg-surface p-4 shadow-sm ring-1 transition",
        critical ? "ring-red-400 dark:ring-red-700" : warn ? "ring-amber-300 dark:ring-amber-700" : "ring-line",
      )}
    >
      <header className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-mono text-sm font-bold text-fg">#{order.reference.slice(-6)}</p>
            <span className="text-xs font-semibold text-fg-subtle tabular-nums">
              {formatMoney(order.totalKobo, order.currency)}
            </span>
          </div>
          <p className="mt-0.5 truncate text-sm text-fg-muted">
            <span className="font-semibold text-fg">{order.customer}</span>
            {order.restaurant?.name ? ` · ${order.restaurant.name}` : ""}
          </p>
          {!compact && order.customerPhone && (
            <a href={`tel:${order.customerPhone}`} className="text-xs font-semibold text-accent hover:underline">
              {order.customerPhone}
            </a>
          )}
        </div>

        <span
          className={clsx(
            "shrink-0 rounded-full px-2.5 py-1 text-xs font-bold tabular-nums",
            critical
              ? "animate-pulse bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-300"
              : warn
                ? "bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300"
                : "bg-fill text-fg-muted",
          )}
        >
          {minutes}m
        </span>
      </header>

      <div className="flex flex-col gap-1.5">
        {!compact && order.items.length > 1 && (
          <div className="flex items-center justify-between text-[11px] font-semibold text-fg-subtle">
            <span>Prep checklist</span>
            <span className="tabular-nums">
              {doneCount}/{order.items.length}
            </span>
          </div>
        )}
        <ul className="flex flex-col gap-1.5 text-sm">
          {order.items.map((i) => {
            const checked = checkedIds.has(i.id);
            return (
              <li key={i.id}>
                <button
                  type="button"
                  onClick={() => toggleItem(i.id)}
                  aria-pressed={checked}
                  className={clsx(
                    "flex w-full items-start gap-2 rounded-xl px-2 py-1 text-left transition hover:bg-hover",
                    checked && "opacity-55 line-through",
                  )}
                >
                  <span
                    aria-hidden
                    className={clsx(
                      "mt-0.5 grid size-4 shrink-0 place-items-center rounded border text-[10px]",
                      checked
                        ? "border-emerald-500 bg-emerald-500 text-white"
                        : "border-line-strong bg-surface",
                    )}
                  >
                    {checked ? "✓" : ""}
                  </span>
                  <span className="flex-1">
                    <span className="font-bold">{i.quantity}×</span> {i.name}
                    {i.options.length > 0 && (
                      <span className="block text-xs text-fg-subtle">+ {i.options.join(", ")}</span>
                    )}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      {!compact &&
        (order.deliveryAddress ? (
          <p className="rounded-xl bg-fill/60 px-3 py-2 text-xs text-fg-muted">
            <span className="font-semibold text-fg">Deliver:</span> {order.deliveryAddress}
          </p>
        ) : (
          <span className="w-fit rounded-full bg-fill px-2.5 py-0.5 text-xs font-semibold text-fg-muted">
            Pickup
          </span>
        ))}

      {order.scheduledFor && (
        <p className="rounded-xl bg-accent-soft px-3 py-2 text-xs font-semibold text-accent">
          📅 Pre-order for {schedFmt.format(new Date(order.scheduledFor))}
        </p>
      )}

      {order.notes && (
        <p className="rounded-xl bg-amber-50 px-3 py-2 text-xs font-medium text-amber-900 dark:bg-amber-900/30 dark:text-amber-100">
          📝 {order.notes}
        </p>
      )}

      {error && (
        <p className="text-xs font-medium text-red-600 dark:text-red-400" role="alert">
          {error}
        </p>
      )}

      {confirmCancel ? (
        <div className="flex flex-col gap-2 rounded-xl bg-red-50 p-2.5 text-xs text-red-900 dark:bg-red-950/40 dark:text-red-100">
          <p className="font-semibold">Cancel #{order.reference.slice(-6)}? Refund manually in Paystack.</p>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={pending}
              onClick={() => start(async () => setError((await advanceOrder(order.id, "cancelled")).error))}
              className="flex-1 rounded-lg bg-red-600 py-1.5 font-semibold text-white hover:bg-red-700 disabled:opacity-60"
            >
              {pending ? "Cancelling…" : "Confirm cancel"}
            </button>
            <button
              type="button"
              disabled={pending}
              onClick={() => setConfirmCancel(false)}
              className="rounded-lg bg-surface px-3 py-1.5 font-semibold text-fg-muted ring-1 ring-line"
            >
              Keep
            </button>
          </div>
        </div>
      ) : (
        <div className="flex gap-2">
          <button
            type="button"
            disabled={pending}
            onClick={() => start(async () => setError((await advanceOrder(order.id, next)).error))}
            className="h-10 flex-1 rounded-xl bg-plum-500 text-sm font-semibold text-white transition hover:bg-plum-700 disabled:opacity-60"
          >
            {pending ? "Updating…" : action}
          </button>
          {order.status !== "ready" && (
            <button
              type="button"
              disabled={pending}
              onClick={() => setConfirmCancel(true)}
              className="h-10 rounded-xl px-3 text-sm font-semibold text-red-600 ring-1 ring-red-200 transition hover:bg-red-50 disabled:opacity-60 dark:text-red-400 dark:ring-red-900 dark:hover:bg-red-950/30"
            >
              Cancel
            </button>
          )}
        </div>
      )}
    </article>
  );
}

function useNow(intervalMs: number) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);
  return now;
}
