import { clsx } from "clsx";
import type { Metadata } from "next";
import { DishImage } from "@/components/ui/dish-image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { confirmPayment } from "@/features/orders/confirm-payment";
import { LiveOrderUpdates } from "@/features/orders/components/live-order-updates";
import { PendingPaymentActions } from "@/features/orders/components/order-actions";
import { StatusBadge } from "@/features/orders/components/status-badge";
import { getMyOrder, STATUS_LABEL, type OrderDetail, type OrderStatus } from "@/features/orders/data";
import { requireUser } from "@/lib/auth";
import { formatMoney } from "@/lib/money";
import { isPaystackConfigured } from "@/lib/paystack";

export const metadata: Metadata = { title: "Order" };

export default function OrderPage({ params }: PageProps<"/orders/[id]">) {
  return (
    <main className="mx-auto w-full max-w-3xl px-5 py-10">
      <Link href="/orders" className="text-sm font-semibold text-plum-500 hover:underline">← All orders</Link>
      <Suspense fallback={<div className="mt-6 h-[480px] animate-pulse rounded-3xl bg-ink-100 dark:bg-ink-800" />}>
        <Order params={params} />
      </Suspense>
    </main>
  );
}

async function Order({ params }: { params: PageProps<"/orders/[id]">["params"] }) {
  await requireUser();
  const { id } = await params;
  let order = await getMyOrder(id);
  if (!order) notFound();

  // Returning from Paystack (or a missed webhook): ask Paystack for the truth, then reload.
  if (order.status === "pending_payment" && order.payment_url && isPaystackConfigured()) {
    try {
      const result = await confirmPayment(order.reference);
      if (result !== "pending") order = (await getMyOrder(id)) ?? order;
    } catch (err) {
      console.error("[order page] payment check failed", err);
    }
  }

  return <OrderView order={order} />;
}

const STEPS: OrderStatus[] = ["paid", "preparing", "ready", "completed"];
const timeFmt = new Intl.DateTimeFormat("en-NG", { timeStyle: "short" });
const dateFmt = new Intl.DateTimeFormat("en-NG", { dateStyle: "medium", timeStyle: "short" });

function OrderView({ order }: { order: OrderDetail }) {
  const currency = order.currency;
  const reached = new Map(order.order_events.map((e) => [e.status, e.created_at]));
  const current = STEPS.indexOf(order.status);
  const live = !["completed", "cancelled", "payment_failed"].includes(order.status);

  return (
    <div className="mt-6 flex flex-col gap-6">
      {live && <LiveOrderUpdates orderId={order.id} />}

      <section className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-ink-100 dark:bg-ink-800 dark:ring-ink-700">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-sm text-ink-500">{order.restaurants?.name} · {dateFmt.format(new Date(order.created_at))}</p>
            <h1 className="font-display text-2xl font-bold">{STATUS_LABEL[order.status]}</h1>
          </div>
          <StatusBadge status={order.status} />
        </div>

        {order.status === "pending_payment" && (
          <div className="mt-6 flex flex-col gap-3">
            <p className="text-ink-600 dark:text-ink-300">We haven&apos;t received payment for this order yet.</p>
            <PendingPaymentActions orderId={order.id} paymentUrl={order.payment_url} />
          </div>
        )}

        {order.status === "payment_failed" && (
          <p className="mt-6 text-ink-600 dark:text-ink-300">
            The payment didn&apos;t go through and you weren&apos;t charged. Add the items to your cart again to retry.
          </p>
        )}

        {current >= 0 && (
          <ol className="mt-8 grid grid-cols-4 gap-2">
            {STEPS.map((s, i) => {
              const done = i <= current;
              const at = reached.get(s);
              return (
                <li key={s} className="flex flex-col gap-2">
                  <span className={clsx("h-2 rounded-full transition-colors", done ? "bg-gradient-to-r from-brand-400 to-brand-500" : "bg-ink-100 dark:bg-ink-700")} />
                  <span className={clsx("text-sm font-semibold", done ? "text-ink-900 dark:text-white" : "text-ink-400")}>{STATUS_LABEL[s]}</span>
                  {at && <span className="text-xs text-ink-500">{timeFmt.format(new Date(at))}</span>}
                </li>
              );
            })}
          </ol>
        )}
      </section>

      <section className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-ink-100 dark:bg-ink-800 dark:ring-ink-700">
        <h2 className="mb-2 font-display text-xl font-bold">Items</h2>
        <ul className="divide-y divide-ink-100 dark:divide-ink-700">
          {order.order_items.map((i) => {
            const options = (i.options as { name: string }[] | null) ?? [];
            return (
              <li key={i.id} className="flex items-center gap-4 py-4">
                <div className="relative size-14 shrink-0 overflow-hidden rounded-2xl bg-ink-100">
                  {i.image_url && <DishImage src={i.image_url} alt="" fill sizes="56px" className="object-cover" />}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{i.quantity} × {i.name}</p>
                  {options.length > 0 && <p className="text-sm text-ink-500">{options.map((o) => o.name).join(", ")}</p>}
                </div>
                <p className="font-semibold tabular-nums">{formatMoney(i.line_total_kobo, currency)}</p>
              </li>
            );
          })}
        </ul>
        <dl className="mt-4 flex flex-col gap-2 border-t border-ink-100 pt-4 dark:border-ink-700">
          <Line label="Subtotal" value={order.subtotal_kobo} currency={currency} />
          {order.discount_kobo > 0 && <Line label="Discount" value={-order.discount_kobo} currency={currency} />}
          <Line label="VAT" value={order.tax_kobo} currency={currency} />
          {order.tip_kobo > 0 && <Line label="Tip" value={order.tip_kobo} currency={currency} />}
          <Line label="Total" value={order.total_kobo} currency={currency} bold />
        </dl>
        {order.notes && <p className="mt-4 rounded-2xl bg-ink-50 p-4 text-sm dark:bg-ink-900">Note: {order.notes}</p>}
        <p className="mt-4 text-xs text-ink-400">Reference {order.reference}</p>
      </section>
    </div>
  );
}

function Line({ label, value, currency, bold }: { label: string; value: number; currency: string; bold?: boolean }) {
  return (
    <div className={clsx("flex justify-between", bold && "text-lg font-bold")}>
      <dt>{label}</dt>
      <dd className="tabular-nums">{formatMoney(value, currency)}</dd>
    </div>
  );
}
