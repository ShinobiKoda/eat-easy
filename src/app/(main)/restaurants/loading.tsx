import { CardGridSkeleton, RestaurantCardSkeleton, Skeleton } from "@/components/ui/skeletons";

export default function Loading() {
  return (
    <main className="mx-auto w-full max-w-6xl px-5 py-10">
      <Skeleton className="h-9 w-56 rounded-xl" />
      <Skeleton className="mt-3 h-4 w-72" />
      <div className="mt-8">
        <CardGridSkeleton card={RestaurantCardSkeleton} />
      </div>
    </main>
  );
}
