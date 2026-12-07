import { Skeleton } from "@/components/ui/skeletons";

export default function DishDetailLoading() {
  return (
    <main className="mx-auto w-full max-w-6xl px-5 py-8 pb-24">
      <div className="flex flex-col gap-8" role="status" aria-label="Loading dish">
        <Skeleton className="h-4 w-56" />
        <div className="grid gap-8 lg:grid-cols-[1.15fr_0.85fr]">
          <Skeleton className="aspect-[4/3] rounded-[32px]" />
          <div className="rounded-[32px] bg-surface p-7 ring-1 ring-line">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="mt-3 h-8 w-56" />
            <Skeleton className="mt-3 h-7 w-28" />
            <Skeleton className="mt-4 h-16 w-full" />
            <Skeleton className="mt-6 h-12 w-full rounded-xl" />
          </div>
        </div>
      </div>
    </main>
  );
}

