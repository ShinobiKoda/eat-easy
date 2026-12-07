import { clsx } from "clsx";
import type { Metadata } from "next";
import { Suspense } from "react";
import { Pagination } from "@/components/ui/pagination";
import { RoleSelect } from "@/features/admin/components/role-select";
import { card, Skeleton } from "@/features/admin/components/ui";
import { getAdminUsers, USERS_PAGE_SIZE } from "@/features/admin/data";
import { buildPageHref, parsePage } from "@/lib/pagination";

export const metadata: Metadata = { title: "Users · Admin" };

export default function AdminUsersPage({ searchParams }: PageProps<"/admin/users">) {
  return (
    <Suspense fallback={<Skeleton className="h-[600px]" />}>
      <Users searchParams={searchParams} />
    </Suspense>
  );
}

const dateFmt = new Intl.DateTimeFormat("en-NG", { dateStyle: "medium" });

async function Users({ searchParams }: { searchParams: PageProps<"/admin/users">["searchParams"] }) {
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim().slice(0, 60) : "";
  const requestedPage = parsePage(sp.page);
  const { users, meId, total, page, totalPages } = await getAdminUsers({ q: q || undefined, page: requestedPage });

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-fg-subtle">Staff can use the kitchen board. Admins can do everything here.</p>
        <form action="/admin/users">
          <label>
            <span className="sr-only">Search users</span>
            <input name="q" defaultValue={q} placeholder="Search name or email…"
              className="h-10 w-64 rounded-full bg-surface px-4 text-sm ring-1 ring-line outline-none focus:ring-2 focus:ring-plum-300" />
          </label>
        </form>
      </div>
      <div className={clsx(card, "overflow-x-auto p-0")}>
        <table className="w-full text-left text-sm">
          <thead className="border-b border-line text-fg-subtle">
            <tr>
              <th className="px-6 py-3 font-semibold">User</th>
              <th className="px-6 py-3 font-semibold">Phone</th>
              <th className="px-6 py-3 font-semibold">Joined</th>
              <th className="px-6 py-3 text-right font-semibold">Role</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {users.length === 0 && <tr><td colSpan={4} className="px-6 py-12 text-center text-fg-subtle">No users found</td></tr>}
            {users.map((u) => (
              <tr key={u.id}>
                <td className="px-6 py-3">
                  <span className="block font-semibold">{u.full_name ?? "—"}{u.id === meId && <span className="ml-2 rounded-full bg-accent-soft px-2 py-0.5 text-xs text-accent">You</span>}</span>
                  <span className="text-fg-subtle">{u.email}</span>
                </td>
                <td className="px-6 py-3 text-fg-subtle">{u.phone ?? "—"}</td>
                <td className="px-6 py-3 text-fg-subtle">{dateFmt.format(new Date(u.created_at))}</td>
                <td className="px-6 py-3 text-right">
                  <RoleSelect userId={u.id} role={u.role} label={u.full_name ?? u.email} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Pagination
        page={page}
        totalPages={totalPages}
        totalItems={total}
        pageSize={USERS_PAGE_SIZE}
        itemLabel="user"
        hrefForPage={(nextPage) => buildPageHref("/admin/users", { q: q || undefined, page: nextPage })}
      />
    </div>
  );
}
