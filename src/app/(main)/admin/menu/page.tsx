import { clsx } from "clsx";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Pagination } from "@/components/ui/pagination";
import { MenuWorkspace } from "@/features/admin/components/menu-workspace";
import { Skeleton } from "@/features/admin/components/ui";
import { ADMIN_MENU_PAGE_SIZE, type AdminMenuAvailabilityFilter, getAdminMenu } from "@/features/admin/data";
import { parsePage } from "@/lib/pagination";

export const metadata: Metadata = { title: "Menu · Admin" };

export default function AdminMenuPage({ searchParams }: PageProps<"/admin/menu">) {
  return (
    <Suspense fallback={<Skeleton className="h-[600px]" />}>
      <MenuAdmin searchParams={searchParams} />
    </Suspense>
  );
}

async function MenuAdmin({ searchParams }: { searchParams: PageProps<"/admin/menu">["searchParams"] }) {
  const sp = await searchParams;
  const slug = typeof sp.r === "string" ? sp.r : undefined;
  const q = typeof sp.q === "string" ? sp.q.trim() : "";
  const categoryId = typeof sp.cat === "string" ? sp.cat : "";
  const availability: AdminMenuAvailabilityFilter =
    sp.avail === "available" || sp.avail === "sold_out" ? sp.avail : "all";
  const page = parsePage(typeof sp.page === "string" ? sp.page : undefined);

  const { restaurants, current, categories, items, stats, total, page: currentPage, totalPages } = await getAdminMenu({
    slug,
    q,
    categoryId,
    availability,
    page,
  });

  if (!current) return <p className="text-fg-subtle">No restaurants yet.</p>;

  const hrefForPage = (p: number) => {
    const next = new URLSearchParams();
    next.set("r", current.slug);
    if (q) next.set("q", q);
    if (categoryId) next.set("cat", categoryId);
    if (availability !== "all") next.set("avail", availability);
    if (p > 1) next.set("page", String(p));
    return `/admin/menu?${next.toString()}`;
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center gap-2">
        {restaurants.map((r) => (
          <Link
            key={r.id}
            href={`/admin/menu?r=${r.slug}`}
            aria-current={r.id === current.id ? "page" : undefined}
            className={clsx(
              "rounded-full px-4 py-2 text-sm font-semibold transition",
              r.id === current.id ? "bg-plum-500 text-white" : "bg-surface text-fg-muted ring-1 ring-line hover:bg-fill",
            )}
          >
            {r.name}
          </Link>
        ))}
        <Link href={`/restaurants/${current.slug}`} className="ml-auto text-sm font-semibold text-accent hover:underline">
          View public menu ↗
        </Link>
      </div>

      <p className="text-sm text-fg-subtle">
        Dishes, photos, categories, and extras go live on the public menu immediately. Past orders keep the price snapshot they were placed at.
      </p>

      <MenuWorkspace
        key={`${current.slug}:${q}:${categoryId}:${availability}:${currentPage}`}
        restaurant={current}
        categories={categories}
        items={items}
        stats={stats}
        totalFiltered={total}
        filters={{ q, categoryId, availability }}
      />

      <Pagination
        page={currentPage}
        totalPages={totalPages}
        totalItems={total}
        pageSize={ADMIN_MENU_PAGE_SIZE}
        itemLabel="dishes"
        hrefForPage={hrefForPage}
      />
    </div>
  );
}
