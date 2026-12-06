import Image from "next/image";
import Link from "next/link";

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-2">
      <aside className="relative hidden overflow-hidden bg-plum-500 lg:block">
        <div className="absolute inset-0 bg-gradient-to-br from-plum-500 via-plum-700 to-ink-900" />
        <div className="relative flex h-full flex-col justify-between p-12 text-white">
          <Link href="/" className="font-display text-2xl font-bold tracking-tight">
            Eat Easy
          </Link>
          <Image
            src="/images/desktop-onboarding-illustration.webp"
            alt=""
            width={560}
            height={480}
            priority
            className="mx-auto h-auto w-full max-w-md drop-shadow-2xl"
          />
          <p className="max-w-sm text-lg text-plum-50">
            Order from the places you love, let AI pick for your mood, and earn rewards on every meal.
          </p>
        </div>
      </aside>
      <main className="flex items-center justify-center px-5 py-12">
        <div className="w-full max-w-md">
          <Link href="/" className="mb-10 block font-display text-2xl font-bold text-plum-500 lg:hidden">
            Eat Easy
          </Link>
          {children}
        </div>
      </main>
    </div>
  );
}
