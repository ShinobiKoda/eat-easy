import { clsx } from "clsx";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { NotificationToggle } from "@/components/ui/notification-toggle";
import { Pagination } from "@/components/ui/pagination";
import { ReorderButton } from "@/features/orders/components/reorder-button";
import { StatusBadge } from "@/features/orders/components/status-badge";
import {
  getGuestOrdersFromGrants,
  getMyOrdersPage,
  ORDERS_PAGE_SIZE,
  type OrderListFilter,
} from "@/features/orders/data";
import { getCurrentUser } from "@/lib/auth";
import { getGuestOrderGrants } from "@/lib/guest";
import { formatMoney } from "@/lib/money";
import { buildPageHref, parsePage } from "@/lib/pagination";

export const metadata: Metadata = {
  title: "Your orders",
  robots: { index: false, follow: false },
};

export default function OrdersPage({ searchParams }: PageProps<"/orders">) {
  return (
    <main className="mx-auto w-full max-w-3xl px-5 py-10">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-3xl font-bold tracking-tight text-fg">Your orders</h1>
        <NotificationToggle variant="compact" />
      </div>
      <Suspense fallback={<ListSkeleton />}>
        <OrderList searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

const FILTERS: { id: OrderListFilter; label: string }[] = [
  { id: "all", label: "All orders" },
  { id: "active", label: "Active" },
  { id: "completed", label: "Completed" },
  { id: "cancelled", label: "Cancelled" },
];

const dateFmt = new Intl.DateTimeFormat("en-NG", { dateStyle: "medium", timeStyle: "short" });

async function OrderList({ searchParams }: { searchParams: PageProps<"/orders">["searchParams"] }) {
  const user = await getCurrentUser();

  if (!user) {
    const grants = await getGuestOrderGrants();
    const guestOrders = await getGuestOrdersFromGrants(grants);

    return (
      <div className="flex flex-col gap-6">
        <section className="flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-surface p-5 shadow-sm ring-1 ring-line">
          <div className="max-w-lg">
            <p className="text-xs font-bold tracking-[0.14em] text-accent uppercase">Guest orders</p>
            <p className="mt-1 text-sm text-fg-muted">
              Showing recent guest orders placed from this browser. Want permanent history across devices, loyalty points &amp; streak bonuses?
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href="/signup?next=/orders"
              className="inline-flex h-9 items-center rounded-xl bg-gradient-to-r from-brand-400 to-brand-500 px-3.5 text-xs font-semibold text-white shadow-xs transition hover:brightness-105"
            >
              Sign up free
            </Link>
            <Link
              href="/login?next=/orders"
              className="inline-flex h-9 items-center rounded-xl bg-fill px-3.5 text-xs font-semibold text-fg transition hover:bg-hover"
            >
              Log in
            </Link>
          </div>
        </section>

        {guestOrders.length === 0 ? (
          <div className="rounded-3xl bg-surface p-12 text-center shadow-sm ring-1 ring-line">
            <p className="text-lg font-semibold">No guest orders on this browser yet</p>
            <p className="mt-1 text-sm text-fg-subtle">
              Or open the tracking link sent to your email receipt.
            </p>
            <Link href="/restaurants" className="mt-3 inline-block font-semibold text-accent hover:underline">
              Find something to eat
            </Link>
          </div>
        ) : (
          <ul className="flex flex-col gap-3">
            {guestOrders.map((o) => {
              const count = o.order_items.reduce((s, i) => s + i.quantity, 0);
              const href = o.guest_token
                ? `/orders/${o.id}?t=${encodeURIComponent(o.guest_token)}`
                : `/orders/${o.id}`;
              return (
                <li
                  key={o.id}
                  className="flex flex-col gap-3 rounded-3xl bg-surface p-5 shadow-sm ring-1 ring-line transition hover:ring-plum-300"
                >
                  <div className="flex flex-wrap items-center gap-4">
                    <Link href={href} className="min-w-0 flex-1">
                      <p className="font-semibold text-fg hover:text-accent">{o.restaurants?.name}</p>
                      <p className="text-sm text-fg-subtle">
                        {dateFmt.format(new Date(o.created_at))} · {count} item{count === 1 ? "" : "s"}
                        {o.guest_email ? ` · ${o.guest_email}` : ""}
                      </p>
                      {o.scheduled_for && (
                        <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-accent-soft px-2.5 py-0.5 text-[11px] font-semibold text-accent">
                          📅 Scheduled · {dateFmt.format(new Date(o.scheduled_for))}
                        </span>
                      )}
                    </Link>
                    <StatusBadge status={o.status} />
                    <p className="w-24 text-right font-bold text-fg tabular-nums">
                      {formatMoney(o.total_kobo, o.currency)}
                    </p>
                    <ReorderButton orderId={o.id} guestToken={o.guest_token ?? undefined} />
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    );
  }

  const sp = await searchParams;
  const rawStatus = Array.isArray(sp.status) ? sp.status[0] : sp.status;
  const filter: OrderListFilter =
    rawStatus === "active" || rawStatus === "completed" || rawStatus === "cancelled" ? rawStatus : "all";
  const page = parsePage(sp.page);

  const data = await getMyOrdersPage({ filter, page, pageSize: ORDERS_PAGE_SIZE });

  const hrefFor = (next: { status?: OrderListFilter; page?: number }) =>
    buildPageHref("/orders", {
      status: (next.status ?? filter) === "all" ? undefined : (next.status ?? filter),
      page: next.page ?? data.page,
    });

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Filter orders">
        {FILTERS.map((f) => {
          const active = filter === f.id;
          return (
            <Link
              key={f.id}
              href={hrefFor({ status: f.id, page: 1 })}
              aria-current={active ? "page" : undefined}
              className={clsx(
                "rounded-full px-4 py-2 text-sm font-semibold transition",
                active
                  ? "bg-plum-500 text-white shadow-sm"
                  : "bg-surface text-fg-muted ring-1 ring-line hover:ring-plum-300",
              )}
            >
              {f.label}
            </Link>
          );
        })}
      </div>

      {data.orders.length === 0 ? (
        <div className="rounded-3xl bg-surface p-12 text-center shadow-sm ring-1 ring-line">
          <p className="text-lg font-semibold">
            {filter === "all" ? "No orders yet" : `No ${filter} orders`}
          </p>
          <Link href="/restaurants" className="mt-2 inline-block font-semibold text-accent hover:underline">
            Find something to eat
          </Link>
        </div>
      ) : (
        <>
          <ul className="flex flex-col gap-3">
            {data.orders.map((o) => {
              const count = o.order_items.reduce((s, i) => s + i.quantity, 0);
              return (
                <li
                  key={o.id}
                  className="flex flex-col gap-3 rounded-3xl bg-surface p-5 shadow-sm ring-1 ring-line transition hover:ring-plum-300"
                >
                  <div className="flex flex-wrap items-center gap-4">
                    <Link href={`/orders/${o.id}`} className="min-w-0 flex-1">
                      <p className="font-semibold text-fg hover:text-accent">{o.restaurants?.name}</p>
                      <p className="text-sm text-fg-subtle">
                        {dateFmt.format(new Date(o.created_at))} · {count} item{count === 1 ? "" : "s"}
                      </p>
                      {o.scheduled_for && (
                        <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-accent-soft px-2.5 py-0.5 text-[11px] font-semibold text-accent">
                          📅 Scheduled · {dateFmt.format(new Date(o.scheduled_for))}
                        </span>
                      )}
                    </Link>
                    <StatusBadge status={o.status} />
                    <p className="w-24 text-right font-bold text-fg tabular-nums">
                      {formatMoney(o.total_kobo, o.currency)}
                    </p>
                    <ReorderButton orderId={o.id} />
                  </div>
                </li>
              );
            })}
          </ul>

          <Pagination
            page={data.page}
            totalPages={data.totalPages}
            totalItems={data.total}
            pageSize={data.pageSize}
            itemLabel="order"
            hrefForPage={(nextPage) => hrefFor({ page: nextPage })}
          />
        </>
      )}
    </div>
  );
}

function ListSkeleton() {
  return (
    <div className="flex flex-col gap-3">
      {[0, 1, 2].map((i) => (
        <div key={i} className="h-20 animate-pulse rounded-3xl bg-fill" />
      ))}
    </div>
  );
}
