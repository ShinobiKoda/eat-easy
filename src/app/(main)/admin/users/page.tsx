import { clsx } from "clsx";
import type { Metadata } from "next";
import { Suspense } from "react";
import { RoleSelect } from "@/features/admin/components/role-select";
import { card, Skeleton } from "@/features/admin/components/ui";
import { getAdminUsers } from "@/features/admin/data";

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
  const { users, meId } = await getAdminUsers(q || undefined);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-ink-500">Staff can use the kitchen board. Admins can do everything here.</p>
        <form action="/admin/users">
          <label>
            <span className="sr-only">Search users</span>
            <input name="q" defaultValue={q} placeholder="Search name or email…"
              className="h-10 w-64 rounded-full bg-white px-4 text-sm ring-1 ring-ink-100 outline-none focus:ring-2 focus:ring-plum-300 dark:bg-ink-800 dark:ring-ink-700" />
          </label>
        </form>
      </div>
      <div className={clsx(card, "overflow-x-auto p-0")}>
        <table className="w-full text-left text-sm">
          <thead className="border-b border-ink-100 text-ink-500 dark:border-ink-700">
            <tr>
              <th className="px-6 py-3 font-semibold">User</th>
              <th className="px-6 py-3 font-semibold">Phone</th>
              <th className="px-6 py-3 font-semibold">Joined</th>
              <th className="px-6 py-3 text-right font-semibold">Role</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ink-100 dark:divide-ink-700">
            {users.length === 0 && <tr><td colSpan={4} className="px-6 py-12 text-center text-ink-400">No users found</td></tr>}
            {users.map((u) => (
              <tr key={u.id}>
                <td className="px-6 py-3">
                  <span className="block font-semibold">{u.full_name ?? "—"}{u.id === meId && <span className="ml-2 rounded-full bg-plum-50 px-2 py-0.5 text-xs text-plum-700">You</span>}</span>
                  <span className="text-ink-500">{u.email}</span>
                </td>
                <td className="px-6 py-3 text-ink-500">{u.phone ?? "—"}</td>
                <td className="px-6 py-3 text-ink-500">{dateFmt.format(new Date(u.created_at))}</td>
                <td className="px-6 py-3 text-right">
                  <RoleSelect userId={u.id} role={u.role} label={u.full_name ?? u.email} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
