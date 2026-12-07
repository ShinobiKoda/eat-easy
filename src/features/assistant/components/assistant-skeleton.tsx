import { CardGridSkeleton, DishCardSkeleton, Skeleton } from "@/components/ui/skeletons";

export function AssistantSkeleton() {
  return (
    <div className="flex flex-col gap-6" role="status" aria-label="Loading assistant">
      <div className="flex gap-2">
        <Skeleton className="h-10 w-32 rounded-full" />
        <Skeleton className="h-10 w-36 rounded-full" />
      </div>
      <div className="rounded-3xl bg-surface p-6 ring-1 ring-line sm:p-8">
        <Skeleton className="h-4 w-24" />
        <Skeleton className="mt-3 h-7 w-72 max-w-full" />
        <div className="mt-6 flex flex-wrap gap-3">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <Skeleton key={i} className="h-11 w-28 rounded-2xl" />
          ))}
        </div>
      </div>
      <CardGridSkeleton count={3} card={DishCardSkeleton} />
    </div>
  );
}

