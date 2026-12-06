import type { Metadata } from "next";
import { Suspense } from "react";
import { KitchenBoard } from "@/features/staff/components/kitchen-board";
import { getKitchenOrders } from "@/features/staff/data";

export const metadata: Metadata = { title: "Kitchen" };

export default function StaffPage() {
  return (
    <main className="mx-auto w-full max-w-7xl px-5 py-8">
      <h1 className="mb-6 font-display text-3xl font-bold tracking-tight text-ink-900 dark:text-white">Kitchen</h1>
      <Suspense fallback={<div className="grid gap-5 lg:grid-cols-3">{[0, 1, 2].map((i) => <div key={i} className="h-96 animate-pulse rounded-3xl bg-ink-100 dark:bg-ink-800" />)}</div>}>
        <Board />
      </Suspense>
    </main>
  );
}

async function Board() {
  const orders = await getKitchenOrders();
  return <KitchenBoard orders={orders} />;
}
