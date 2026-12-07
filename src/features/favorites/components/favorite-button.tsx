"use client";

import { clsx } from "clsx";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  favoritesStore,
  useFavoritePending,
  useFavoritesAuth,
  useIsFavorite,
  type FavoriteKind,
} from "../store";

type Props = {
  kind: FavoriteKind;
  targetId: string;
  label: string;
  variant?: "overlay" | "inline";
  initialFavorited?: boolean;
  className?: string;
};

export function FavoriteButton({
  kind,
  targetId,
  label,
  variant = "overlay",
  initialFavorited,
  className,
}: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const active = useIsFavorite(kind, targetId, initialFavorited);
  const pending = useFavoritePending(kind, targetId);
  const { signedIn, loaded } = useFavoritesAuth();
  const [error, setError] = useState<string | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  function showError(message: string) {
    setError(message);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setError(null), 3500);
  }

  async function handleClick(e: React.MouseEvent<HTMLButtonElement>) {
    e.preventDefault();
    e.stopPropagation();

    if (loaded && !signedIn) {
      router.push(`/login?next=${encodeURIComponent(pathname || "/favorites")}`);
      return;
    }

    setError(null);
    const res = await favoritesStore.toggle(kind, targetId);
    if (!res.ok) {
      if (res.code === "unauthenticated") {
        router.push(`/login?next=${encodeURIComponent(pathname || "/favorites")}`);
        return;
      }
      showError(res.error);
    }
  }

  return (
    <div className={clsx("relative inline-flex items-center", className)}>
      <button
        type="button"
        disabled={pending}
        aria-pressed={active}
        aria-label={active ? `Remove ${label} from favorites` : `Save ${label} to favorites`}
        title={active ? "Remove from favorites" : "Save to favorites"}
        onClick={handleClick}
        className={clsx(
          "grid place-items-center rounded-full transition active:scale-90 disabled:opacity-60",
          variant === "overlay"
            ? clsx(
                "size-9 shadow-sm backdrop-blur-md",
                active
                  ? "bg-white text-red-500 ring-1 ring-red-200 dark:bg-ink-900/90 dark:ring-red-500/40"
                  : "bg-ink-900/55 text-white ring-1 ring-white/25 hover:bg-ink-900/75",
              )
            : clsx(
                "size-10 ring-1 transition",
                active
                  ? "bg-red-50 text-red-600 ring-red-200 dark:bg-red-950/50 dark:text-red-400 dark:ring-red-800"
                  : "bg-surface text-fg-muted ring-line hover:bg-hover hover:text-fg",
              ),
        )}
      >
        <svg
          viewBox="0 0 24 24"
          className={clsx("size-5 transition-transform", active && "scale-105")}
          fill={active ? "currentColor" : "none"}
          stroke="currentColor"
          strokeWidth={1.9}
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden
        >
          <path d="M12 20.4s-7-4.5-9.2-8.7A5.3 5.3 0 0 1 12 6.2a5.3 5.3 0 0 1 9.2 5.5C19 15.9 12 20.4 12 20.4Z" />
        </svg>
      </button>

      {error && (
        <span
          role="alert"
          className="pointer-events-none absolute top-full right-0 z-20 mt-1.5 w-48 rounded-xl bg-red-600 px-2.5 py-1.5 text-xs font-medium text-white shadow-lg"
        >
          {error}
        </span>
      )}
    </div>
  );
}

