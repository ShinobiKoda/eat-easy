"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { FormMessage } from "@/components/ui/field";
import { createGroupSession } from "../actions";
import { normalizeGroupCode } from "../group-utils";

export function GroupHubControls({
  restaurants,
}: {
  restaurants: { id: string; name: string; slug: string }[];
}) {
  const router = useRouter();
  const [joinCode, setJoinCode] = useState("");
  const [joinError, setJoinError] = useState<string | null>(null);

  const [restaurantId, setRestaurantId] = useState(restaurants[0]?.id ?? "");
  const [title, setTitle] = useState("");
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  function handleJoin(e: React.FormEvent) {
    e.preventDefault();
    const clean = normalizeGroupCode(joinCode);
    if (clean.length < 4) {
      setJoinError("Enter a valid group code (e.g. A1B2C3D4).");
      return;
    }
    setJoinError(null);
    router.push(`/group/${clean}`);
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!restaurantId || creating) return;
    setCreateError(null);

    if (typeof navigator !== "undefined" && navigator.onLine === false) {
      setCreateError("You're offline. Reconnect to start a group order.");
      return;
    }

    setCreating(true);
    try {
      const res = await createGroupSession({ restaurantId, title: title || undefined });
      setCreating(false);
      if (!res.ok) {
        setCreateError(res.error);
        return;
      }
      router.push(`/group/${res.code}`);
    } catch {
      setCreating(false);
      setCreateError("Network error creating group order. Please try again.");
    }
  }

  return (
    <div className="grid gap-6 md:grid-cols-2">
      <section className="flex flex-col justify-between gap-4 rounded-3xl bg-surface p-6 shadow-sm ring-1 ring-line">
        <div>
          <p className="text-xs font-bold tracking-[0.14em] text-accent uppercase">Host a group</p>
          <h2 className="mt-1 font-display text-xl font-bold text-fg">Start a shared cart</h2>
          <p className="mt-1 text-sm text-fg-muted">
            Pick a kitchen, share your link, and watch everyone&apos;s picks stream into one bag.
          </p>
        </div>

        <form onSubmit={handleCreate} className="flex flex-col gap-3">
          <label className="flex flex-col gap-1">
            <span className="text-xs font-semibold text-fg-muted">Kitchen</span>
            <select
              value={restaurantId}
              onChange={(e) => setRestaurantId(e.target.value)}
              className="h-11 rounded-xl border border-line-strong bg-canvas px-3.5 text-sm text-fg outline-none focus:border-plum-500"
            >
              {restaurants.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1">
            <span className="text-xs font-semibold text-fg-muted">Group name (optional)</span>
            <input
              type="text"
              maxLength={80}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Friday Office Lunch, Movie Night…"
              className="h-11 rounded-xl border border-line-strong bg-canvas px-3.5 text-sm text-fg outline-none focus:border-plum-500"
            />
          </label>

          <FormMessage>{createError ?? undefined}</FormMessage>

          <Button type="submit" disabled={creating || restaurants.length === 0}>
            {creating ? "Creating room…" : "Create group link →"}
          </Button>
        </form>
      </section>

      <section className="flex flex-col justify-between gap-4 rounded-3xl bg-surface p-6 shadow-sm ring-1 ring-line">
        <div>
          <p className="text-xs font-bold tracking-[0.14em] text-brand-500 uppercase">Got an invite?</p>
          <h2 className="mt-1 font-display text-xl font-bold text-fg">Join with a code</h2>
          <p className="mt-1 text-sm text-fg-muted">
            Paste an 8-character invite code shared by your host to add your dishes.
          </p>
        </div>

        <form onSubmit={handleJoin} className="flex flex-col gap-3">
          <label className="flex flex-col gap-1">
            <span className="text-xs font-semibold text-fg-muted">Invite code</span>
            <input
              type="text"
              maxLength={12}
              value={joinCode}
              onChange={(e) => {
                setJoinCode(e.target.value.toUpperCase());
                setJoinError(null);
              }}
              placeholder="e.g. X7K9P2MN"
              className="h-11 rounded-xl border border-line-strong bg-canvas px-3.5 font-mono text-sm font-bold tracking-wider text-fg uppercase outline-none focus:border-plum-500"
            />
          </label>

          <FormMessage>{joinError ?? undefined}</FormMessage>

          <Button type="submit" variant="secondary">
            Join group room →
          </Button>
        </form>
      </section>
    </div>
  );
}

