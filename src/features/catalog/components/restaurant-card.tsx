import Image from "next/image";
import Link from "next/link";
import type { Restaurant } from "../data";

export function RestaurantCard({ restaurant }: { restaurant: Restaurant }) {
  return (
    <Link
      href={`/restaurants/${restaurant.slug}`}
      className="group flex flex-col overflow-hidden rounded-3xl bg-white shadow-sm ring-1 ring-ink-100 transition hover:-translate-y-0.5 hover:shadow-lg dark:bg-ink-800 dark:ring-ink-700"
    >
      <div className="relative aspect-[16/9] overflow-hidden bg-gradient-to-br from-brand-50 to-plum-50 dark:from-ink-700 dark:to-ink-800">
        {restaurant.imageUrl && (
          // Unsplash already serves the size we ask for, so skip the optimiser.
          <Image
            src={restaurant.imageUrl.replace(/w=\d+&h=\d+/, "w=800&h=450")}
            alt=""
            fill
            unoptimized
            sizes="(min-width:1024px) 33vw, (min-width:640px) 50vw, 100vw"
            className="object-cover transition duration-500 group-hover:scale-105"
          />
        )}
      </div>
      <div className="flex flex-col gap-1 p-5">
        <h3 className="font-display text-lg font-bold text-ink-900 dark:text-white">{restaurant.name}</h3>
        {restaurant.description && <p className="line-clamp-2 text-sm text-ink-600 dark:text-ink-300">{restaurant.description}</p>}
        <p className="mt-2 text-xs font-semibold tracking-wide text-ink-400 uppercase">{restaurant.address}</p>
      </div>
    </Link>
  );
}
