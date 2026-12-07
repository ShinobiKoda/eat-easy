import { Skeleton } from "@/components/ui/skeletons";

export function RewardsSkeleton() {
  return (
    <div className="flex flex-col gap-6" role="status" aria-label="Loading rewards">
      <div className="rounded-3xl bg-surface p-6 ring-1 ring-line sm:p-8">
        <Skeleton className="h-4 w-28" />
        <Skeleton className="mt-3 h-10 w-44" />
        <Skeleton className="mt-3 h-4 w-64" />
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="rounded-3xl bg-surface p-6 ring-1 ring-line">
            <Skeleton className="h-5 w-24" />
            <Skeleton className="mt-2 h-4 w-44" />
            <Skeleton className="mt-5 h-10 w-full rounded-xl" />
          </div>
        ))}
      </div>

      <div className="rounded-3xl bg-surface p-6 ring-1 ring-line">
        <Skeleton className="mb-4 h-6 w-48" />
        <Skeleton className="h-3 w-full rounded-full" />
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {[0, 1, 2].map((i) => <Skeleton key={i} className="h-16 rounded-2xl" />)}
        </div>
      </div>

      <div className="rounded-3xl bg-surface p-6 ring-1 ring-line">
        <Skeleton className="mb-4 h-6 w-36" />
        <div className="grid gap-3 sm:grid-cols-2">
          <Skeleton className="h-28 rounded-2xl" />
          <Skeleton className="h-28 rounded-2xl" />
        </div>
      </div>
    </div>
  );
}

