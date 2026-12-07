"use client";

import { clsx } from "clsx";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { createClient } from "@/lib/supabase/client";
import { advanceOrder } from "../actions";
import type { KitchenOrder } from "../data";

const COLUMNS = [
  { status: "paid", title: "New", next: "preparing", action: "Start preparing", tone: "border-t-plum-500" },
  { status: "preparing", title: "Preparing", next: "ready", action: "Mark ready", tone: "border-t-brand-500" },
  { status: "ready", title: "Ready", next: "completed", action: "Hand over", tone: "border-t-emerald-500" },
] as const;

export function KitchenBoard({ orders }: { orders: KitchenOrder[] }) {
  const router = useRouter();
  const [restaurantId, setRestaurantId] = useState<string>("all");
  const [soundOn, setSoundOn] = useState(false);
  const now = useNow(30_000);

  // Live: any order change (new payment, status move) refreshes the board.
  useEffect(() => {
    const supabase = createClient();
    const channel = supabase
      .channel("kitchen")
      .on("postgres_changes", { event: "*", schema: "public", table: "orders" }, () => router.refresh())
      .subscribe();
    // Fallback poll in case the realtime socket drops.
    const poll = setInterval(() => router.refresh(), 60_000);
    return () => {
      clearInterval(poll);
      supabase.removeChannel(channel);
    };
  }, [router]);

  // Ding when a new paid order appears (browsers only allow sound after a click, hence the toggle).
  const newIds = orders.filter((o) => o.status === "paid").map((o) => o.id).join(",");
  const seen = useRef<Set<string> | null>(null);
  useEffect(() => {
    const ids = new Set(newIds ? newIds.split(",") : []);
    if (seen.current && soundOn && [...ids].some((id) => !seen.current!.has(id))) {
      new Audio("/sounds/ding.mp3").play().catch(() => {});
    }
    seen.current = ids;
  }, [newIds, soundOn]);

  const restaurants = useMemo(() => {
    const m = new Map<string, string>();
    for (const o of orders) if (o.restaurant) m.set(o.restaurant.id, o.restaurant.name);
    return [...m.entries()];
  }, [orders]);

  const visible = orders.filter((o) => restaurantId === "all" || o.restaurant?.id === restaurantId);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center gap-2">
        {[["all", "All restaurants"] as const, ...restaurants].map(([id, name]) => (
          <button key={id} onClick={() => setRestaurantId(id)} aria-pressed={restaurantId === id}
            className={clsx("rounded-full px-4 py-2 text-sm font-semibold transition",
              restaurantId === id ? "bg-plum-500 text-white" : "bg-surface text-fg-muted ring-1 ring-line")}>
            {name}
          </button>
        ))}
        <button onClick={() => setSoundOn((s) => !s)} aria-pressed={soundOn}
          className="ml-auto rounded-full bg-surface px-4 py-2 text-sm font-semibold text-fg-muted ring-1 ring-line">
          {soundOn ? "🔔 Sound on" : "🔕 Sound off"}
        </button>
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        {COLUMNS.map((col) => {
          const list = visible.filter((o) => o.status === col.status);
          return (
            <section key={col.status} aria-label={col.title} className={clsx("flex flex-col gap-3 rounded-3xl border-t-4 bg-fill/60 p-4", col.tone)}>
              <h2 className="flex items-center justify-between px-1 font-display text-lg font-bold">
                {col.title}
                <span className="rounded-full bg-surface px-2.5 text-sm">{list.length}</span>
              </h2>
              {list.length === 0 && <p className="px-1 py-8 text-center text-sm text-fg-subtle">Nothing here</p>}
              {list.map((o) => (
                <OrderTicket key={o.id} order={o} now={now} next={col.next} action={col.action} />
              ))}
            </section>
          );
        })}
      </div>
    </div>
  );
}

function OrderTicket({ order, now, next, action }: { order: KitchenOrder; now: number; next: string; action: string }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string>();
  const minutes = Math.max(0, Math.floor((now - new Date(order.paidAt).getTime()) / 60_000));
  const late = order.status !== "ready" && minutes >= 20;

  return (
    <article className="flex flex-col gap-3 rounded-2xl bg-surface p-4 shadow-sm">
      <header className="flex items-start justify-between gap-2">
        <div>
          <p className="font-bold">#{order.reference.slice(-6)}</p>
          <p className="text-sm text-fg-subtle">{order.customer} · {order.restaurant?.name}</p>
        </div>
        <span className={clsx("rounded-full px-2.5 py-1 text-xs font-bold tabular-nums", late ? "bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-300" : "bg-fill text-fg-muted")}>
          {minutes}m
        </span>
      </header>
      <ul className="flex flex-col gap-1 text-sm">
        {order.items.map((i) => (
          <li key={i.id}>
            <span className="font-bold">{i.quantity}×</span> {i.name}
            {i.options.length > 0 && <span className="block pl-5 text-fg-subtle">+ {i.options.join(", ")}</span>}
          </li>
        ))}
      </ul>
      {order.deliveryAddress ? (
        <p className="rounded-xl bg-fill px-2.5 py-1.5 text-xs text-fg-muted">
          <span className="font-semibold text-fg">Deliver:</span> {order.deliveryAddress}
        </p>
      ) : (
        <span className="w-fit rounded-full bg-fill px-2.5 py-0.5 text-xs font-semibold text-fg-muted">Pickup</span>
      )}
      {order.notes && <p className="rounded-xl bg-amber-50 p-2 text-sm text-amber-900 dark:bg-amber-900/30 dark:text-amber-100">📝 {order.notes}</p>}
      {error && <p className="text-sm text-red-600" role="alert">{error}</p>}
      <div className="flex gap-2">
        <button
          disabled={pending}
          onClick={() => start(async () => setError((await advanceOrder(order.id, next)).error))}
          className="h-10 flex-1 rounded-xl bg-plum-500 text-sm font-semibold text-white transition hover:bg-plum-700 disabled:opacity-60"
        >
          {pending ? "Updating…" : action}
        </button>
        {order.status !== "ready" && (
          <button
            disabled={pending}
            onClick={() => {
              if (confirm(`Cancel order #${order.reference.slice(-6)}? The customer will need a refund from Paystack.`)) {
                start(async () => setError((await advanceOrder(order.id, "cancelled")).error));
              }
            }}
            className="h-10 rounded-xl px-3 text-sm font-semibold text-red-600 ring-1 ring-red-200 transition hover:bg-red-50 disabled:opacity-60 dark:ring-red-900"
          >
            Cancel
          </button>
        )}
      </div>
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
