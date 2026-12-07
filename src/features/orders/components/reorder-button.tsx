"use client";

import { clsx } from "clsx";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { cart, useCart } from "@/features/cart/store";
import { formatMoney } from "@/lib/money";
import { prepareReorder, type PrepareReorderResult } from "../actions";

const REORDER_TIMEOUT_MS = 12_000;

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("timeout")), ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      },
    );
  });
}

type PendingPlan = Extract<PrepareReorderResult, { ok: true }> & {
  needsReplace: boolean;
};

type Props = {
  orderId: string;
  guestToken?: string;
  label?: string;
  size?: "sm" | "md";
  className?: string;
};

export function ReorderButton({
  orderId,
  guestToken,
  label = "Order again",
  size = "sm",
  className,
}: Props) {
  const router = useRouter();
  const currentCart = useCart();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [plan, setPlan] = useState<PendingPlan | null>(null);

  function commitAndGo(prepared: Extract<PrepareReorderResult, { ok: true }>, replace: boolean) {
    const added = cart.addMany(prepared.restaurant, prepared.lines, { replace });
    if (!added) {
      setPlan({ ...prepared, needsReplace: true });
      return;
    }
    setPlan(null);
    router.push("/checkout");
  }

  async function handleReorder() {
    if (busy) return;
    setError(null);

    if (typeof navigator !== "undefined" && navigator.onLine === false) {
      setError("You're offline. Reconnect to check menu availability.");
      return;
    }

    setBusy(true);
    try {
      const res = await withTimeout(prepareReorder(orderId, guestToken), REORDER_TIMEOUT_MS);
      setBusy(false);

      if (!res.ok) {
        if (res.code === "unauthenticated") {
          router.push(`/login?next=${encodeURIComponent("/orders")}`);
          return;
        }
        setError(res.error);
        return;
      }

      const needsReplace = Boolean(
        currentCart.restaurant &&
          currentCart.restaurant.id !== res.restaurant.id &&
          currentCart.lines.length > 0,
      );

      const hasWarnings =
        res.unavailableItems.length > 0 || res.droppedOptions.length > 0 || res.priceChanged;

      if (!needsReplace && !hasWarnings) {
        commitAndGo(res, false);
        return;
      }

      setPlan({ ...res, needsReplace });
    } catch (err) {
      setBusy(false);
      const isTimeout = err instanceof Error && err.message === "timeout";
      setError(
        isTimeout
          ? "Checking the menu timed out. Please try again."
          : typeof navigator !== "undefined" && navigator.onLine === false
            ? "You're offline. Reconnect and try again."
            : "Network error while preparing your reorder. Please try again.",
      );
    }
  }

  return (
    <div className={clsx("flex flex-col items-end gap-2", className)}>
      {!plan && (
        <button
          type="button"
          disabled={busy}
          onClick={handleReorder}
          className={clsx(
            "inline-flex shrink-0 items-center justify-center gap-1.5 rounded-full font-semibold transition disabled:opacity-55",
            size === "sm"
              ? "h-9 bg-accent-soft px-3.5 text-xs text-accent hover:brightness-95"
              : "h-11 bg-gradient-to-r from-brand-400 to-brand-500 px-5 text-sm text-white shadow-sm hover:brightness-105",
          )}
        >
          {busy ? "Checking menu…" : label}
        </button>
      )}

      {error && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-end gap-2 rounded-2xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-800 dark:bg-red-950/40 dark:text-red-200"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={handleReorder}
            className="font-bold underline underline-offset-2"
          >
            Retry
          </button>
        </div>
      )}

      {plan && (
        <div
          role="region"
          aria-label="Review reorder changes"
          className="w-full max-w-md rounded-2xl border border-amber-300 bg-amber-50 p-4 text-left text-xs text-amber-950 shadow-sm dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-100"
        >
          <p className="font-bold text-sm">
            {plan.needsReplace
              ? `Replace your ${currentCart.restaurant?.name ?? "current"} cart with ${plan.restaurant.name}?`
              : "Quick heads-up before we add this order"}
          </p>

          {plan.unavailableItems.length > 0 && (
            <p className="mt-1.5">
              <span className="font-semibold">Unavailable &amp; skipped:</span>{" "}
              {plan.unavailableItems.map((i) => i.name).join(", ")}
            </p>
          )}

          {plan.droppedOptions.length > 0 && (
            <p className="mt-1">
              <span className="font-semibold">Add-ons removed:</span>{" "}
              {plan.droppedOptions.map((o) => `${o.optionName} (${o.itemName})`).join(", ")}
            </p>
          )}

          {plan.priceChanged && (
            <p className="mt-1">
              Menu prices changed since last time: new items subtotal{" "}
              <span className="font-bold tabular-nums">
                {formatMoney(plan.newSubtotalKobo, plan.restaurant.currency)}
              </span>{" "}
              (was{" "}
              <span className="tabular-nums">
                {formatMoney(plan.oldSubtotalKobo, plan.restaurant.currency)}
              </span>
              ).
            </p>
          )}

          <div className="mt-3 flex flex-wrap gap-2">
            <Button
              type="button"
              className="h-9 px-3.5 text-xs"
              onClick={() => commitAndGo(plan, plan.needsReplace)}
            >
              {plan.needsReplace ? "Replace cart & checkout →" : "Add & go to checkout →"}
            </Button>
            <Button
              type="button"
              variant="secondary"
              className="h-9 px-3 text-xs"
              onClick={() => setPlan(null)}
            >
              Cancel
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

