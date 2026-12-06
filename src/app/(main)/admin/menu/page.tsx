import { clsx } from "clsx";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { MenuItemRow } from "@/features/admin/components/menu-item-row";
import { card, Skeleton } from "@/features/admin/components/ui";
import { getAdminMenu } from "@/features/admin/data";

export const metadata: Metadata = { title: "Menu · Admin" };

export default function AdminMenuPage({ searchParams }: PageProps<"/admin/menu">) {
  return (
    <Suspense fallback={<Skeleton className="h-[600px]" />}>
      <MenuAdmin searchParams={searchParams} />
    </Suspense>
  );
}

async function MenuAdmin({ searchParams }: { searchParams: PageProps<"/admin/menu">["searchParams"] }) {
  const sp = await searchParams;
  const { restaurants, current, items } = await getAdminMenu(typeof sp.r === "string" ? sp.r : undefined);
  if (!current) return <p className="text-ink-500">No restaurants yet.</p>;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        {restaurants.map((r) => (
          <Link key={r.id} href={`/admin/menu?r=${r.slug}`} aria-current={r.id === current.id ? "page" : undefined}
            className={clsx("rounded-full px-4 py-2 text-sm font-semibold transition",
              r.id === current.id ? "bg-plum-500 text-white" : "bg-white text-ink-600 ring-1 ring-ink-100 dark:bg-ink-800 dark:text-ink-200 dark:ring-ink-700")}>
            {r.name}
          </Link>
        ))}
        <Link href={`/restaurants/${current.slug}`} className="ml-auto text-sm font-semibold text-plum-500 hover:underline">View public menu ↗</Link>
      </div>
      <p className="text-sm text-ink-500">
        Price and availability changes go live on the public menu immediately. Orders already placed keep the price they were placed at.
      </p>
      <div className={clsx(card, "overflow-x-auto p-0")}>
        <table className="w-full text-left text-sm">
          <thead className="border-b border-ink-100 text-ink-500 dark:border-ink-700">
            <tr>
              <th className="px-6 py-3 font-semibold">Dish ({items.length})</th>
              <th className="px-6 py-3 font-semibold">Price</th>
              <th className="px-6 py-3 text-right font-semibold">Availability</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ink-100 dark:divide-ink-700">
            {items.map((i) => (
              <MenuItemRow key={i.id} currency={current.currency}
                item={{ id: i.id, name: i.name, price_kobo: i.price_kobo, is_available: i.is_available, image_url: i.image_url, category: i.menu_categories?.name ?? null }} />
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
