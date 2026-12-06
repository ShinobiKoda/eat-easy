import type { Metadata } from "next";
import { Suspense } from "react";
import { Button } from "@/components/ui/button";
import { signOut } from "@/features/auth/actions";
import { requireUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Home" };

// Placeholder dashboard: the real home (restaurants, menu, orders) is the next phase.
export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-3xl flex-col gap-8 px-5 py-12">
      <Suspense fallback={<div className="h-9 w-64 animate-pulse rounded-lg bg-ink-100" />}>
        <Greeting />
      </Suspense>
      <p className="text-ink-600">Restaurants, menu and ordering are being rebuilt and will appear here.</p>
      <form action={signOut}>
        <Button type="submit" variant="secondary">Sign out</Button>
      </form>
    </main>
  );
}

async function Greeting() {
  const user = await requireUser();
  const name = user.fullName?.split(" ")[0] ?? "there";
  return <h1 className="font-display text-3xl font-bold text-ink-900">Hi {name} 👋</h1>;
}
