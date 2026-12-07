import type { Metadata } from "next";
import { Suspense } from "react";
import { KitchenBoard } from "@/features/staff/components/kitchen-board";
import { getKitchenBoardData } from "@/features/staff/data";

export const metadata: Metadata = {
  title: "Kitchen",
  robots: { index: false, follow: false },
};

export default function StaffPage() {
  return (
    <main className="mx-auto w-full max-w-7xl px-5 py-8">
      <Suspense
        fallback={
          <div className="flex flex-col gap-6">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
              {[0, 1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="h-20 animate-pulse rounded-2xl bg-fill" />
              ))}
            </div>
            <div className="grid gap-5 lg:grid-cols-3">
              {[0, 1, 2].map((i) => (
                <div key={i} className="h-96 animate-pulse rounded-3xl bg-fill" />
              ))}
            </div>
          </div>
        }
      >
        <Board />
      </Suspense>
    </main>
  );
}

async function Board() {
  const { orders, completedToday } = await getKitchenBoardData();
  return <KitchenBoard orders={orders} completedToday={completedToday} />;
}
