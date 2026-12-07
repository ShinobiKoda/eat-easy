import type { Metadata } from "next";
import { AdminNav } from "@/features/admin/components/admin-nav";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

// Role checks happen in every page and server action (layouts don't re-run on navigation).
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="mx-auto w-full max-w-7xl px-5 py-8">
      <h1 className="mb-4 font-display text-3xl font-bold tracking-tight text-fg">Admin</h1>
      <AdminNav />
      <div className="pt-8">{children}</div>
    </main>
  );
}
