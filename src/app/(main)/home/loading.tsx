import { CardGridSkeleton, RestaurantCardSkeleton, Skeleton } from "@/components/ui/skeletons";

export default function Loading() {
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-10 px-5 py-10">
      <Skeleton className="h-10 w-56 rounded-xl" />
      <section>
        <Skeleton className="mb-5 h-7 w-64 rounded-xl" />
        <CardGridSkeleton card={RestaurantCardSkeleton} />
      </section>
    </main>
  );
}
