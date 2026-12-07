"use client";

import { clsx } from "clsx";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useOptimistic, useState, useTransition } from "react";
import { DishImage } from "@/components/ui/dish-image";
import { formatMoney } from "@/lib/money";
import { deleteMenuItem, setItemAvailability, setItemPrice } from "../actions";
import type { AdminMenuItem } from "../menu-types";
import { withActionTimeout } from "../menu-utils";

export function MenuItemRow({
  item,
  restaurantSlug,
  currency,
  onEdit,
}: {
  item: AdminMenuItem;
  restaurantSlug: string;
  currency: string;
  onEdit: (item: AdminMenuItem) => void;
}) {
  const router = useRouter();
  const [available, setAvailable] = useOptimistic(item.is_available);
  const [price, setPrice] = useState(String(item.price_kobo / 100));
  const [message, setMessage] = useState<{ tone: "ok" | "error"; text: string }>();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [pending, start] = useTransition();
  const [deleting, setDeleting] = useState(false);
  const dirty = Number(price) * 100 !== item.price_kobo;

  const checkOnline = () => {
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      setMessage({ tone: "error", text: "Offline" });
      return false;
    }
    return true;
  };

  const handleDelete = () => {
    if (!checkOnline()) return;
    setMessage(undefined);
    setDeleting(true);
    void (async () => {
      try {
        const res = await withActionTimeout(deleteMenuItem(item.id));
        if (!res.ok) {
          setMessage({ tone: "error", text: res.error });
          setDeleting(false);
          return;
        }
        router.refresh();
      } catch (err) {
        setMessage({ tone: "error", text: err instanceof Error ? err.message : "Delete failed" });
        setDeleting(false);
      }
    })();
  };

  return (
    <tr className={clsx("transition", !available && "opacity-65", deleting && "opacity-40")}>
      <td className="px-6 py-3.5">
        <div className="flex items-center gap-3">
          <div className="relative size-12 shrink-0 overflow-hidden rounded-xl bg-fill ring-1 ring-line">
            {item.image_url ? (
              <DishImage
                key={item.image_url}
                src={item.image_url}
                alt=""
                fill
                sizes="48px"
                className="object-cover"
              />
            ) : (
              <div className="flex size-full items-center justify-center text-[10px] font-semibold text-fg-subtle">
                No photo
              </div>
            )}
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <p className="font-semibold text-fg">{item.name}</p>
              <Link
                href={`/restaurants/${restaurantSlug}/${item.slug}`}
                title={`View ${item.name} on public menu`}
                className="text-xs text-fg-subtle transition hover:text-accent"
              >
                ↗
              </Link>
            </div>
            <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-fg-subtle">
              <span>{item.category_name ?? "Uncategorized"}</span>
              {item.cuisine && (
                <>
                  <span>·</span>
                  <span>{item.cuisine}</span>
                </>
              )}
              {item.options.length > 0 && (
                <>
                  <span>·</span>
                  <span className="rounded-full bg-fill px-2 py-0.5 text-[11px] font-medium text-fg-muted">
                    {item.options.length} {item.options.length === 1 ? "add-on" : "add-ons"}
                  </span>
                </>
              )}
            </div>
          </div>
        </div>
      </td>

      <td className="px-6 py-3.5">
        <form
          className="flex flex-wrap items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (!checkOnline()) return;
            const naira = Number(price);
            if (price.trim() === "" || !Number.isFinite(naira) || naira < 0) {
              setMessage({ tone: "error", text: "Invalid price" });
              return;
            }
            start(async () => {
              try {
                const res = await withActionTimeout(setItemPrice(item.id, naira));
                setMessage(res.error ? { tone: "error", text: res.error } : { tone: "ok", text: "Saved" });
                if (!res.error) router.refresh();
              } catch (err) {
                setMessage({ tone: "error", text: err instanceof Error ? err.message : "Network error" });
              }
            });
          }}
        >
          <label className="flex items-center gap-1 rounded-xl px-3 ring-1 ring-line-strong focus-within:ring-2 focus-within:ring-plum-300">
            <span className="text-fg-subtle">₦</span>
            <span className="sr-only">Price of {item.name} in naira</span>
            <input
              value={price}
              onChange={(e) => {
                setPrice(e.target.value);
                setMessage(undefined);
              }}
              inputMode="decimal"
              className="h-9 w-24 bg-transparent tabular-nums outline-none"
            />
          </label>
          {dirty && (
            <button
              type="submit"
              disabled={pending}
              className="rounded-lg bg-plum-500 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-60"
            >
              Save
            </button>
          )}
          {message && (
            <span className={clsx("text-xs font-medium", message.tone === "ok" ? "text-emerald-600" : "text-red-600")}>
              {message.text}
            </span>
          )}
        </form>
        {!dirty && <span className="sr-only">{formatMoney(item.price_kobo, currency)}</span>}
      </td>

      <td className="px-6 py-3.5">
        <label className="inline-flex cursor-pointer items-center gap-2 text-sm">
          <span className="text-xs font-medium text-fg-subtle">{available ? "Available" : "Sold out"}</span>
          <input
            type="checkbox"
            role="switch"
            aria-label={`Availability of ${item.name}`}
            checked={available}
            disabled={pending || deleting}
            onChange={(e) => {
              if (!checkOnline()) return;
              const next = e.target.checked;
              start(async () => {
                setAvailable(next);
                try {
                  const res = await withActionTimeout(setItemAvailability(item.id, next));
                  if (res.error) setMessage({ tone: "error", text: res.error });
                  else router.refresh();
                } catch (err) {
                  setMessage({ tone: "error", text: err instanceof Error ? err.message : "Network error" });
                }
              });
            }}
            className="peer sr-only"
          />
          <span
            aria-hidden
            className="relative h-6 w-11 rounded-full bg-line-strong transition peer-checked:bg-emerald-500 peer-focus-visible:ring-2 peer-focus-visible:ring-plum-300 after:absolute after:top-0.5 after:left-0.5 after:size-5 after:rounded-full after:bg-white after:transition peer-checked:after:translate-x-5"
          />
        </label>
      </td>

      <td className="px-6 py-3.5 text-right">
        <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
          <button
            type="button"
            disabled={deleting}
            onClick={() => onEdit(item)}
            className="rounded-xl px-3 py-1.5 text-xs font-semibold text-fg ring-1 ring-line transition hover:bg-fill disabled:opacity-50"
          >
            Edit
          </button>

          {confirmDelete ? (
            <div className="inline-flex items-center gap-1 rounded-xl bg-red-500/10 px-2 py-1 ring-1 ring-red-500/30">
              <button
                type="button"
                disabled={deleting}
                onClick={handleDelete}
                className="rounded-lg bg-red-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-60"
              >
                {deleting ? "Deleting…" : "Confirm"}
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={() => setConfirmDelete(false)}
                className="rounded-lg px-2 py-1 text-xs font-semibold text-fg-muted hover:bg-fill"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              disabled={deleting}
              onClick={() => setConfirmDelete(true)}
              className="rounded-xl px-3 py-1.5 text-xs font-semibold text-red-600 ring-1 ring-line transition hover:bg-red-500/10 disabled:opacity-50"
            >
              Delete
            </button>
          )}
        </div>
      </td>
    </tr>
  );
}
