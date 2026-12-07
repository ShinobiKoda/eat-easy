import { Skeleton } from "@/components/ui/skeletons";
import { ProfileSkeleton } from "@/features/profile/components/profile-skeleton";

export default function ProfileLoading() {
  return (
    <main className="mx-auto w-full max-w-4xl px-5 py-10">
      <Skeleton className="mb-8 h-9 w-44 rounded-xl" />
      <ProfileSkeleton />
    </main>
  );
}
