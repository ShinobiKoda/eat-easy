import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/brand/logo";

export const metadata: Metadata = {
  title: "Page not found",
  robots: { index: false, follow: false },
};

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-xl flex-col items-center justify-center px-5 py-16 text-center">
      <Link href="/" className="mb-10 rounded-xl outline-offset-4">
        <Logo />
      </Link>

      <div className="relative mb-6 grid size-28 place-items-center rounded-full bg-surface shadow-sm ring-1 ring-line">
        <div className="grid size-20 place-items-center rounded-full bg-fill text-fg-subtle">
          <svg
            viewBox="0 0 24 24"
            className="size-9"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.7}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden
          >
            <path d="M3 14h18a9 8 0 0 1-18 0Z" />
            <path d="M2 14h20" />
            <path d="M8 9c-1-1.5 1-2.5 0-4M12 8c-1.5-2 1.5-3 0-5M16 9c-1-1.5 1-2.5 0-4" />
          </svg>
        </div>
        <span aria-hidden className="absolute -top-1 -right-1 size-4 rounded-full bg-brand-400" />
        <span aria-hidden className="absolute -bottom-1 left-2 size-3 rounded-full bg-plum-500" />
      </div>

      <p className="font-display text-6xl font-bold tracking-tight text-brand-500 sm:text-7xl">404</p>
      <h1 className="mt-2 font-display text-2xl font-bold tracking-tight text-fg sm:text-3xl">
        Nothing on this plate
      </h1>
      <p className="mt-3 max-w-md text-sm leading-relaxed text-fg-muted sm:text-base">
        The page you&apos;re looking for doesn&apos;t exist or may have moved. Let&apos;s get you back to something worth ordering.
      </p>

      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <Link
          href="/restaurants"
          className="inline-flex h-12 items-center rounded-xl bg-gradient-to-r from-brand-400 to-brand-500 px-6 font-semibold text-white shadow-sm transition hover:brightness-105"
        >
          Browse restaurants
        </Link>
        <Link
          href="/home"
          className="inline-flex h-12 items-center rounded-xl border border-line-strong bg-surface px-6 font-semibold text-fg transition hover:bg-hover"
        >
          Go home
        </Link>
        <Link
          href="/help"
          className="inline-flex h-12 items-center rounded-xl px-4 font-semibold text-accent transition hover:bg-accent-soft"
        >
          Help &amp; FAQ
        </Link>
      </div>
    </main>
  );
}

