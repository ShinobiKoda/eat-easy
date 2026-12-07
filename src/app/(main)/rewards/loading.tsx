import { Skeleton } from "@/components/ui/skeletons";
import { RewardsSkeleton } from "@/features/rewards/components/rewards-skeleton";

export default function RewardsLoading() {
  return (
    <main className="mx-auto w-full max-w-5xl px-5 py-10">
      <Skeleton className="mb-8 h-9 w-40 rounded-xl" />
      <RewardsSkeleton />
    </main>
  );
}

