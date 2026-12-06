import Link from "next/link";
import { Suspense } from "react";
import { SignOutButton } from "@/features/auth/components/sign-out-button";
import { CartButton } from "@/features/cart/components/cart-button";
import { getCurrentUser } from "@/lib/auth";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-30 border-b border-ink-100/80 bg-ink-50/80 backdrop-blur-lg dark:border-ink-800 dark:bg-ink-900/80">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-6 px-5">
        <Link href="/" className="font-display text-xl font-bold text-plum-500 dark:text-plum-100">
          Eat Easy
        </Link>
        <nav className="hidden items-center gap-1 text-sm font-semibold sm:flex">
          <NavLink href="/restaurants">Restaurants</NavLink>
          <NavLink href="/orders">Orders</NavLink>
        </nav>
        <div className="ml-auto flex items-center gap-3">
          <CartButton />
          <Suspense fallback={<div className="size-11 animate-pulse rounded-full bg-ink-100" />}>
            <Account />
          </Suspense>
        </div>
      </div>
    </header>
  );
}

function NavLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="rounded-lg px-3 py-2 text-ink-600 transition hover:bg-white hover:text-ink-900 dark:text-ink-300 dark:hover:bg-ink-800 dark:hover:text-white">
      {children}
    </Link>
  );
}

async function Account() {
  const user = await getCurrentUser();
  if (!user) {
    return (
      <Link href="/login" className="inline-flex h-11 items-center rounded-full bg-plum-500 px-5 text-sm font-semibold text-white hover:bg-plum-700">
        Log in
      </Link>
    );
  }
  const initial = (user.fullName ?? user.email).charAt(0).toUpperCase();
  return (
    <details className="relative">
      <summary
        aria-label="Account menu"
        className="grid size-11 cursor-pointer list-none place-items-center rounded-full bg-gradient-to-br from-plum-300 to-plum-500 font-bold text-white [&::-webkit-details-marker]:hidden"
      >
        {initial}
      </summary>
      <div className="absolute right-0 mt-2 w-56 overflow-hidden rounded-2xl bg-white p-2 shadow-xl ring-1 ring-ink-100 dark:bg-ink-800 dark:ring-ink-700">
        <p className="truncate px-3 py-2 text-sm text-ink-500">{user.email}</p>
        <Link href="/orders" className="block rounded-xl px-3 py-2 text-sm font-semibold hover:bg-ink-50 dark:hover:bg-ink-700">My orders</Link>
        {(user.role === "staff" || user.role === "admin") && (
          <Link href="/staff" className="block rounded-xl px-3 py-2 text-sm font-semibold hover:bg-ink-50 dark:hover:bg-ink-700">Kitchen board</Link>
        )}
        {user.role === "admin" && (
          <Link href="/admin" className="block rounded-xl px-3 py-2 text-sm font-semibold hover:bg-ink-50 dark:hover:bg-ink-700">Admin dashboard</Link>
        )}
        <SignOutButton className="w-full rounded-xl px-3 py-2 text-left text-sm font-semibold text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40" />
      </div>
    </details>
  );
}
