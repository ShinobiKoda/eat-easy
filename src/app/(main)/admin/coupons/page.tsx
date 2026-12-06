import { clsx } from "clsx";
import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { EndPromoButton } from "@/features/admin/components/end-promo-button";
import { PromoForm } from "@/features/admin/components/promo-form";
import { card, Skeleton } from "@/features/admin/components/ui";
import { getAdminCoupons } from "@/features/admin/data";
import { formatMoney } from "@/lib/money";

export const metadata: Metadata = { title: "Promo codes · Admin" };

export default function AdminCouponsPage() {
  return (
    <Suspense fallback={<Skeleton className="h-[600px]" />}>
      <Coupons />
    </Suspense>
  );
}

/** Request time; the page is dynamic (connection()) so this is read per request. */
function timeContext() {
  const now = Date.now();
  return { now, defaultExpiry: new Date(now + 30 * 86_400_000).toISOString().slice(0, 10) };
}

const dateFmt = new Intl.DateTimeFormat("en-NG", { dateStyle: "medium" });

async function Coupons() {
  await connection();
  const { promos, personalCount } = await getAdminCoupons();
  const { now, defaultExpiry } = timeContext();

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_420px]">
      <section className={clsx(card, "overflow-x-auto p-0")}>
        <table className="w-full text-left text-sm">
          <thead className="border-b border-ink-100 text-ink-500 dark:border-ink-700">
            <tr>
              <th className="px-6 py-3 font-semibold">Code</th>
              <th className="px-6 py-3 font-semibold">Offer</th>
              <th className="px-6 py-3 font-semibold">Used</th>
              <th className="px-6 py-3 font-semibold">Expires</th>
              <th className="px-6 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-ink-100 dark:divide-ink-700">
            {promos.length === 0 && <tr><td colSpan={5} className="px-6 py-12 text-center text-ink-400">No promo codes yet</td></tr>}
            {promos.map((p) => {
              const active = new Date(p.expires_at).getTime() > now && (p.usage_limit === null || p.used_count < p.usage_limit);
              return (
                <tr key={p.id} className={clsx(!active && "opacity-50")}>
                  <td className="px-6 py-3 font-mono font-bold">{p.code}</td>
                  <td className="px-6 py-3">
                    <span className="block font-semibold">{p.percent_off}% off{p.max_discount_kobo !== null && ` (max ${formatMoney(p.max_discount_kobo)})`}</span>
                    <span className="text-ink-500">{p.description}</span>
                    {p.min_subtotal_kobo > 0 && <span className="block text-xs text-ink-400">Min order {formatMoney(p.min_subtotal_kobo)}</span>}
                  </td>
                  <td className="px-6 py-3 tabular-nums">{p.used_count}{p.usage_limit !== null && ` / ${p.usage_limit}`}</td>
                  <td className="px-6 py-3 whitespace-nowrap text-ink-500">{dateFmt.format(new Date(p.expires_at))}</td>
                  <td className="px-6 py-3 text-right">{active && <EndPromoButton id={p.id} code={p.code} />}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <p className="border-t border-ink-100 px-6 py-3 text-xs text-ink-400 dark:border-ink-700">
          Plus {personalCount} personal coupons (welcome and milestone rewards) granted automatically.
        </p>
      </section>
      <section className={card}>
        <h2 className="mb-4 font-display text-lg font-bold">New promo code</h2>
        <PromoForm defaultExpiry={defaultExpiry} />
      </section>
    </div>
  );
}
