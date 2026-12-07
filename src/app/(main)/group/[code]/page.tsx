import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeletons";
import { GroupRoom } from "@/features/group/components/group-room";
import { joinAndLoadGroupRoom } from "@/features/group/data";

export const metadata: Metadata = {
  title: "Group order room",
  robots: { index: false, follow: false },
};

export default function GroupRoomPage({ params }: PageProps<"/group/[code]">) {
  return (
    <main className="mx-auto w-full max-w-6xl px-5 py-8 pb-24">
      <Suspense fallback={<RoomSkeleton />}>
        <RoomLoader params={params} />
      </Suspense>
    </main>
  );
}

async function RoomLoader({ params }: Pick<PageProps<"/group/[code]">, "params">) {
  const { code } = await params;
  const data = await joinAndLoadGroupRoom(code);

  if (!data.ok) {
    return (
      <div className="mx-auto max-w-lg rounded-3xl bg-surface p-10 text-center shadow-sm ring-1 ring-line">
        <h1 className="font-display text-2xl font-bold text-fg">Group link unavailable</h1>
        <p className="mt-2 text-sm text-fg-muted">{data.message}</p>
        <div className="mt-6 flex justify-center gap-3">
          <Link
            href="/group"
            className="inline-flex h-11 items-center rounded-2xl bg-plum-500 px-5 text-sm font-semibold text-white transition hover:bg-plum-700"
          >
            Go to group orders
          </Link>
          <Link
            href="/restaurants"
            className="inline-flex h-11 items-center rounded-2xl bg-fill px-5 text-sm font-semibold text-fg transition hover:bg-hover"
          >
            Browse kitchens
          </Link>
        </div>
      </div>
    );
  }

  return <GroupRoom {...data} />;
}

function RoomSkeleton() {
  return (
    <div className="flex flex-col gap-6">
      <Skeleton className="h-36 rounded-3xl" />
      <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
        <Skeleton className="h-96 rounded-3xl" />
        <Skeleton className="h-80 rounded-3xl" />
      </div>
    </div>
  );
}

