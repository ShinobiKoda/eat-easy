import type { Metadata } from "next";
import { Suspense } from "react";
import { AssistantSkeleton } from "@/features/assistant/components/assistant-skeleton";
import { AssistantWorkspace } from "@/features/assistant/components/assistant-workspace";
import { getAssistantPageData } from "@/features/assistant/data";
import { parsePage } from "@/lib/pagination";

export const metadata: Metadata = {
  title: "Smart Assistant",
  robots: { index: false, follow: false },
};

export default function AssistantPage({ searchParams }: PageProps<"/assistant">) {
  return (
    <main className="mx-auto w-full max-w-5xl px-5 py-10">
      <div className="mb-8">
        <h1 className="font-display text-3xl font-bold tracking-tight text-fg">Smart Assistant</h1>
        <p className="mt-1 text-fg-muted">Tell us how you feel and your budget — we&apos;ll pick dishes that fit.</p>
      </div>
      <Suspense fallback={<AssistantSkeleton />}>
        <AssistantContent searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function AssistantContent({ searchParams }: { searchParams: PageProps<"/assistant">["searchParams"] }) {
  const sp = await searchParams;
  const rawTab = Array.isArray(sp.tab) ? sp.tab[0] : sp.tab;
  const initialTab = rawTab === "history" ? "history" : "wizard";
  const page = parsePage(sp.page);
  const data = await getAssistantPageData({ historyPage: page });
  return (
    <AssistantWorkspace
      restaurants={data.restaurants}
      isGuest={data.isGuest}
      guestTrialUsed={data.guestTrialUsed}
      history={data.history}
      historyTotal={data.historyTotal}
      historyPage={data.historyPage}
      historyTotalPages={data.historyTotalPages}
      historyPageSize={data.historyPageSize}
      allergens={data.allergens}
      dietaryTags={data.dietaryTags}
      initialTab={data.isGuest ? "wizard" : initialTab}
    />
  );
}

