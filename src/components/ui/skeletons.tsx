import { clsx } from "clsx";

/** A shimmering placeholder block (see .skeleton in globals.css). */
export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={clsx("skeleton rounded-lg", className)} />;
}

/** Mirrors <RestaurantCard>: photo, name, two lines of blurb, address. */
export function RestaurantCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-3xl bg-surface ring-1 ring-line">
      <Skeleton className="aspect-[16/9] rounded-none" />
      <div className="flex flex-col gap-2.5 p-5">
        <Skeleton className="h-5 w-2/3" />
        <Skeleton className="h-3.5 w-full" />
        <Skeleton className="h-3.5 w-4/5" />
        <Skeleton className="mt-2 h-3 w-1/2" />
      </div>
    </div>
  );
}

/** Mirrors the menu's dish card: photo, name and price, blurb, rating. */
export function DishCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-3xl bg-surface ring-1 ring-line">
      <Skeleton className="aspect-[4/3] rounded-none" />
      <div className="flex flex-col gap-2.5 p-5">
        <div className="flex justify-between gap-6">
          <Skeleton className="h-4.5 w-1/2" />
          <Skeleton className="h-4.5 w-16" />
        </div>
        <Skeleton className="h-3.5 w-full" />
        <Skeleton className="h-3.5 w-3/4" />
        <Skeleton className="mt-3 h-3.5 w-20" />
      </div>
    </div>
  );
}

export function CardGridSkeleton({ count = 6, card: Card }: { count?: number; card: () => React.ReactNode }) {
  return (
    <div role="status" aria-label="Loading" className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: count }, (_, i) => <Card key={i} />)}
    </div>
  );
}

/** The restaurant page: address, name, blurb, filter chips, then dish cards. */
export function MenuSkeleton() {
  return (
    <div>
      <div className="flex flex-col gap-3 py-10">
        <Skeleton className="h-3.5 w-48" />
        <Skeleton className="h-10 w-80 max-w-full rounded-xl" />
        <Skeleton className="h-4 w-full max-w-xl" />
      </div>
      <div className="mb-6 flex gap-2">
        {["w-20", "w-24", "w-16", "w-28"].map((w) => <Skeleton key={w} className={`h-10 rounded-full ${w}`} />)}
      </div>
      <CardGridSkeleton card={DishCardSkeleton} />
    </div>
  );
}
