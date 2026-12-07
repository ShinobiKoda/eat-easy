import { Skeleton } from "@/components/ui/skeletons";
import { AssistantSkeleton } from "@/features/assistant/components/assistant-skeleton";

export default function AssistantLoading() {
  return (
    <main className="mx-auto w-full max-w-5xl px-5 py-10">
      <div className="mb-8 flex flex-col gap-2">
        <Skeleton className="h-9 w-52 rounded-xl" />
        <Skeleton className="h-4 w-80 max-w-full" />
      </div>
      <AssistantSkeleton />
    </main>
  );
}

