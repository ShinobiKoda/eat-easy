import type { Metadata } from "next";
import Link from "next/link";
import { FaqAccordion } from "@/features/help/components/faq-accordion";
import { DEFAULT_OG_IMAGE } from "@/lib/seo";

export const metadata: Metadata = {
  title: "Help & FAQ",
  description:
    "Quick answers about Eat Easy ordering, Paystack payments, delivery scheduling, loyalty rewards, and support.",
  alternates: { canonical: "/help" },
  openGraph: {
    type: "website",
    url: "/help",
    title: "Help & FAQ · Eat Easy",
    description:
      "Quick answers about Eat Easy ordering, Paystack payments, delivery scheduling, loyalty rewards, and support.",
    images: [{ url: DEFAULT_OG_IMAGE, width: 1200, height: 630, alt: "Eat Easy Help & FAQ" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Help & FAQ · Eat Easy",
    description:
      "Quick answers about Eat Easy ordering, Paystack payments, delivery scheduling, loyalty rewards, and support.",
    images: [DEFAULT_OG_IMAGE],
  },
};

const QUICK_LINKS = [
  { href: "/restaurants", title: "Browse restaurants", desc: "Explore kitchens, dishes, and live availability" },
  { href: "/orders", title: "Track an order", desc: "Check payment status and live kitchen updates" },
  { href: "/rewards", title: "Points & coupons", desc: "Redeem points and check weekly milestones" },
  { href: "/assistant", title: "Smart Assistant", desc: "Get tailored meal picks by mood and budget" },
  { href: "/profile#addresses", title: "Saved addresses", desc: "Manage delivery locations and defaults" },
] as const;

export default function HelpPage() {
  return (
    <main className="mx-auto flex w-full max-w-4xl flex-col gap-8 px-5 py-10">
      <section className="rounded-3xl bg-gradient-to-br from-plum-500 to-plum-700 p-6 text-white shadow-lg sm:p-8">
        <p className="text-xs font-bold tracking-[0.14em] text-plum-100 uppercase">Help center</p>
        <h1 className="mt-2 font-display text-3xl font-bold tracking-tight sm:text-4xl">
          How can we help?
        </h1>
        <p className="mt-2 max-w-xl text-sm text-plum-100 sm:text-base">
          Quick answers about ordering, Paystack payments, reward points, and your account.
        </p>
      </section>

      <section aria-label="Quick links" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {QUICK_LINKS.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="flex flex-col gap-1 rounded-2xl bg-surface p-4 shadow-sm ring-1 ring-line transition hover:-translate-y-0.5 hover:ring-plum-300"
          >
            <span className="font-display font-bold text-fg">{item.title} →</span>
            <span className="text-xs text-fg-muted">{item.desc}</span>
          </Link>
        ))}
      </section>

      <section aria-label="Frequently asked questions" className="flex flex-col gap-4">
        <h2 className="font-display text-2xl font-bold text-fg">Frequently asked questions</h2>
        <FaqAccordion />
      </section>

      <section className="flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-surface p-6 shadow-sm ring-1 ring-line">
        <div>
          <h2 className="font-display text-lg font-bold text-fg">Still need a hand?</h2>
          <p className="mt-1 text-sm text-fg-muted">
            Have an issue with an active order or refund? Reach our team with your order reference.
          </p>
        </div>
        <a
          href="mailto:support@eateasy.app?subject=Eat%20Easy%20Support"
          className="inline-flex h-11 items-center rounded-xl bg-gradient-to-r from-brand-400 to-brand-500 px-5 text-sm font-semibold text-white shadow-sm transition hover:brightness-105"
        >
          Email support
        </a>
      </section>
    </main>
  );
}

