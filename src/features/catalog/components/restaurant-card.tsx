import { DishImage } from "@/components/ui/dish-image";
import Link from "next/link";
import { FavoriteButton } from "@/features/favorites/components/favorite-button";
import { EtaBadge } from "@/features/location/components/eta-badge";
import type { Restaurant } from "../data";

export function RestaurantCard({ restaurant }: { restaurant: Restaurant }) {
  return (
    <div className="relative h-full">
      <Link
        href={`/restaurants/${restaurant.slug}`}
        className="group flex h-full flex-col overflow-hidden rounded-3xl bg-surface shadow-sm ring-1 ring-line transition hover:-translate-y-0.5 hover:shadow-lg"
      >
        <div className="skeleton relative aspect-[16/9] overflow-hidden">
          {restaurant.imageUrl && (
            // Unsplash already serves the size we ask for, so skip the optimiser.
            <DishImage
              src={restaurant.imageUrl.replace(/w=\d+&h=\d+/, "w=800&h=450")}
              alt=""
              fill
              unoptimized
              sizes="(min-width:1024px) 33vw, (min-width:640px) 50vw, 100vw"
              className="object-cover transition duration-500 group-hover:scale-105"
            />
          )}
          <div className="absolute bottom-3 left-3 z-10">
            <EtaBadge
              latitude={restaurant.latitude}
              longitude={restaurant.longitude}
              variant="overlay"
            />
          </div>
        </div>
        <div className="flex flex-col gap-1 p-5">
          <h3 className="font-display text-lg font-bold text-fg">{restaurant.name}</h3>
          {restaurant.description && <p className="line-clamp-2 text-sm text-fg-muted">{restaurant.description}</p>}
          <p className="mt-2 text-xs font-semibold tracking-wide text-fg-subtle uppercase">{restaurant.address}</p>
        </div>
      </Link>
      <div className="absolute top-3 right-3 z-10">
        <FavoriteButton kind="restaurant" targetId={restaurant.id} label={restaurant.name} variant="overlay" />
      </div>
    </div>
  );
}
