import { clsx } from "clsx";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Pagination } from "@/components/ui/pagination";
import { Skeleton } from "@/components/ui/skeletons";
import { GroupHubControls } from "@/features/group/components/group-hub-controls";
import { getMyGroupSessionsPage, GROUP_SESSIONS_PAGE_SIZE } from "@/features/group/data";
import { buildPageHref, parsePage } from "@/lib/pagination";

export const metadata: Metadata = {
  title: "Group orders",
  robots: { index: false, follow: false },
};

export default function GroupOrdersPage({ searchParams }: PageProps<"/group">) {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-8 px-5 py-10">
      <div>
        <h1 className="font-display text-3xl font-bold tracking-tight text-fg">Group orders</h1>
        <p className="mt-1 text-fg-muted">Share one live bag with coworkers or friends — everyone adds their own dish.</p>
      </div>
      <Suspense fallback={<GroupSkeleton />}>
        <GroupHubContent searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

const dateFmt = new Intl.DateTimeFormat("en-NG", { dateStyle: "medium", timeStyle: "short" });

async function GroupHubContent({ searchParams }: { searchParams: PageProps<"/group">["searchParams"] }) {
  const sp = await searchParams;
  const page = parsePage(sp.page);
  const data = await getMyGroupSessionsPage({ page, pageSize: GROUP_SESSIONS_PAGE_SIZE });

  return (
    <div className="flex flex-col gap-8">
      <GroupHubControls restaurants={data.restaurants} />

      <section className="flex flex-col gap-4">
        <h2 className="font-display text-xl font-bold text-fg">Your group rooms</h2>

        {data.sessions.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-line-strong bg-surface p-10 text-center text-sm text-fg-subtle">
            You haven&apos;t joined any group orders yet. Start one above or paste an invite code.
          </div>
        ) : (
          <>
            <ul className="flex flex-col gap-3">
              {data.sessions.map((s) => {
                const expired = Date.parse(s.expiresAt) <= data.serverNowMs;
                return (
                  <li key={s.id}>
                    <Link
                      href={`/group/${s.code}`}
                      className="flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-surface p-5 shadow-sm ring-1 ring-line transition hover:ring-plum-300"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-display font-bold text-fg">{s.title}</span>
                          <span className="rounded-full bg-accent-soft px-2.5 py-0.5 font-mono text-[11px] font-bold text-accent">
                            {s.code}
                          </span>
                          {s.isHost && (
                            <span className="rounded-full bg-plum-500 px-2 py-0.5 text-[10px] font-bold text-white">
                              Host
                            </span>
                          )}
                        </div>
                        <p className="mt-1 text-xs text-fg-subtle">
                          {s.restaurantName} · {s.memberCount} {s.memberCount === 1 ? "member" : "members"} · {s.itemCount}{" "}
                          {s.itemCount === 1 ? "item" : "items"} · {dateFmt.format(new Date(s.createdAt))}
                        </p>
                      </div>

                      <span
                        className={clsx(
                          "rounded-full px-3 py-1 text-xs font-bold uppercase",
                          s.status === "open" && !expired
                            ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                            : "bg-fill text-fg-muted",
                        )}
                      >
                        {expired && s.status === "open" ? "Expired" : s.status.replace("_", " ")}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>

            <Pagination
              page={data.page}
              totalPages={data.totalPages}
              totalItems={data.total}
              pageSize={data.pageSize}
              itemLabel="group room"
              hrefForPage={(nextPage) => buildPageHref("/group", { page: nextPage })}
            />
          </>
        )}
      </section>
    </div>
  );
}

function GroupSkeleton() {
  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-6 md:grid-cols-2">
        <Skeleton className="h-56 rounded-3xl" />
        <Skeleton className="h-56 rounded-3xl" />
      </div>
      <Skeleton className="h-44 rounded-3xl" />
    </div>
  );
}

