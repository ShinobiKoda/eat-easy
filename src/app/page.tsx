import Image from "next/image";
import Link from "next/link";

// Temporary landing page. The polished marketing landing page is a later phase.
export default function LandingPage() {
  return (
    <main className="mx-auto grid min-h-dvh w-full max-w-6xl items-center gap-12 px-5 py-16 lg:grid-cols-2">
      <div className="flex flex-col gap-6">
        <span className="w-fit rounded-full bg-brand-50 px-3 py-1 text-sm font-semibold text-brand-600">
          Food, made easy
        </span>
        <h1 className="font-display text-5xl font-bold leading-tight tracking-tight text-ink-900 lg:text-6xl">
          Order what you&apos;re craving, <span className="text-plum-500">without the hassle.</span>
        </h1>
        <p className="max-w-lg text-lg text-ink-600">
          Browse local restaurants, let our assistant pick dishes for your mood and budget, and earn rewards every week.
        </p>
        <div className="flex flex-wrap gap-3">
          <Link href="/signup" className="inline-flex h-12 items-center rounded-xl bg-gradient-to-r from-brand-400 to-brand-500 px-6 font-semibold text-white shadow-sm hover:brightness-105">
            Get started
          </Link>
          <Link href="/login" className="inline-flex h-12 items-center rounded-xl border border-ink-200 bg-white px-6 font-semibold text-ink-800 hover:bg-ink-50">
            Log in
          </Link>
        </div>
      </div>
      <Image src="/images/welcome-page-illustration.svg" alt="" width={560} height={520} priority className="mx-auto h-auto w-full max-w-lg" />
    </main>
  );
}
