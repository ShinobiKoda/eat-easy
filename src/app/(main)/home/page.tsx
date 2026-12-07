import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { DishImage } from "@/components/ui/dish-image";
import { Skeleton } from "@/components/ui/skeletons";
import { StaggerGrid, StaggerItem } from "@/components/ui/stagger";
import { RestaurantCard } from "@/features/catalog/components/restaurant-card";
import { getRestaurants } from "@/features/catalog/data";
import { FavoriteButton } from "@/features/favorites/components/favorite-button";
import { getMyFavoritesPreview } from "@/features/favorites/data";
import { ReorderButton } from "@/features/orders/components/reorder-button";
import { StatusBadge } from "@/features/orders/components/status-badge";
import { getMyOrders } from "@/features/orders/data";
import { getMyAddresses } from "@/features/profile/data";
import { WelcomeDiscountModal } from "@/features/rewards/components/welcome-discount-modal";
import { getWelcomeOffer } from "@/features/rewards/data";
import { requireUser } from "@/lib/auth";
import { formatMoney } from "@/lib/money";

export const metadata: Metadata = { title: "Home" };

export default async function HomePage() {
  const restaurants = await getRestaurants();
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-10 px-5 py-10">
      <Suspense fallback={<Skeleton className="h-28 rounded-3xl" />}>
        <Welcome />
      </Suspense>
      <section>
        <h2 className="mb-5 font-display text-2xl font-bold text-fg">Where are we eating?</h2>
        <StaggerGrid className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {restaurants.map((r) => (
            <StaggerItem key={r.id}>
              <RestaurantCard restaurant={r} />
            </StaggerItem>
          ))}
        </StaggerGrid>
      </section>
    </main>
  );
}

const shortDateFmt = new Intl.DateTimeFormat("en-NG", { dateStyle: "medium" });

async function Welcome() {
  const user = await requireUser();
  const [orders, welcomeOffer, addresses, favoritesPreview] = await Promise.all([
    getMyOrders(10),
    getWelcomeOffer(),
    getMyAddresses(),
    getMyFavoritesPreview(6),
  ]);
  const active = orders.filter((o) => ["paid", "preparing", "ready"].includes(o.status));
  const reorderable = orders
    .filter((o) => ["completed", "ready", "preparing", "paid"].includes(o.status))
    .slice(0, 3);
  const defaultAddress = addresses.find((a) => a.isDefault) ?? addresses[0] ?? null;
  const name = user.fullName?.split(" ")[0] ?? "there";

  return (
    <section className="flex flex-col gap-8">
      <WelcomeDiscountModal offer={welcomeOffer} />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-3xl font-bold tracking-tight text-fg">Hi {name} 👋</h1>
        <Link
          href="/profile#addresses"
          className="inline-flex max-w-full items-center gap-2 rounded-full bg-surface px-4 py-2 text-sm shadow-sm ring-1 ring-line transition hover:bg-hover"
        >
          <span className="size-2 shrink-0 rounded-full bg-brand-500" aria-hidden />
          {defaultAddress ? (
            <span className="truncate text-fg-muted">
              Delivering to <span className="font-semibold text-fg">{defaultAddress.label}</span> · {defaultAddress.line}
            </span>
          ) : (
            <span className="font-semibold text-accent">Set your delivery address →</span>
          )}
        </Link>
      </div>

      {active.map((o) => (
        <Link
          key={o.id}
          href={`/orders/${o.id}`}
          className="flex items-center justify-between gap-4 rounded-3xl bg-gradient-to-r from-plum-500 to-plum-700 p-5 text-white shadow-lg"
        >
          <div>
            <p className="text-sm text-plum-100">Your order from {o.restaurants?.name}</p>
            <p className="font-semibold">Track it live →</p>
          </div>
          <StatusBadge status={o.status} />
        </Link>
      ))}

      {reorderable.length > 0 && (
        <div className="flex flex-col gap-4">
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="font-display text-xl font-bold text-fg">Order again</h2>
            <Link href="/orders" className="text-sm font-semibold text-accent hover:underline">
              All orders →
            </Link>
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            {reorderable.map((o) => {
              const count = o.order_items.reduce((sum, i) => sum + i.quantity, 0);
              const preview = o.order_items.map((i) => `${i.quantity}× ${i.name}`).join(", ");
              return (
                <article
                  key={o.id}
                  className="flex flex-col justify-between gap-4 rounded-3xl bg-surface p-5 shadow-sm ring-1 ring-line"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <Link href={`/orders/${o.id}`} className="truncate font-display text-base font-bold text-fg hover:text-accent">
                        {o.restaurants?.name ?? "Restaurant"}
                      </Link>
                      <span className="shrink-0 text-xs text-fg-subtle">{shortDateFmt.format(new Date(o.created_at))}</span>
                    </div>
                    <p className="mt-1 line-clamp-2 text-xs text-fg-muted">{preview}</p>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3">
                    <span className="text-sm font-bold text-fg tabular-nums">
                      {formatMoney(o.total_kobo, o.currency)} · {count} {count === 1 ? "item" : "items"}
                    </span>
                    <ReorderButton orderId={o.id} />
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}

      {favoritesPreview.items.length > 0 && (
        <div className="flex flex-col gap-4">
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="font-display text-xl font-bold text-fg">Your favorites</h2>
            <Link href="/favorites" className="text-sm font-semibold text-accent hover:underline">
              View all ({favoritesPreview.total}) →
            </Link>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {favoritesPreview.items.map((entry) =>
              entry.kind === "restaurant" ? (
                <div key={entry.id} className="relative flex items-center gap-3 rounded-2xl bg-surface p-3 shadow-sm ring-1 ring-line transition hover:ring-plum-300">
                  <Link href={`/restaurants/${entry.restaurant.slug}`} className="flex min-w-0 flex-1 items-center gap-3">
                    <div className="relative size-14 shrink-0 overflow-hidden rounded-xl bg-fill">
                      {entry.restaurant.imageUrl && (
                        <DishImage
                          src={entry.restaurant.imageUrl}
                          alt=""
                          fill
                          unoptimized
                          sizes="56px"
                          className="object-cover"
                        />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-[11px] font-bold tracking-wide text-accent uppercase">Kitchen</p>
                      <p className="truncate font-semibold text-fg">{entry.restaurant.name}</p>
                    </div>
                  </Link>
                  <FavoriteButton
                    kind="restaurant"
                    targetId={entry.restaurant.id}
                    label={entry.restaurant.name}
                    variant="inline"
                    initialFavorited
                  />
                </div>
              ) : (
                <div key={entry.id} className="relative flex items-center gap-3 rounded-2xl bg-surface p-3 shadow-sm ring-1 ring-line transition hover:ring-plum-300">
                  <Link
                    href={`/restaurants/${entry.dish.restaurant.slug}/${entry.dish.slug}`}
                    className="flex min-w-0 flex-1 items-center gap-3"
                  >
                    <div className="relative size-14 shrink-0 overflow-hidden rounded-xl bg-fill">
                      {entry.dish.imageUrl && (
                        <DishImage
                          src={entry.dish.imageUrl}
                          alt={entry.dish.name}
                          fill
                          sizes="56px"
                          className="object-cover"
                        />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[11px] font-semibold text-fg-subtle">{entry.dish.restaurant.name}</p>
                      <p className="truncate font-semibold text-fg">{entry.dish.name}</p>
                      <p className="text-xs font-bold text-accent tabular-nums">
                        {formatMoney(entry.dish.priceKobo, entry.dish.restaurant.currency)}
                      </p>
                    </div>
                  </Link>
                  <FavoriteButton
                    kind="dish"
                    targetId={entry.dish.id}
                    label={entry.dish.name}
                    variant="inline"
                    initialFavorited
                  />
                </div>
              ),
            )}
          </div>
        </div>
      )}
    </section>
  );
}
