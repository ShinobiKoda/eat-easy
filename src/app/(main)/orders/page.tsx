import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { StatusBadge } from "@/features/orders/components/status-badge";
import { getMyOrders } from "@/features/orders/data";
import { requireUser } from "@/lib/auth";
import { formatMoney } from "@/lib/money";

export const metadata: Metadata = { title: "Your orders" };

export default function OrdersPage() {
  return (
    <main className="mx-auto w-full max-w-3xl px-5 py-10">
      <h1 className="mb-8 font-display text-3xl font-bold tracking-tight text-ink-900 dark:text-white">Your orders</h1>
      <Suspense fallback={<ListSkeleton />}>
        <OrderList />
      </Suspense>
    </main>
  );
}

const dateFmt = new Intl.DateTimeFormat("en-NG", { dateStyle: "medium", timeStyle: "short" });

async function OrderList() {
  await requireUser();
  const orders = await getMyOrders();

  if (orders.length === 0) {
    return (
      <div className="rounded-3xl bg-white p-12 text-center shadow-sm ring-1 ring-ink-100 dark:bg-ink-800 dark:ring-ink-700">
        <p className="text-lg font-semibold">No orders yet</p>
        <Link href="/restaurants" className="mt-2 inline-block font-semibold text-plum-500 hover:underline">Find something to eat</Link>
      </div>
    );
  }

  return (
    <ul className="flex flex-col gap-3">
      {orders.map((o) => {
        const count = o.order_items.reduce((s, i) => s + i.quantity, 0);
        return (
          <li key={o.id}>
            <Link href={`/orders/${o.id}`} className="flex items-center gap-4 rounded-3xl bg-white p-5 shadow-sm ring-1 ring-ink-100 transition hover:ring-plum-300 dark:bg-ink-800 dark:ring-ink-700">
              <div className="min-w-0 flex-1">
                <p className="font-semibold">{o.restaurants?.name}</p>
                <p className="text-sm text-ink-500">
                  {dateFmt.format(new Date(o.created_at))} · {count} item{count === 1 ? "" : "s"}
                </p>
              </div>
              <StatusBadge status={o.status} />
              <p className="w-28 text-right font-bold tabular-nums">{formatMoney(o.total_kobo, o.currency)}</p>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

function ListSkeleton() {
  return (
    <div className="flex flex-col gap-3">
      {[0, 1, 2].map((i) => <div key={i} className="h-20 animate-pulse rounded-3xl bg-ink-100 dark:bg-ink-800" />)}
    </div>
  );
}
