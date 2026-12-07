import type { Metadata } from "next";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeletons";
import { HomeExperience } from "@/features/home/components/home-experience";
import { getHomeDashboardData } from "@/features/home/data";
import { WelcomeDiscountModal } from "@/features/rewards/components/welcome-discount-modal";

export const metadata: Metadata = {
  title: "Home",
  robots: { index: false, follow: false },
};

export default function HomePage() {
  return (
    <main className="mx-auto w-full max-w-6xl px-5 py-8 pb-20">
      <Suspense fallback={<HomeSkeleton />}>
        <HomeContent />
      </Suspense>
    </main>
  );
}

async function HomeContent() {
  const data = await getHomeDashboardData();
  return (
    <>
      {!data.isGuest && <WelcomeDiscountModal offer={data.welcomeOffer} />}
      <HomeExperience data={data} />
    </>
  );
}

function HomeSkeleton() {
  return (
    <div className="flex flex-col gap-8" role="status" aria-label="Loading your home hub">
      <Skeleton className="h-64 rounded-[32px]" />
      <div className="grid gap-4 md:grid-cols-2">
        <Skeleton className="h-40 rounded-3xl" />
        <Skeleton className="h-40 rounded-3xl" />
      </div>
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-72 rounded-3xl" />
        ))}
      </div>
    </div>
  );
}
