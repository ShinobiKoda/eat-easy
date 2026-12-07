import { Skeleton } from "@/components/ui/skeletons";

export function ProfileSkeleton() {
  return (
    <div className="flex flex-col gap-6" role="status" aria-label="Loading profile">
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="rounded-3xl bg-surface p-5 ring-1 ring-line">
            <Skeleton className="h-3 w-20" />
            <Skeleton className="mt-3 h-6 w-24" />
          </div>
        ))}
      </div>

      <div className="rounded-3xl bg-surface p-6 ring-1 ring-line">
        <Skeleton className="mb-5 h-6 w-40" />
        <div className="flex items-center gap-5">
          <Skeleton className="size-22 rounded-2xl" />
          <div className="flex flex-col gap-2">
            <Skeleton className="h-5 w-44" />
            <Skeleton className="h-4 w-56" />
            <Skeleton className="mt-1 h-9 w-32 rounded-xl" />
          </div>
        </div>
        <div className="my-6 h-px bg-line" />
        <div className="flex flex-col gap-4">
          <Skeleton className="h-12 w-full rounded-xl" />
          <Skeleton className="h-12 w-full rounded-xl" />
        </div>
      </div>

      <div className="rounded-3xl bg-surface p-6 ring-1 ring-line">
        <Skeleton className="mb-4 h-6 w-40" />
        <Skeleton className="h-24 w-full rounded-2xl" />
      </div>
    </div>
  );
}

