"use client";

import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { icons } from "./icons";
import { useShell } from "./shell-state";

type Heading = { title: string; description: string; back?: string };

/** Default titles per section; a page can override with <PageTitle>. */
function headingFor(pathname: string): Heading {
  const [first, second] = pathname.split("/").filter(Boolean);
  switch (first) {
    case "home":
      return { title: "Home", description: "What are you craving?" };
    case "restaurants":
      return second ? { title: "Food menu", description: "Menu", back: "/restaurants" } : { title: "Restaurants", description: "Where are we eating?" };
    case "orders":
      return second ? { title: "Order", description: "Track your order", back: "/orders" } : { title: "Orders", description: "Your orders" };
    case "checkout":
      return { title: "Checkout", description: "Review and pay", back: "/restaurants" };
    case "assistant":
      return { title: "Assistant", description: "What should I eat?" };
    case "rewards":
      return { title: "Rewards", description: "Points & coupons" };
    case "profile":
      return { title: "Profile", description: "Account & addresses" };
    case "help":
      return { title: "Help", description: "FAQs & support" };
    case "staff":
      return { title: "Kitchen", description: "Live order board" };
    case "admin":
      return { title: "Admin", description: second ? second[0].toUpperCase() + second.slice(1) : "Dashboard", back: second ? "/admin" : undefined };
    default:
      return { title: "Eat Easy", description: "Food, made easy" };
  }
}

/** Static stand-in while the route (and its pathname) streams in. */
export function TopBarFallback() {
  return (
    <header className="sticky top-0 z-30 border-b border-line/70 bg-canvas/80 backdrop-blur-xl">
      <div className="mx-auto h-[76px] w-full max-w-6xl" />
    </header>
  );
}

export function TopBar({ actions }: { actions?: ReactNode }) {
  const pathname = usePathname();
  const { pageTitle, setMobileOpen } = useShell();
  const heading = pageTitle ?? headingFor(pathname);

  return (
    <header className="sticky top-0 z-30 border-b border-line/70 bg-canvas/80 backdrop-blur-xl">
      <div className="mx-auto flex h-[76px] w-full max-w-6xl items-center gap-3 px-5">
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          aria-label="Open menu"
          className="grid size-11 shrink-0 place-items-center rounded-2xl bg-surface text-fg ring-1 ring-line transition hover:bg-hover md:hidden"
        >
          <icons.menu className="size-5" />
        </button>

        {heading.back && (
          <Link
            href={heading.back}
            aria-label="Back"
            className="hidden size-11 shrink-0 place-items-center rounded-2xl bg-surface text-fg-muted ring-1 ring-line transition hover:bg-hover hover:text-fg md:grid"
          >
            <icons.back className="size-5" />
          </Link>
        )}

        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={`${heading.title}|${heading.description}`}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="min-w-0"
          >
            <p className="text-xs font-semibold tracking-wide text-fg-subtle uppercase">{heading.title}</p>
            <p className="truncate font-display text-xl font-bold tracking-tight text-fg sm:text-2xl">{heading.description}</p>
          </motion.div>
        </AnimatePresence>

        <div className="ml-auto flex items-center gap-2">{actions}</div>
      </div>
    </header>
  );
}
