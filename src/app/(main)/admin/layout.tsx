import { AdminNav } from "@/features/admin/components/admin-nav";

// Role checks happen in every page and server action (layouts don't re-run on navigation).
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="mx-auto w-full max-w-7xl px-5 py-8">
      <h1 className="mb-4 font-display text-3xl font-bold tracking-tight text-ink-900 dark:text-white">Admin</h1>
      <AdminNav />
      <div className="pt-8">{children}</div>
    </main>
  );
}
