"use client";

import { clsx } from "clsx";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useDeferredValue, useEffect, useMemo, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { DishImage } from "@/components/ui/dish-image";
import { FormMessage } from "@/components/ui/field";
import { Pagination } from "@/components/ui/pagination";
import { cart, useCart } from "@/features/cart/store";
import type { MenuItem } from "@/features/catalog/data";
import { formatMoney } from "@/lib/money";
import { createClient } from "@/lib/supabase/client";
import { addGroupItem, setGroupSessionStatus, updateGroupItemQuantity } from "../actions";
import type { GroupRoomData } from "../data";
import { summarizeGroupBag } from "../group-utils";

const MENU_PAGE_SIZE = 10;

type RoomProps = Extract<GroupRoomData, { ok: true }>;

export function GroupRoom({
  currentUserId,
  isHost,
  serverNowMs,
  session,
  members,
  items,
  menu,
}: RoomProps) {
  const router = useRouter();
  const hostCart = useCart();

  const [liveState, setLiveState] = useState<"connecting" | "live" | "polling">("connecting");
  const [refreshing, startRefresh] = useTransition();
  const [copied, setCopied] = useState(false);

  const [search, setSearch] = useState("");
  const deferredSearch = useDeferredValue(search);
  const [categoryId, setCategoryId] = useState<string>("all");
  const [menuPage, setMenuPage] = useState(1);

  const [expandedItemId, setExpandedItemId] = useState<string | null>(null);
  const [optionIds, setOptionIds] = useState<string[]>([]);
  const [itemNote, setItemNote] = useState("");
  const [addingDishId, setAddingDishId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const [confirmCancel, setConfirmCancel] = useState(false);
  const [statusBusy, setStatusBusy] = useState(false);
  const [checkoutConflict, setCheckoutConflict] = useState(false);

  // Realtime sync on session, members, and bag items.
  useEffect(() => {
    const supabase = createClient();
    const channel = supabase
      .channel(`group:${session.id}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "group_sessions", filter: `id=eq.${session.id}` },
        () => router.refresh(),
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "group_session_members", filter: `session_id=eq.${session.id}` },
        () => router.refresh(),
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "group_session_items", filter: `session_id=eq.${session.id}` },
        () => router.refresh(),
      )
      .subscribe((status) => {
        if (status === "SUBSCRIBED") setLiveState("live");
        else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") setLiveState("polling");
      });

    const poll = setInterval(() => router.refresh(), 30_000);
    return () => {
      clearInterval(poll);
      supabase.removeChannel(channel);
    };
  }, [router, session.id]);

  const isExpired = Date.parse(session.expiresAt) <= serverNowMs;
  const canEditBag = session.status === "open" && !isExpired;
  const summary = useMemo(() => summarizeGroupBag(items, menu), [items, menu]);

  const { pagedMenu, totalMenuPages, totalVisible } = useMemo(() => {
    const q = deferredSearch.trim().toLowerCase();
    const filtered = menu.items.filter(
      (d) =>
        d.isAvailable &&
        (categoryId === "all" || d.categoryId === categoryId) &&
        (!q || d.name.toLowerCase().includes(q) || (d.description ?? "").toLowerCase().includes(q)),
    );
    const totalPages = Math.max(1, Math.ceil(filtered.length / MENU_PAGE_SIZE));
    const clampedPage = Math.min(menuPage, totalPages);
    const slice = filtered.slice((clampedPage - 1) * MENU_PAGE_SIZE, clampedPage * MENU_PAGE_SIZE);
    return { pagedMenu: slice, totalMenuPages: totalPages, totalVisible: filtered.length };
  }, [menu.items, categoryId, deferredSearch, menuPage]);

  async function copyInvite() {
    const url = typeof window !== "undefined" ? `${window.location.origin}/group/${session.code}` : `/group/${session.code}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Share code pill remains visible.
    }
  }

  async function handleAddDish(dish: MenuItem, chosenOptions: string[], note: string) {
    if (addingDishId || !canEditBag) return;
    setActionError(null);

    if (typeof navigator !== "undefined" && navigator.onLine === false) {
      setActionError("You're offline. Reconnect to add items.");
      return;
    }

    setAddingDishId(dish.id);
    try {
      const res = await addGroupItem({
        sessionId: session.id,
        menuItemId: dish.id,
        quantity: 1,
        optionIds: chosenOptions,
        note: note || undefined,
      });
      setAddingDishId(null);
      if (!res.ok) {
        setActionError(res.error);
        return;
      }
      setExpandedItemId(null);
      setOptionIds([]);
      setItemNote("");
    } catch {
      setAddingDishId(null);
      setActionError("Network error adding item. Please retry.");
    }
  }

  async function handleQty(itemId: string, quantity: number) {
    setActionError(null);
    if (typeof navigator !== "undefined" && navigator.onLine === false) {
      setActionError("You're offline. Reconnect to update items.");
      return;
    }
    try {
      const res = await updateGroupItemQuantity({ itemId, quantity });
      if (!res.ok) setActionError(res.error);
    } catch {
      setActionError("Network error updating item. Please try again.");
    }
  }

  async function handleStatus(status: "open" | "locked" | "cancelled" | "checked_out") {
    if (statusBusy) return;
    setActionError(null);
    setStatusBusy(true);
    try {
      const res = await setGroupSessionStatus({ sessionId: session.id, status });
      setStatusBusy(false);
      setConfirmCancel(false);
      if (!res.ok) setActionError(res.error);
    } catch {
      setStatusBusy(false);
      setActionError("Network error updating room status.");
    }
  }

  async function handleHostCheckout(replace = false) {
    if (!isHost || summary.cartLines.length === 0) return;
    const restaurant = {
      id: menu.restaurant.id,
      slug: menu.restaurant.slug,
      name: menu.restaurant.name,
      currency: menu.restaurant.currency,
    };

    const ok = cart.addMany(restaurant, summary.cartLines, { replace });
    if (!ok) {
      setCheckoutConflict(true);
      return;
    }
    setCheckoutConflict(false);
    // Mark checked_out non-blockingly, then navigate to checkout.
    await setGroupSessionStatus({ sessionId: session.id, status: "checked_out" }).catch(() => {});
    router.push("/checkout");
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Room header */}
      <section className="rounded-3xl bg-surface p-6 shadow-sm ring-1 ring-line">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-fill px-3 py-1 text-xs font-semibold text-fg-muted">
                <span
                  aria-hidden
                  className={clsx(
                    "size-2 rounded-full",
                    liveState === "live" ? "bg-emerald-500" : liveState === "connecting" ? "bg-brand-400 animate-pulse" : "bg-amber-500",
                  )}
                />
                {liveState === "live" ? "Live sync" : liveState === "connecting" ? "Connecting…" : "Polling"}
              </span>

              <span
                className={clsx(
                  "rounded-full px-3 py-1 text-xs font-bold uppercase",
                  session.status === "open" && !isExpired
                    ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                    : session.status === "locked"
                      ? "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                      : "bg-fill text-fg-muted",
                )}
              >
                {isExpired ? "Expired" : session.status.replace("_", " ")}
              </span>

              <span className="rounded-full bg-accent-soft px-3 py-1 font-mono text-xs font-bold text-accent">
                Code: {session.code}
              </span>
            </div>

            <h1 className="mt-3 font-display text-2xl font-bold text-fg sm:text-3xl">{session.title}</h1>
            <p className="mt-1 text-sm text-fg-muted">
              Ordering from{" "}
              <Link href={`/restaurants/${menu.restaurant.slug}`} className="font-semibold text-accent hover:underline">
                {menu.restaurant.name}
              </Link>{" "}
              · {members.length} {members.length === 1 ? "person" : "people"} joined
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={copyInvite}
              className="inline-flex h-10 items-center gap-2 rounded-full bg-brand-500 px-4 text-xs font-bold text-white shadow-xs transition hover:brightness-105"
            >
              {copied ? "Invite link copied ✓" : "Copy invite link"}
            </button>
            <button
              type="button"
              disabled={refreshing}
              onClick={() => startRefresh(() => router.refresh())}
              className="h-10 rounded-full bg-fill px-3.5 text-xs font-semibold text-fg transition hover:bg-hover disabled:opacity-55"
            >
              {refreshing ? "Syncing…" : "Refresh"}
            </button>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-line pt-4">
          <span className="text-xs font-semibold text-fg-subtle">In this room:</span>
          {members.map((m) => (
            <span
              key={m.userId}
              className={clsx(
                "rounded-full px-3 py-1 text-xs font-semibold",
                m.userId === session.hostUserId
                  ? "bg-plum-500 text-white"
                  : m.userId === currentUserId
                    ? "bg-accent-soft text-accent"
                    : "bg-fill text-fg-muted",
              )}
            >
              {m.displayName}
              {m.userId === session.hostUserId ? " (Host)" : m.userId === currentUserId ? " (You)" : ""}
            </span>
          ))}
        </div>
      </section>

      <FormMessage>{actionError ?? undefined}</FormMessage>

      <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr] lg:items-start">
        {/* Left: Collaborative menu picker */}
        <section className="flex flex-col gap-4 rounded-3xl bg-surface p-6 shadow-sm ring-1 ring-line">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-xl font-bold text-fg">Add to group bag</h2>
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setMenuPage(1);
              }}
              placeholder="Search dishes…"
              className="h-10 w-full rounded-full border border-line-strong bg-canvas px-4 text-sm text-fg outline-none focus:border-plum-500 sm:w-56"
            />
          </div>

          <div className="flex gap-2 overflow-x-auto pb-1">
            {[{ id: "all", name: "All" }, ...menu.categories].map((c) => {
              const active = categoryId === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => {
                    setCategoryId(c.id);
                    setMenuPage(1);
                  }}
                  className={clsx(
                    "shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition",
                    active ? "bg-plum-500 text-white" : "bg-fill text-fg-muted hover:text-fg",
                  )}
                >
                  {c.name}
                </button>
              );
            })}
          </div>

          {pagedMenu.length === 0 ? (
            <p className="py-12 text-center text-sm text-fg-subtle">No available dishes match that filter.</p>
          ) : (
            <ul className="divide-y divide-line">
              {pagedMenu.map((dish) => {
                const isCustomizing = expandedItemId === dish.id;
                const busy = addingDishId === dish.id;
                return (
                  <li key={dish.id} className="flex flex-col gap-3 py-3.5">
                    <div className="flex items-center gap-3.5">
                      <div className="relative size-14 shrink-0 overflow-hidden rounded-2xl bg-fill">
                        {dish.imageUrl && (
                          <DishImage src={dish.imageUrl} alt={dish.name} fill sizes="56px" className="object-cover" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-semibold text-fg">{dish.name}</p>
                        <p className="text-xs font-bold text-accent tabular-nums">
                          {formatMoney(dish.priceKobo, menu.restaurant.currency)}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        {dish.options.length > 0 && canEditBag && (
                          <button
                            type="button"
                            onClick={() => {
                              setExpandedItemId(isCustomizing ? null : dish.id);
                              setOptionIds([]);
                              setItemNote("");
                            }}
                            className="rounded-full bg-fill px-3 py-1.5 text-xs font-semibold text-fg-muted hover:bg-hover hover:text-fg"
                          >
                            {isCustomizing ? "Close" : "Options"}
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={!canEditBag || Boolean(addingDishId)}
                          onClick={() => handleAddDish(dish, isCustomizing ? optionIds : [], isCustomizing ? itemNote : "")}
                          className="rounded-full bg-accent-soft px-3.5 py-1.5 text-xs font-bold text-accent transition hover:brightness-95 disabled:opacity-45"
                        >
                          {busy ? "Adding…" : "+ Add"}
                        </button>
                      </div>
                    </div>

                    {isCustomizing && canEditBag && (
                      <div className="rounded-2xl bg-canvas p-3.5 text-xs">
                        <p className="mb-2 font-bold text-fg-muted">Add-ons</p>
                        <div className="flex flex-wrap gap-2">
                          {dish.options.map((opt) => {
                            const checked = optionIds.includes(opt.id);
                            return (
                              <label
                                key={opt.id}
                                className={clsx(
                                  "inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1 transition",
                                  checked
                                    ? "border-plum-500 bg-accent-soft font-semibold text-accent"
                                    : "border-line bg-surface text-fg-muted",
                                )}
                              >
                                <input
                                  type="checkbox"
                                  className="sr-only"
                                  checked={checked}
                                  onChange={(e) =>
                                    setOptionIds((prev) =>
                                      e.target.checked ? [...prev, opt.id] : prev.filter((id) => id !== opt.id),
                                    )
                                  }
                                />
                                <span>{opt.name}</span>
                                <span className="tabular-nums">+{formatMoney(opt.priceKobo, menu.restaurant.currency)}</span>
                              </label>
                            );
                          })}
                        </div>
                        <input
                          type="text"
                          maxLength={120}
                          value={itemNote}
                          onChange={(e) => setItemNote(e.target.value)}
                          placeholder="Optional note (e.g. extra spicy)…"
                          className="mt-2.5 h-9 w-full rounded-xl border border-line-strong bg-surface px-3 text-xs text-fg outline-none focus:border-plum-500"
                        />
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}

          <Pagination
            page={Math.min(menuPage, totalMenuPages)}
            totalPages={totalMenuPages}
            totalItems={totalVisible}
            pageSize={MENU_PAGE_SIZE}
            itemLabel="dish"
            hideWhenSinglePage
            onPageChange={setMenuPage}
          />
        </section>

        {/* Right: Shared bag grouped by participant */}
        <aside className="flex flex-col gap-4 rounded-3xl bg-surface p-6 shadow-sm ring-1 ring-line lg:sticky lg:top-24">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="font-display text-xl font-bold text-fg">Shared bag</h2>
            <span className="text-xs font-semibold text-fg-subtle tabular-nums">
              {summary.totalItems} {summary.totalItems === 1 ? "item" : "items"}
            </span>
          </div>

          {summary.unavailableCount > 0 && (
            <p className="rounded-2xl bg-amber-50 p-3 text-xs font-medium text-amber-900 dark:bg-amber-950/40 dark:text-amber-100">
              {summary.unavailableCount} {summary.unavailableCount === 1 ? "item is" : "items are"} sold out and excluded from totals.
            </p>
          )}

          {summary.byMember.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-line-strong p-8 text-center text-sm text-fg-subtle">
              Nothing in the group bag yet. Pick dishes from the menu to start!
            </p>
          ) : (
            <div className="flex flex-col gap-4">
              {summary.byMember.map((member) => {
                const isMine = member.userId === currentUserId;
                return (
                  <div key={member.userId} className="rounded-2xl bg-canvas p-4 ring-1 ring-line">
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-fg">
                        {member.memberName}
                        {isMine ? " (You)" : ""}
                      </span>
                      <span className="text-xs font-bold text-accent tabular-nums">
                        {formatMoney(member.subtotalKobo, menu.restaurant.currency)}
                      </span>
                    </div>

                    <ul className="flex flex-col gap-2.5">
                      {member.items.map((item) => {
                        const canMutateRow = isHost || (isMine && canEditBag);
                        return (
                          <li key={item.id} className={clsx("flex items-start justify-between gap-2 text-xs", !item.available && "opacity-55")}>
                            <div className="min-w-0 flex-1">
                              <p className="font-semibold text-fg">
                                {item.quantity}× {item.dishName}
                                {!item.available && " (Sold out)"}
                              </p>
                              {item.options.length > 0 && (
                                <p className="text-[11px] text-fg-subtle">
                                  + {item.options.map((o) => o.name).join(", ")}
                                </p>
                              )}
                              {item.note && <p className="text-[11px] italic text-fg-muted">“{item.note}”</p>}
                            </div>

                            {canMutateRow && (
                              <div className="flex shrink-0 items-center gap-1">
                                <button
                                  type="button"
                                  aria-label={`Decrease ${item.dishName}`}
                                  onClick={() => handleQty(item.id, item.quantity - 1)}
                                  className="grid size-6 place-items-center rounded-full bg-surface text-fg-muted ring-1 ring-line hover:bg-hover"
                                >
                                  −
                                </button>
                                <button
                                  type="button"
                                  aria-label={`Increase ${item.dishName}`}
                                  onClick={() => handleQty(item.id, item.quantity + 1)}
                                  className="grid size-6 place-items-center rounded-full bg-surface text-fg-muted ring-1 ring-line hover:bg-hover"
                                >
                                  +
                                </button>
                              </div>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                );
              })}
            </div>
          )}

          <div className="border-t border-line pt-4">
            <div className="flex items-baseline justify-between font-display text-lg font-bold text-fg">
              <span>Group subtotal</span>
              <span className="tabular-nums">{formatMoney(summary.totalKobo, menu.restaurant.currency)}</span>
            </div>

            {isHost ? (
              <div className="mt-4 flex flex-col gap-2.5">
                {checkoutConflict ? (
                  <div className="rounded-2xl bg-amber-50 p-3.5 text-xs text-amber-950 dark:bg-amber-950/40 dark:text-amber-100">
                    <p className="font-semibold">
                      Your personal cart has items from {hostCart.restaurant?.name ?? "another kitchen"}. Replace with this group order?
                    </p>
                    <div className="mt-2.5 flex gap-2">
                      <Button type="button" className="h-9 flex-1 text-xs" onClick={() => handleHostCheckout(true)}>
                        Replace &amp; checkout →
                      </Button>
                      <Button type="button" variant="secondary" className="h-9 px-3 text-xs" onClick={() => setCheckoutConflict(false)}>
                        Cancel
                      </Button>
                    </div>
                  </div>
                ) : (
                  <Button
                    type="button"
                    disabled={summary.cartLines.length === 0 || session.status === "cancelled"}
                    onClick={() => handleHostCheckout(false)}
                  >
                    Checkout group order · {formatMoney(summary.totalKobo, menu.restaurant.currency)} →
                  </Button>
                )}

                {session.status !== "cancelled" && session.status !== "checked_out" && (
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <button
                      type="button"
                      disabled={statusBusy}
                      onClick={() => handleStatus(session.status === "open" ? "locked" : "open")}
                      className="text-xs font-semibold text-accent hover:underline"
                    >
                      {session.status === "open" ? "Lock bag before checkout" : "Reopen bag"}
                    </button>

                    {confirmCancel ? (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={statusBusy}
                          onClick={() => handleStatus("cancelled")}
                          className="rounded-lg bg-red-600 px-2.5 py-1 text-xs font-semibold text-white"
                        >
                          Confirm cancel
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmCancel(false)}
                          className="text-xs text-fg-muted hover:underline"
                        >
                          Keep
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={statusBusy}
                        onClick={() => setConfirmCancel(true)}
                        className="text-xs font-semibold text-red-600 hover:underline dark:text-red-400"
                      >
                        Cancel group
                      </button>
                    )}
                  </div>
                )}
              </div>
            ) : (
              <p className="mt-3 text-xs text-fg-subtle">
                {session.status === "checked_out"
                  ? "Your host has moved this group order to checkout."
                  : session.status === "locked"
                    ? "The host locked this bag and is reviewing checkout."
                    : "When everyone is ready, the host checks out the full bag."}
              </p>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}

