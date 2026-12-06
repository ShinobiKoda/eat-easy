import { clsx } from "clsx";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { card, Skeleton } from "@/features/admin/components/ui";
import { getAdminOrders, ORDER_STATUSES, ORDERS_PAGE_SIZE } from "@/features/admin/data";
import { StatusBadge } from "@/features/orders/components/status-badge";
import { STATUS_LABEL, type OrderStatus } from "@/features/orders/data";
import { formatMoney } from "@/lib/money";

export const metadata: Metadata = { title: "Orders · Admin" };

export default function AdminOrdersPage({ searchParams }: PageProps<"/admin/orders">) {
  return (
    <Suspense fallback={<Skeleton className="h-[600px]" />}>
      <Orders searchParams={searchParams} />
    </Suspense>
  );
}

const dateFmt = new Intl.DateTimeFormat("en-NG", { dateStyle: "medium", timeStyle: "short" });

async function Orders({ searchParams }: { searchParams: PageProps<"/admin/orders">["searchParams"] }) {
  const sp = await searchParams;
  const status = ORDER_STATUSES.includes(sp.status as OrderStatus) ? (sp.status as OrderStatus) : undefined;
  const q = typeof sp.q === "string" ? sp.q.trim().slice(0, 40) : "";
  const page = Math.max(1, Number(sp.page) || 1);
  const { orders, total } = await getAdminOrders({ status, q, page });
  const pages = Math.max(1, Math.ceil(total / ORDERS_PAGE_SIZE));

  const href = (patch: Record<string, string | number | undefined>) => {
    const p = new URLSearchParams();
    const next = { status, q: q || undefined, page, ...patch };
    for (const [k, v] of Object.entries(next)) if (v !== undefined && v !== "" && !(k === "page" && v === 1)) p.set(k, String(v));
    const s = p.toString();
    return `/admin/orders${s ? `?${s}` : ""}`;
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <Link href={href({ status: undefined, page: 1 })} className={chip(!status)}>All</Link>
        {ORDER_STATUSES.map((s) => (
          <Link key={s} href={href({ status: s, page: 1 })} className={chip(status === s)}>{STATUS_LABEL[s]}</Link>
        ))}
        <form action="/admin/orders" className="ml-auto">
          {status && <input type="hidden" name="status" value={status} />}
          <label>
            <span className="sr-only">Search by reference</span>
            <input name="q" defaultValue={q} placeholder="Search reference…"
              className="h-10 w-56 rounded-full bg-white px-4 text-sm ring-1 ring-ink-100 outline-none focus:ring-2 focus:ring-plum-300 dark:bg-ink-800 dark:ring-ink-700" />
          </label>
        </form>
      </div>

      <div className={clsx(card, "overflow-x-auto p-0")}>
        <table className="w-full text-left text-sm">
          <thead className="border-b border-ink-100 text-ink-500 dark:border-ink-700">
            <tr>
              <th className="px-6 py-3 font-semibold">Order</th>
              <th className="px-6 py-3 font-semibold">Customer</th>
              <th className="px-6 py-3 font-semibold">Restaurant</th>
              <th className="px-6 py-3 font-semibold">Placed</th>
              <th className="px-6 py-3 font-semibold">Status</th>
              <th className="px-6 py-3 text-right font-semibold">Total</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ink-100 dark:divide-ink-700">
            {orders.length === 0 && (
              <tr><td colSpan={6} className="px-6 py-12 text-center text-ink-400">No orders found</td></tr>
            )}
            {orders.map((o) => (
              <tr key={o.id} className="hover:bg-ink-50 dark:hover:bg-ink-700/40">
                <td className="px-6 py-3 font-mono text-xs"><Link href={`/orders/${o.id}`} className="font-semibold text-plum-500 hover:underline">{o.reference}</Link></td>
                <td className="px-6 py-3"><span className="block font-semibold">{o.profiles?.full_name ?? "—"}</span><span className="text-ink-500">{o.profiles?.email}</span></td>
                <td className="px-6 py-3">{o.restaurants?.name}</td>
                <td className="px-6 py-3 whitespace-nowrap text-ink-500">{dateFmt.format(new Date(o.created_at))}</td>
                <td className="px-6 py-3"><StatusBadge status={o.status} /></td>
                <td className="px-6 py-3 text-right font-semibold tabular-nums">{formatMoney(o.total_kobo, o.currency)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-between text-sm text-ink-500">
        <span>{total.toLocaleString()} order{total === 1 ? "" : "s"}</span>
        <div className="flex items-center gap-2">
          {page > 1 && <Link href={href({ page: page - 1 })} className="rounded-full px-4 py-2 font-semibold ring-1 ring-ink-200 hover:bg-white dark:ring-ink-700 dark:hover:bg-ink-800">← Prev</Link>}
          <span>Page {page} of {pages}</span>
          {page < pages && <Link href={href({ page: page + 1 })} className="rounded-full px-4 py-2 font-semibold ring-1 ring-ink-200 hover:bg-white dark:ring-ink-700 dark:hover:bg-ink-800">Next →</Link>}
        </div>
      </div>
    </div>
  );
}

function chip(active: boolean) {
  return clsx("rounded-full px-3 py-1.5 text-sm font-semibold transition",
    active ? "bg-plum-500 text-white" : "bg-white text-ink-600 ring-1 ring-ink-100 hover:ring-plum-300 dark:bg-ink-800 dark:text-ink-200 dark:ring-ink-700");
}
