"use client";

import { clsx } from "clsx";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSyncExternalStore, type ReactNode } from "react";
import { Logo, LogoMark } from "@/components/brand/logo";
import { getTheme, subscribeTheme } from "@/components/theme/theme-switcher";
import type { Theme } from "@/components/theme/theme";
import { cart } from "@/features/cart/store";
import { signOut } from "@/features/auth/actions";
import { icons, type IconName } from "./icons";
import { useCollapsed, useShell } from "./shell-state";

export type SidebarUser = { name: string; email: string; avatarUrl: string | null; role: "customer" | "staff" | "admin" } | null;

type NavItem = { href: string; label: string; icon: IconName };

function navFor(user: SidebarUser): { title: string; items: NavItem[] }[] {
  const main: NavItem[] = user
    ? [
        { href: "/home", label: "Home", icon: "home" },
        { href: "/restaurants", label: "Restaurants", icon: "store" },
        { href: "/favorites", label: "Favorites", icon: "heart" },
        { href: "/group", label: "Group orders", icon: "users" },
        { href: "/assistant", label: "Assistant", icon: "sparkles" },
        { href: "/orders", label: "My orders", icon: "receipt" },
        { href: "/rewards", label: "Rewards", icon: "gift" },
        { href: "/profile", label: "Profile", icon: "user" },
        { href: "/help", label: "Help & FAQ", icon: "help" },
      ]
    : [
        { href: "/home", label: "Home", icon: "home" },
        { href: "/restaurants", label: "Restaurants", icon: "store" },
        { href: "/assistant", label: "Assistant", icon: "sparkles" },
        { href: "/orders", label: "My orders", icon: "receipt" },
        { href: "/help", label: "Help & FAQ", icon: "help" },
      ];
  const work: NavItem[] = [];
  if (user?.role === "staff" || user?.role === "admin") work.push({ href: "/staff", label: "Kitchen board", icon: "chef" });
  if (user?.role === "admin") work.push({ href: "/admin", label: "Admin", icon: "chart" });
  return work.length ? [{ title: "Menu", items: main }, { title: "Workspace", items: work }] : [{ title: "Menu", items: main }];
}

/** The fixed frame: a floating panel on desktop (collapsible to icons) and a drawer on mobile. */
export function Sidebar({ children }: { children: ReactNode }) {
  const { mobileOpen, setMobileOpen } = useShell();
  return (
    <>
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            key="backdrop"
            className="fixed inset-0 z-40 bg-ink-900/50 backdrop-blur-[2px] md:hidden"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setMobileOpen(false)}
          />
        )}
      </AnimatePresence>
      <aside
        aria-label="Main navigation"
        className={clsx(
          "fixed inset-y-0 left-0 z-50 w-[280px] p-3 transition-[transform,width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
          "md:w-[var(--sidebar-w)] md:translate-x-0",
          mobileOpen ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <div className="relative flex h-full flex-col overflow-hidden rounded-[28px] bg-sidebar text-white shadow-[0_30px_60px_-30px_rgba(0,0,0,0.55)] ring-1 ring-white/[0.06]">
          <div aria-hidden className="pointer-events-none absolute -top-24 -left-16 size-64 rounded-full bg-plum-500/30 blur-3xl" />
          <div aria-hidden className="pointer-events-none absolute -right-20 bottom-24 size-56 rounded-full bg-brand-500/10 blur-3xl" />
          <div className="relative flex h-full flex-col">{children}</div>
        </div>
      </aside>
    </>
  );
}

export function SidebarPanel({ user }: { user: SidebarUser }) {
  const pathname = usePathname();
  const { collapsed, toggle } = useCollapsed();
  const { setMobileOpen } = useShell();
  const groups = navFor(user);
  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);

  return (
    <>
      {/* Brand + collapse */}
      <div className="flex items-center justify-between gap-2 px-4 pt-5 pb-4 md:collapsed:flex-col md:collapsed:px-0">
        <Link href={user ? "/home" : "/"} className="rounded-xl outline-offset-4">
          <span className="md:collapsed:hidden"><Logo tone="light" /></span>
          <span className="hidden md:collapsed:block"><LogoMark className="size-9" /></span>
        </Link>
        <button
          type="button"
          onClick={toggle}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          className="hidden size-9 place-items-center rounded-xl text-white/50 transition hover:bg-white/[0.08] hover:text-white md:grid"
        >
          <icons.collapse className={clsx("size-5 transition-transform duration-300", collapsed && "rotate-180")} />
        </button>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          aria-label="Close menu"
          className="grid size-9 place-items-center rounded-xl text-white/60 hover:bg-white/[0.08] hover:text-white md:hidden"
        >
          <icons.close className="size-5" />
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 pb-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {groups.map((g) => (
          <div key={g.title} className="mt-4 first:mt-1">
            <p className="px-3 pb-2 text-[11px] font-bold tracking-[0.14em] text-white/35 uppercase md:collapsed:sr-only">{g.title}</p>
            <ul className="flex flex-col gap-1">
              {g.items.map((item) => {
                const active = isActive(item.href);
                const Icon = icons[item.icon];
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      title={item.label}
                      onClick={() => setMobileOpen(false)}
                      aria-current={active ? "page" : undefined}
                      className={clsx(
                        "group relative flex h-11 items-center gap-3 rounded-2xl px-3 text-[15px] font-semibold transition-colors md:collapsed:justify-center md:collapsed:px-0",
                        active ? "text-white" : "text-white/60 hover:bg-white/[0.06] hover:text-white",
                      )}
                    >
                      {active && (
                        <motion.span
                          layoutId="sidebar-active"
                          className="absolute inset-0 rounded-2xl bg-gradient-to-r from-brand-400 to-brand-500 shadow-[0_10px_24px_-10px_rgba(255,123,44,0.9)]"
                          transition={{ type: "spring", stiffness: 420, damping: 34 }}
                        />
                      )}
                      <Icon className="relative size-5 shrink-0" />
                      <span className="relative truncate md:collapsed:sr-only">{item.label}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      {/* Theme + account */}
      <div className="flex flex-col gap-3 border-t border-white/[0.06] p-3">
        <ThemeControl />
        {user ? <AccountCard user={user} /> : (
          <div className="flex flex-col gap-2">
            <Link
              href="/signup"
              title="Create free account"
              className="flex h-10 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-brand-400 to-brand-500 font-semibold text-white shadow-sm transition hover:brightness-105"
            >
              <span className="md:collapsed:hidden">Create free account</span>
              <span className="hidden md:collapsed:inline">+</span>
            </Link>
            <Link href="/login" title="Log in" className="flex h-10 items-center justify-center gap-2 rounded-2xl bg-white/[0.08] font-semibold text-white transition hover:bg-white/[0.14]">
              <icons.login className="size-5" />
              <span className="md:collapsed:sr-only">Log in</span>
            </Link>
          </div>
        )}
      </div>
    </>
  );
}

const THEMES: { value: Theme; label: string; icon: IconName }[] = [
  { value: "system", label: "System", icon: "monitor" },
  { value: "light", label: "Light", icon: "sun" },
  { value: "dark", label: "Dark", icon: "moon" },
];

function ThemeControl() {
  const theme = useSyncExternalStore(subscribeTheme, getTheme, () => "system" as Theme);
  const current = THEMES.find((t) => t.value === theme) ?? THEMES[0];
  const next = THEMES[(THEMES.indexOf(current) + 1) % THEMES.length];
  const CurrentIcon = icons[current.icon];

  return (
    <>
      {/* Expanded: a three-way segmented switch */}
      <div role="radiogroup" aria-label="Colour theme" className="grid grid-cols-3 gap-1 rounded-2xl bg-white/[0.05] p-1 md:collapsed:hidden">
        {THEMES.map((t) => {
          const Icon = icons[t.icon];
          const active = t.value === theme;
          return (
            <button
              key={t.value}
              type="button"
              role="radio"
              aria-checked={active}
              aria-label={t.label}
              title={t.label}
              onClick={() => window.__setTheme?.(t.value)}
              className={clsx("relative flex h-9 items-center justify-center rounded-xl transition-colors", active ? "text-ink-900" : "text-white/55 hover:text-white")}
            >
              {active && <motion.span layoutId="sidebar-theme" className="absolute inset-0 rounded-xl bg-white" transition={{ type: "spring", stiffness: 500, damping: 36 }} />}
              <Icon className="relative size-[18px]" />
            </button>
          );
        })}
      </div>
      {/* Collapsed: one button that cycles */}
      <button
        type="button"
        onClick={() => window.__setTheme?.(next.value)}
        title={`Theme: ${current.label} (switch to ${next.label})`}
        aria-label={`Theme: ${current.label}. Switch to ${next.label}`}
        className="mx-auto hidden size-11 place-items-center rounded-2xl text-white/60 transition hover:bg-white/[0.08] hover:text-white md:collapsed:grid"
      >
        <CurrentIcon className="size-5" />
      </button>
    </>
  );
}

function AccountCard({ user }: { user: NonNullable<SidebarUser> }) {
  const { setMobileOpen } = useShell();
  const initials = user.name.split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase();
  return (
    <div className="flex items-center gap-2 rounded-2xl bg-white/[0.05] p-2 md:collapsed:flex-col md:collapsed:bg-transparent md:collapsed:p-0">
      <Link
        href="/profile"
        title="Profile & addresses"
        onClick={() => setMobileOpen(false)}
        className="flex min-w-0 flex-1 items-center gap-3 rounded-xl p-0.5 transition hover:bg-white/[0.06] md:collapsed:flex-none"
      >
        <div className="grid size-10 shrink-0 place-items-center overflow-hidden rounded-xl bg-gradient-to-br from-plum-300 to-plum-500 font-display text-sm font-bold">
          {user.avatarUrl ? (
            // eslint-disable-next-line @next/next/no-img-element -- avatars come from arbitrary OAuth hosts
            <img src={user.avatarUrl} alt="" className="size-full object-cover" referrerPolicy="no-referrer" />
          ) : (
            initials
          )}
        </div>
        <div className="min-w-0 flex-1 md:collapsed:sr-only">
          <p className="truncate text-sm font-bold">{user.name}</p>
          <p className="truncate text-xs text-white/45">{user.email}</p>
        </div>
      </Link>
      <form action={signOut} onSubmit={() => cart.clear()}>
        <button type="submit" title="Sign out" aria-label="Sign out" className="grid size-9 place-items-center rounded-xl text-white/50 transition hover:bg-white/[0.08] hover:text-white">
          <icons.logout className="size-[18px]" />
        </button>
      </form>
    </div>
  );
}

/** Placeholder while the signed-in user loads. */
export function SidebarSkeleton() {
  return (
    <div className="flex h-full flex-col gap-3 p-4" aria-hidden>
      <div className="h-8 w-32 rounded-xl bg-white/[0.08] md:collapsed:w-9" />
      <div className="mt-6 flex flex-col gap-2">
        {[0, 1, 2].map((i) => <div key={i} className="h-11 rounded-2xl bg-white/[0.05]" />)}
      </div>
      <div className="mt-auto h-14 rounded-2xl bg-white/[0.05]" />
    </div>
  );
}
