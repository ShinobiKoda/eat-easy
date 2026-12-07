"use client";

import { clsx } from "clsx";
import { AnimatePresence, motion } from "motion/react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { DishImage } from "@/components/ui/dish-image";
import type { SearchKind, SearchResponse } from "@/features/search/search-catalog";
import { formatMoney } from "@/lib/money";
import { icons } from "./icons";

const RECENT_KEY = "eat-easy:recent-searches:v1";
const MAX_RECENT = 6;
const SEARCH_TIMEOUT_MS = 8_000;
const PAGE_SIZE = 8;

type HitTarget = {
  id: string;
  href: string;
};

function readRecentSearches(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(RECENT_KEY);
    const parsed = raw ? (JSON.parse(raw) as unknown) : [];
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((v): v is string => typeof v === "string" && v.trim().length > 0).slice(0, MAX_RECENT);
  } catch {
    return [];
  }
}

function writeRecentSearches(entries: string[]) {
  try {
    localStorage.setItem(RECENT_KEY, JSON.stringify(entries.slice(0, MAX_RECENT)));
  } catch {
    // Ignore storage failures in restricted browsers.
  }
}

export function CommandSearch() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [kind, setKind] = useState<SearchKind>("all");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<SearchResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [offline, setOffline] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [recent, setRecent] = useState<string[]>([]);
  const [retryToken, setRetryToken] = useState(0);

  const inputRef = useRef<HTMLInputElement>(null);
  const activeItemRef = useRef<HTMLButtonElement>(null);

  const openModal = useCallback(() => {
    setRecent(readRecentSearches());
    setOffline(typeof navigator !== "undefined" ? navigator.onLine === false : false);
    setOpen(true);
  }, []);

  const closeModal = useCallback(() => {
    setOpen(false);
  }, []);

  // Global Cmd/Ctrl + K shortcut.
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (open) closeModal();
        else openModal();
      } else if (e.key === "Escape" && open) {
        e.preventDefault();
        closeModal();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, openModal, closeModal]);

  // Track online/offline state while modal is open.
  useEffect(() => {
    if (!open) return;
    const goOnline = () => {
      setOffline(false);
      setRetryToken((n) => n + 1);
    };
    const goOffline = () => setOffline(true);
    window.addEventListener("online", goOnline);
    window.addEventListener("offline", goOffline);
    return () => {
      window.removeEventListener("online", goOnline);
      window.removeEventListener("offline", goOffline);
    };
  }, [open]);

  // Focus input when opening.
  useEffect(() => {
    if (!open) return;
    const id = requestAnimationFrame(() => inputRef.current?.focus());
    return () => cancelAnimationFrame(id);
  }, [open]);

  // Debounced, abortable search fetch with timeout & error handling.
  useEffect(() => {
    if (!open) return;

    if (typeof navigator !== "undefined" && navigator.onLine === false) {
      return;
    }

    const controller = new AbortController();
    const trimmed = query.trim().slice(0, 80);
    const delay = trimmed === "" && page === 1 ? 0 : 200;

    const debounceTimer = setTimeout(async () => {
      setLoading(true);
      setError(null);

      const timeoutId = setTimeout(() => controller.abort(new Error("timeout")), SEARCH_TIMEOUT_MS);

      try {
        const params = new URLSearchParams({
          q: trimmed,
          type: kind,
          page: String(page),
          pageSize: String(PAGE_SIZE),
        });
        const res = await fetch(`/api/search?${params.toString()}`, {
          signal: controller.signal,
          headers: { Accept: "application/json" },
        });

        if (!res.ok) {
          let msg = "Search couldn't load right now. Please try again.";
          try {
            const body = (await res.json()) as { error?: string };
            if (body.error) msg = body.error;
          } catch {
            // Keep generic fallback.
          }
          setError(msg);
          setLoading(false);
          return;
        }

        const payload = (await res.json()) as SearchResponse;
        setData(payload);
        setActiveIndex(0);
        setLoading(false);
      } catch (err) {
        if (controller.signal.aborted) {
          if (controller.signal.reason instanceof Error && controller.signal.reason.message === "timeout") {
            setError("Search timed out. Check your connection and retry.");
            setLoading(false);
          }
          return;
        }
        console.error("[command-search] fetch failed", err);
        setError(
          typeof navigator !== "undefined" && navigator.onLine === false
            ? "You're offline. Reconnect and retry."
            : "Network error while searching. Please retry.",
        );
        setLoading(false);
      } finally {
        clearTimeout(timeoutId);
      }
    }, delay);

    return () => {
      clearTimeout(debounceTimer);
      controller.abort();
    };
  }, [open, query, kind, page, retryToken]);

  const targets = useMemo<HitTarget[]>(() => {
    if (!data) return [];
    const list: HitTarget[] = [];
    for (const r of data.restaurants) {
      list.push({ id: `r:${r.id}`, href: `/restaurants/${r.slug}` });
    }
    for (const d of data.dishes) {
      list.push({ id: `d:${d.id}`, href: `/restaurants/${d.restaurant.slug}/${d.slug}` });
    }
    return list;
  }, [data]);

  useEffect(() => {
    activeItemRef.current?.scrollIntoView({ block: "nearest" });
  }, [activeIndex]);

  function rememberQuery(raw: string) {
    const clean = raw.trim();
    if (!clean) return;
    const next = [clean, ...recent.filter((r) => r.toLowerCase() !== clean.toLowerCase())].slice(0, MAX_RECENT);
    setRecent(next);
    writeRecentSearches(next);
  }

  function navigateTo(href: string) {
    rememberQuery(query);
    closeModal();
    router.push(href);
  }

  function handleInputKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (targets.length === 0) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((i) => (i + 1) % targets.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((i) => (i - 1 + targets.length) % targets.length);
    } else if (e.key === "Enter") {
      const target = targets[activeIndex];
      if (target) {
        e.preventDefault();
        navigateTo(target.href);
      }
    }
  }

  function triggerRetry() {
    setOffline(typeof navigator !== "undefined" ? navigator.onLine === false : false);
    setRetryToken((n) => n + 1);
  }

  const restaurantOffset = data?.restaurants.length ?? 0;

  return (
    <>
      {/* Desktop search pill */}
      <button
        type="button"
        onClick={openModal}
        aria-label="Search dishes and restaurants (⌘K)"
        className="hidden h-10 items-center gap-2.5 rounded-full bg-surface px-3.5 text-sm text-fg-subtle shadow-xs ring-1 ring-line transition hover:bg-hover hover:text-fg sm:inline-flex"
      >
        <icons.search className="size-4 shrink-0" />
        <span className="max-w-36 truncate lg:max-w-48">Search food…</span>
        <kbd className="hidden rounded-md bg-fill px-1.5 py-0.5 font-sans text-[11px] font-bold text-fg-muted lg:inline-block">
          ⌘K
        </kbd>
      </button>

      {/* Mobile compact icon button */}
      <button
        type="button"
        onClick={openModal}
        aria-label="Search dishes and restaurants"
        className="grid size-11 shrink-0 place-items-center rounded-full bg-surface text-fg shadow-sm ring-1 ring-line transition hover:bg-hover sm:hidden"
      >
        <icons.search className="size-5" />
      </button>

      <AnimatePresence>
        {open && (
          <div className="fixed inset-0 z-50 flex items-start justify-center p-4 pt-[8vh] sm:p-6 sm:pt-[10vh]">
            <motion.div
              aria-hidden
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={closeModal}
              className="fixed inset-0 bg-ink-900/55 backdrop-blur-xs"
            />

            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="Search Eat Easy"
              initial={{ opacity: 0, scale: 0.97, y: -8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: -8 }}
              transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
              className="relative z-10 flex max-h-[80dvh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl bg-surface shadow-2xl ring-1 ring-line"
            >
              {/* Search header */}
              <div className="flex items-center gap-3 border-b border-line px-5 py-3.5">
                <icons.search className="size-5 shrink-0 text-fg-subtle" />
                <input
                  ref={inputRef}
                  type="search"
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setPage(1);
                  }}
                  onKeyDown={handleInputKeyDown}
                  placeholder="Search dishes, kitchens, cuisines, or ingredients…"
                  className="h-9 flex-1 bg-transparent text-base text-fg outline-none placeholder:text-fg-subtle"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => {
                      setQuery("");
                      setPage(1);
                      inputRef.current?.focus();
                    }}
                    className="rounded-lg px-2 py-1 text-xs font-semibold text-fg-subtle hover:bg-hover hover:text-fg"
                  >
                    Clear
                  </button>
                )}
                <button
                  type="button"
                  onClick={closeModal}
                  aria-label="Close search"
                  className="grid size-8 place-items-center rounded-xl text-fg-subtle hover:bg-hover hover:text-fg"
                >
                  <icons.close className="size-4" />
                </button>
              </div>

              {/* Type filters + recent chips */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-canvas/50 px-5 py-2.5">
                <div className="flex items-center gap-1.5" role="tablist" aria-label="Result type">
                  {(
                    [
                      { id: "all", label: "All" },
                      { id: "dishes", label: "Dishes" },
                      { id: "restaurants", label: "Kitchens" },
                    ] as const
                  ).map((tab) => {
                    const selected = kind === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        role="tab"
                        aria-selected={selected}
                        onClick={() => {
                          setKind(tab.id);
                          setPage(1);
                        }}
                        className={clsx(
                          "rounded-full px-3 py-1 text-xs font-semibold transition",
                          selected ? "bg-plum-500 text-white" : "bg-surface text-fg-muted ring-1 ring-line hover:text-fg",
                        )}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </div>

                {recent.length > 0 && !query.trim() && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[11px] font-semibold text-fg-subtle">Recent:</span>
                    {recent.slice(0, 3).map((term) => (
                      <button
                        key={term}
                        type="button"
                        onClick={() => {
                          setQuery(term);
                          setPage(1);
                        }}
                        className="rounded-full bg-fill px-2.5 py-0.5 text-xs font-medium text-fg-muted transition hover:bg-hover hover:text-fg"
                      >
                        {term}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Results body */}
              <div className="flex-1 overflow-y-auto p-4">
                {offline ? (
                  <div className="flex flex-col items-center gap-3 rounded-2xl bg-amber-50 p-6 text-center text-sm text-amber-900 dark:bg-amber-950/40 dark:text-amber-100">
                    <p className="font-semibold">You&apos;re currently offline</p>
                    <p className="text-xs opacity-80">Reconnect to the internet to search live menus.</p>
                    <button
                      type="button"
                      onClick={triggerRetry}
                      className="rounded-full bg-amber-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-amber-700"
                    >
                      Retry
                    </button>
                  </div>
                ) : error ? (
                  <div className="flex flex-col items-center gap-3 rounded-2xl bg-red-50 p-6 text-center text-sm text-red-700 dark:bg-red-950/40 dark:text-red-200">
                    <p className="font-semibold">{error}</p>
                    <button
                      type="button"
                      onClick={triggerRetry}
                      className="rounded-full bg-red-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-red-700"
                    >
                      Try again
                    </button>
                  </div>
                ) : loading && !data ? (
                  <div className="flex flex-col gap-2.5 p-2" role="status" aria-label="Searching">
                    {[0, 1, 2, 3].map((i) => (
                      <div key={i} className="h-14 animate-pulse rounded-2xl bg-fill" />
                    ))}
                  </div>
                ) : data && data.restaurants.length === 0 && data.dishes.length === 0 ? (
                  <div className="py-12 text-center">
                    <p className="font-display text-base font-bold text-fg">
                      No matches for &ldquo;{query.trim()}&rdquo;
                    </p>
                    <p className="mt-1 text-sm text-fg-subtle">
                      Try another dish name, ingredient, cuisine, or switch filters.
                    </p>
                  </div>
                ) : (
                  <div className={clsx("flex flex-col gap-5", loading && "opacity-70 transition-opacity")}>
                    {data && data.restaurants.length > 0 && (
                      <section>
                        <div className="mb-2 flex items-center justify-between px-2">
                          <h3 className="text-[11px] font-bold tracking-[0.12em] text-fg-subtle uppercase">
                            Kitchens ({data.totalRestaurants})
                          </h3>
                        </div>
                        <ul className="grid gap-2 sm:grid-cols-2">
                          {data.restaurants.map((r, idx) => {
                            const selected = activeIndex === idx;
                            return (
                              <li key={r.id}>
                                <button
                                  ref={selected ? activeItemRef : undefined}
                                  type="button"
                                  onMouseEnter={() => setActiveIndex(idx)}
                                  onClick={() => navigateTo(`/restaurants/${r.slug}`)}
                                  className={clsx(
                                    "flex w-full items-center gap-3 rounded-2xl p-2.5 text-left transition",
                                    selected ? "bg-accent-soft ring-1 ring-plum-300" : "hover:bg-hover",
                                  )}
                                >
                                  <div className="relative size-11 shrink-0 overflow-hidden rounded-xl bg-fill">
                                    {r.imageUrl && (
                                      <DishImage src={r.imageUrl} alt="" fill sizes="44px" className="object-cover" />
                                    )}
                                  </div>
                                  <div className="min-w-0 flex-1">
                                    <p className="truncate text-sm font-bold text-fg">{r.name}</p>
                                    <p className="truncate text-xs text-fg-subtle">
                                      {r.cuisines.length > 0 ? r.cuisines.join(" · ") : r.address}
                                    </p>
                                  </div>
                                </button>
                              </li>
                            );
                          })}
                        </ul>
                      </section>
                    )}

                    {data && data.dishes.length > 0 && (
                      <section>
                        <div className="mb-2 flex items-center justify-between px-2">
                          <h3 className="text-[11px] font-bold tracking-[0.12em] text-fg-subtle uppercase">
                            {query.trim() ? `Dishes (${data.totalDishes})` : `Popular dishes (${data.totalDishes})`}
                          </h3>
                          {data.totalDishPages > 1 && (
                            <span className="text-[11px] font-semibold text-fg-subtle tabular-nums">
                              Page {data.page} of {data.totalDishPages}
                            </span>
                          )}
                        </div>
                        <ul className="flex flex-col gap-1.5">
                          {data.dishes.map((dish, idx) => {
                            const targetIdx = restaurantOffset + idx;
                            const selected = activeIndex === targetIdx;
                            return (
                              <li key={dish.id}>
                                <button
                                  ref={selected ? activeItemRef : undefined}
                                  type="button"
                                  onMouseEnter={() => setActiveIndex(targetIdx)}
                                  onClick={() => navigateTo(`/restaurants/${dish.restaurant.slug}/${dish.slug}`)}
                                  className={clsx(
                                    "flex w-full items-center gap-3 rounded-2xl p-2.5 text-left transition",
                                    selected ? "bg-accent-soft ring-1 ring-plum-300" : "hover:bg-hover",
                                    !dish.isAvailable && "opacity-65",
                                  )}
                                >
                                  <div className="relative size-12 shrink-0 overflow-hidden rounded-xl bg-fill">
                                    {dish.imageUrl && (
                                      <DishImage src={dish.imageUrl} alt="" fill sizes="48px" className="object-cover" />
                                    )}
                                  </div>
                                  <div className="min-w-0 flex-1">
                                    <div className="flex items-center gap-2">
                                      <p className="truncate text-sm font-bold text-fg">{dish.name}</p>
                                      {!dish.isAvailable && (
                                        <span className="rounded-full bg-ink-900 px-2 py-0.5 text-[10px] font-semibold text-white">
                                          Sold out
                                        </span>
                                      )}
                                    </div>
                                    <p className="truncate text-xs text-fg-subtle">
                                      {dish.restaurant.name}
                                      {dish.matchReason ? ` · ${dish.matchReason}` : dish.cuisine ? ` · ${dish.cuisine}` : ""}
                                    </p>
                                  </div>
                                  <div className="shrink-0 text-right">
                                    <p className="text-sm font-bold text-accent tabular-nums">
                                      {formatMoney(dish.priceKobo, dish.restaurant.currency)}
                                    </p>
                                    <p className="text-[11px] text-fg-subtle">
                                      <span className="text-brand-400">★</span> {dish.rating.toFixed(1)}
                                    </p>
                                  </div>
                                </button>
                              </li>
                            );
                          })}
                        </ul>

                        {data.totalDishPages > 1 && (
                          <div className="mt-3 flex items-center justify-between border-t border-line px-1 pt-3">
                            <button
                              type="button"
                              disabled={data.page <= 1 || loading}
                              onClick={() => setPage((p) => Math.max(1, p - 1))}
                              className="rounded-full bg-surface px-3.5 py-1.5 text-xs font-semibold text-fg-muted ring-1 ring-line transition hover:bg-hover disabled:opacity-45"
                            >
                              ← Prev dishes
                            </button>
                            <span className="text-xs text-fg-subtle tabular-nums">
                              Page {data.page} of {data.totalDishPages}
                            </span>
                            <button
                              type="button"
                              disabled={data.page >= data.totalDishPages || loading}
                              onClick={() => setPage((p) => Math.min(data.totalDishPages, p + 1))}
                              className="rounded-full bg-surface px-3.5 py-1.5 text-xs font-semibold text-fg-muted ring-1 ring-line transition hover:bg-hover disabled:opacity-45"
                            >
                              Next dishes →
                            </button>
                          </div>
                        )}
                      </section>
                    )}
                  </div>
                )}
              </div>

              <footer className="hidden items-center justify-between border-t border-line bg-canvas/50 px-5 py-2.5 text-[11px] text-fg-subtle sm:flex">
                <span>Use ↑↓ to move · Enter to open · Esc to close</span>
                <span>Shortcut: ⌘K / Ctrl+K</span>
              </footer>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}

