import { MenuSkeleton } from "@/components/ui/skeletons";

export default function Loading() {
  return (
    <main className="mx-auto w-full max-w-6xl px-5 pb-28">
      <MenuSkeleton />
    </main>
  );
}
