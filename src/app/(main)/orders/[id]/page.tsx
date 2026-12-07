import { clsx } from "clsx";
import type { Metadata } from "next";
import { DishImage } from "@/components/ui/dish-image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { confirmPayment } from "@/features/orders/confirm-payment";
import { LiveOrderUpdates } from "@/features/orders/components/live-order-updates";
import { CookingLoader, CookingScreen } from "@/components/ui/cooking-loader";
import { AwaitingPayment, PendingPaymentActions } from "@/features/orders/components/order-actions";
import { ReorderButton } from "@/features/orders/components/reorder-button";
import { StatusBadge } from "@/features/orders/components/status-badge";
import {
  getGuestOrder,
  getMyOrder,
  STATUS_LABEL,
  type OrderDetail,
  type OrderStatus,
} from "@/features/orders/data";
import { OrderReviewCard } from "@/features/reviews/components/order-review-card";
import { getMyReviewsForItems } from "@/features/reviews/data";
import { getCurrentUser } from "@/lib/auth";
import { resolveGuestOrderToken } from "@/lib/guest";
import { formatMoney } from "@/lib/money";
import { isPaystackConfigured } from "@/lib/paystack";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Order",
  robots: { index: false, follow: false },
};

export default function OrderPage({ params, searchParams }: PageProps<"/orders/[id]">) {
  return (
    <main className="mx-auto w-full max-w-3xl px-5 py-10">
      <Link href="/orders" className="text-sm font-semibold text-accent hover:underline">← All orders</Link>
      <Suspense fallback={<CookingScreen label="Fetching your order…" />}>
        <Order params={params} searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function Order({ params, searchParams }: Pick<PageProps<"/orders/[id]">, "params" | "searchParams">) {
  const user = await getCurrentUser();
  const { id } = await params;
  // Paystack sends people back with ?reference= (and ?trxref=) after checkout.
  const sp = await searchParams;
  const returning = Boolean(sp.reference || sp.trxref);
  const queryToken = typeof sp.t === "string" ? sp.t : undefined;

  let guestToken: string | undefined;
  let order: OrderDetail | null = null;

  if (user) {
    order = await getMyOrder(id);
  }
  if (!order) {
    const resolved = await resolveGuestOrderToken(id, queryToken);
    if (resolved) {
      guestToken = resolved;
      order = await getGuestOrder(id, resolved);
    }
  }

  if (!order) notFound();

  const isGuestOrder = Boolean(guestToken);

  // Returning from Paystack (or a missed webhook): ask Paystack for the truth, then reload.
  if (order.status === "pending_payment" && order.payment_url && isPaystackConfigured()) {
    try {
      const result = await confirmPayment(order.reference);
      if (result !== "pending") {
        order = (guestToken ? await getGuestOrder(id, guestToken) : await getMyOrder(id)) ?? order;
      }
    } catch (err) {
      console.error("[order page] payment check failed", err);
    }
  }

  let pointsEarned = 0;
  if (user && ["paid", "preparing", "ready", "completed"].includes(order.status)) {
    const supabase = await createClient();
    const { data: tx } = await supabase
      .from("reward_transactions")
      .select("points")
      .eq("order_id", order.id)
      .eq("kind", "order_earned")
      .maybeSingle();
    pointsEarned = tx?.points ?? 0;
  }

  let myReviews: Record<string, { id: string; rating: number; comment: string | null }> = {};
  if (user && order.status === "completed") {
    const itemIds = order.order_items.map((i) => i.menu_item_id).filter((itemId): itemId is string => Boolean(itemId));
    myReviews = await getMyReviewsForItems(itemIds);
  }

  return (
    <OrderView
      order={order}
      returning={returning}
      pointsEarned={pointsEarned}
      myReviews={myReviews}
      isGuestOrder={isGuestOrder}
      guestToken={guestToken}
    />
  );
}

const STEPS: OrderStatus[] = ["paid", "preparing", "ready", "completed"];
const timeFmt = new Intl.DateTimeFormat("en-NG", { timeStyle: "short" });
const dateFmt = new Intl.DateTimeFormat("en-NG", { dateStyle: "medium", timeStyle: "short" });

function OrderView({
  order,
  returning,
  pointsEarned,
  myReviews,
  isGuestOrder,
  guestToken,
}: {
  order: OrderDetail;
  returning: boolean;
  pointsEarned: number;
  myReviews: Record<string, { id: string; rating: number; comment: string | null }>;
  isGuestOrder: boolean;
  guestToken?: string;
}) {
  const currency = order.currency;
  const reached = new Map(order.order_events.map((e) => [e.status, e.created_at]));
  const current = STEPS.indexOf(order.status);
  const live = !["completed", "cancelled", "payment_failed"].includes(order.status);

  return (
    <div className="mt-6 flex flex-col gap-6">
      {live && <LiveOrderUpdates orderId={order.id} isGuest={isGuestOrder} />}

      {isGuestOrder && (
        <section className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-dashed border-plum-300 bg-accent-soft/50 p-4 text-sm">
          <div>
            <p className="font-semibold text-fg">
              Tracking as a guest{order.guest_email ? ` · Updates sent to ${order.guest_email}` : ""}
            </p>
            <p className="text-xs text-fg-muted">
              Sign up free to earn loyalty points, unlock streaks, and save your order history across devices.
            </p>
          </div>
          <Link
            href="/signup"
            className="inline-flex h-9 items-center rounded-xl bg-plum-500 px-3.5 text-xs font-semibold text-white transition hover:bg-plum-700"
          >
            Create free account
          </Link>
        </section>
      )}

      <section className="rounded-3xl bg-surface p-6 shadow-sm ring-1 ring-line">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-sm text-fg-subtle">{order.restaurants?.name} · {dateFmt.format(new Date(order.created_at))}</p>
            <h1 className="font-display text-2xl font-bold">{STATUS_LABEL[order.status]}</h1>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={order.status} />
            <ReorderButton orderId={order.id} guestToken={guestToken} label="Order again" />
          </div>
        </div>

        {order.scheduled_for && (
          <p className="mt-4 rounded-2xl bg-accent-soft px-4 py-3 text-sm font-semibold text-fg">
            📅 Scheduled for{" "}
            <span className="text-accent">{dateFmt.format(new Date(order.scheduled_for))}</span>
          </p>
        )}

        {order.status === "pending_payment" &&
          (returning ? (
            <AwaitingPayment orderId={order.id} hasPaymentLink={Boolean(order.payment_url)} guestToken={guestToken} />
          ) : (
            <div className="mt-6 flex flex-col gap-3">
              <p className="text-fg-muted">We haven&apos;t received payment for this order yet.</p>
              <PendingPaymentActions orderId={order.id} hasPaymentLink={Boolean(order.payment_url)} guestToken={guestToken} />
            </div>
          ))}

        {(order.status === "paid" || order.status === "preparing") && (
          <CookingLoader
            size={170}
            className="mt-4"
            label={order.status === "paid" ? "Sent to the kitchen. They'll start any moment…" : "The kitchen is cooking your order…"}
          />
        )}

        {order.status === "payment_failed" && (
          <p className="mt-6 text-fg-muted">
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
                  <span className={clsx("h-2 rounded-full transition-colors", done ? "bg-linear-to-r from-brand-400 to-brand-500" : "bg-fill")} />
                  <span className={clsx("text-sm font-semibold", done ? "text-fg" : "text-fg-subtle")}>{STATUS_LABEL[s]}</span>
                  {at && <span className="text-xs text-fg-subtle">{timeFmt.format(new Date(at))}</span>}
                </li>
              );
            })}
          </ol>
        )}
      </section>

      <section className="rounded-3xl bg-surface p-6 shadow-sm ring-1 ring-line">
        <h2 className="mb-2 font-display text-xl font-bold">Items</h2>
        <ul className="divide-y divide-line">
          {order.order_items.map((i) => {
            const options = (i.options as { name: string }[] | null) ?? [];
            return (
              <li key={i.id} className="flex items-center gap-4 py-4">
                <div className="relative size-14 shrink-0 overflow-hidden rounded-2xl bg-fill">
                  {i.image_url && <DishImage src={i.image_url} alt="" fill sizes="56px" className="object-cover" />}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{i.quantity} × {i.name}</p>
                  {options.length > 0 && <p className="text-sm text-fg-subtle">{options.map((o) => o.name).join(", ")}</p>}
                </div>
                <p className="font-semibold tabular-nums">{formatMoney(i.line_total_kobo, currency)}</p>
              </li>
            );
          })}
        </ul>
        <dl className="mt-4 flex flex-col gap-2 border-t border-line pt-4">
          <Line label="Subtotal" value={order.subtotal_kobo} currency={currency} />
          {order.discount_kobo > 0 && <Line label="Discount" value={-order.discount_kobo} currency={currency} />}
          <Line label="VAT" value={order.tax_kobo} currency={currency} />
          {order.tip_kobo > 0 && <Line label="Tip" value={order.tip_kobo} currency={currency} />}
          <Line label="Total" value={order.total_kobo} currency={currency} bold />
        </dl>
        {order.delivery_address ? (
          <p className="mt-4 rounded-2xl bg-fill p-4 text-sm">
            <span className="font-semibold text-fg">Deliver to:</span> {order.delivery_address}
          </p>
        ) : (
          <p className="mt-4 rounded-2xl bg-fill p-4 text-sm">
            <span className="font-semibold text-fg">Pickup</span> at {order.restaurants?.name ?? "restaurant"}
          </p>
        )}
        {order.notes && <p className="mt-3 rounded-2xl bg-fill p-4 text-sm">Note: {order.notes}</p>}
        {pointsEarned > 0 && (
          <p className="mt-3 flex items-center justify-between gap-3 rounded-2xl bg-accent-soft p-4 text-sm text-fg ring-1 ring-plum-300/30">
            <span>
              You earned <span className="font-bold">+{pointsEarned} reward {pointsEarned === 1 ? "point" : "points"}</span> on this order.
            </span>
            <Link href="/rewards" className="shrink-0 font-semibold text-accent hover:underline">
              View rewards →
            </Link>
          </p>
        )}
        <p className="mt-4 text-xs text-fg-subtle">Reference {order.reference}</p>
      </section>

      {!isGuestOrder && order.status === "completed" && (
        <OrderReviewCard
          items={order.order_items
            .filter((i): i is typeof i & { menu_item_id: string } => Boolean(i.menu_item_id))
            .map((i) => ({
              menuItemId: i.menu_item_id,
              name: i.name,
              existing: myReviews[i.menu_item_id],
            }))}
        />
      )}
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
