import type { Metadata } from "next";
import { Suspense } from "react";
import { AssistantSkeleton } from "@/features/assistant/components/assistant-skeleton";
import { AssistantWorkspace } from "@/features/assistant/components/assistant-workspace";
import { getAssistantPageData } from "@/features/assistant/data";

export const metadata: Metadata = { title: "Smart Assistant" };

export default function AssistantPage() {
  return (
    <main className="mx-auto w-full max-w-5xl px-5 py-10">
      <div className="mb-8">
        <h1 className="font-display text-3xl font-bold tracking-tight text-fg">Smart Assistant</h1>
        <p className="mt-1 text-fg-muted">Tell us how you feel and your budget — we&apos;ll pick dishes that fit.</p>
      </div>
      <Suspense fallback={<AssistantSkeleton />}>
        <AssistantContent />
      </Suspense>
    </main>
  );
}

async function AssistantContent() {
  const { restaurants, history } = await getAssistantPageData();
  return <AssistantWorkspace restaurants={restaurants} history={history} />;
}

