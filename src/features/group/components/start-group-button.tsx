"use client";

import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { createGroupSession } from "../actions";

export function StartGroupButton({
  restaurantId,
  restaurantName,
}: {
  restaurantId: string;
  restaurantName: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleStart() {
    if (busy) return;
    setError(null);

    if (typeof navigator !== "undefined" && navigator.onLine === false) {
      setError("You're offline. Reconnect to start a group order.");
      return;
    }

    setBusy(true);
    try {
      const res = await createGroupSession({
        restaurantId,
        title: `${restaurantName} Group Order`,
      });
      setBusy(false);
      if (!res.ok) {
        if (/log in/i.test(res.error)) {
          router.push(`/login?next=${encodeURIComponent(pathname || "/restaurants")}`);
          return;
        }
        setError(res.error);
        return;
      }
      router.push(`/group/${res.code}`);
    } catch {
      setBusy(false);
      setError("Network error starting group order. Please try again.");
    }
  }

  return (
    <div className="flex flex-col items-end gap-1.5">
      <button
        type="button"
        disabled={busy}
        onClick={handleStart}
        className="inline-flex h-10 items-center gap-1.5 rounded-full bg-accent-soft px-4 text-xs font-bold text-accent transition hover:brightness-95 disabled:opacity-55"
      >
        <span aria-hidden>👥</span>
        <span>{busy ? "Creating link…" : "Order with friends"}</span>
      </button>
      {error && (
        <span role="alert" className="text-xs font-medium text-red-600 dark:text-red-400">
          {error}
        </span>
      )}
    </div>
  );
}

