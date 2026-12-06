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
  if (!current) return <p className="text-fg-subtle">No restaurants yet.</p>;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        {restaurants.map((r) => (
          <Link key={r.id} href={`/admin/menu?r=${r.slug}`} aria-current={r.id === current.id ? "page" : undefined}
            className={clsx("rounded-full px-4 py-2 text-sm font-semibold transition",
              r.id === current.id ? "bg-plum-500 text-white" : "bg-surface text-fg-muted ring-1 ring-line")}>
            {r.name}
          </Link>
        ))}
        <Link href={`/restaurants/${current.slug}`} className="ml-auto text-sm font-semibold text-accent hover:underline">View public menu ↗</Link>
      </div>
      <p className="text-sm text-fg-subtle">
        Price and availability changes go live on the public menu immediately. Orders already placed keep the price they were placed at.
      </p>
      <div className={clsx(card, "overflow-x-auto p-0")}>
        <table className="w-full text-left text-sm">
          <thead className="border-b border-line text-fg-subtle">
            <tr>
              <th className="px-6 py-3 font-semibold">Dish ({items.length})</th>
              <th className="px-6 py-3 font-semibold">Price</th>
              <th className="px-6 py-3 text-right font-semibold">Availability</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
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
