"use client";

import { clsx } from "clsx";
import { DishImage } from "@/components/ui/dish-image";
import { useOptimistic, useState, useTransition } from "react";
import { formatMoney } from "@/lib/money";
import { setItemAvailability, setItemPrice } from "../actions";

export function MenuItemRow({
  item,
  currency,
}: {
  item: { id: string; name: string; price_kobo: number; is_available: boolean; image_url: string | null; category: string | null };
  currency: string;
}) {
  const [available, setAvailable] = useOptimistic(item.is_available);
  const [price, setPrice] = useState(String(item.price_kobo / 100));
  const [message, setMessage] = useState<{ tone: "ok" | "error"; text: string }>();
  const [pending, start] = useTransition();
  const dirty = Number(price) * 100 !== item.price_kobo;

  return (
    <tr className={clsx("transition", !available && "opacity-60")}>
      <td className="px-6 py-3">
        <div className="flex items-center gap-3">
          <div className="relative size-10 shrink-0 overflow-hidden rounded-xl bg-ink-100">
            {item.image_url && <DishImage src={item.image_url} alt="" fill sizes="40px" className="object-cover" />}
          </div>
          <div>
            <p className="font-semibold">{item.name}</p>
            <p className="text-xs text-ink-500">{item.category}</p>
          </div>
        </div>
      </td>
      <td className="px-6 py-3">
        <form
          className="flex items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            start(async () => {
              const res = await setItemPrice(item.id, Number(price));
              setMessage(res.error ? { tone: "error", text: res.error } : { tone: "ok", text: "Saved" });
            });
          }}
        >
          <label className="flex items-center gap-1 rounded-xl px-3 ring-1 ring-ink-200 focus-within:ring-2 focus-within:ring-plum-300 dark:ring-ink-700">
            <span className="text-ink-400">₦</span>
            <span className="sr-only">Price of {item.name} in naira</span>
            <input value={price} onChange={(e) => { setPrice(e.target.value); setMessage(undefined); }} inputMode="decimal"
              className="h-9 w-24 bg-transparent tabular-nums outline-none" />
          </label>
          {dirty && <button type="submit" disabled={pending} className="rounded-lg bg-plum-500 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-60">Save</button>}
          {message && <span className={clsx("text-xs", message.tone === "ok" ? "text-emerald-600" : "text-red-600")}>{message.text}</span>}
        </form>
        {!dirty && <span className="sr-only">{formatMoney(item.price_kobo, currency)}</span>}
      </td>
      <td className="px-6 py-3 text-right">
        <label className="inline-flex cursor-pointer items-center gap-2 text-sm">
          <span className="text-ink-500">{available ? "Available" : "Sold out"}</span>
          <input
            type="checkbox"
            role="switch"
            checked={available}
            disabled={pending}
            onChange={(e) => {
              const next = e.target.checked;
              start(async () => {
                setAvailable(next);
                const res = await setItemAvailability(item.id, next);
                if (res.error) setMessage({ tone: "error", text: res.error });
              });
            }}
            className="peer sr-only"
          />
          <span aria-hidden className="relative h-6 w-11 rounded-full bg-ink-200 transition peer-checked:bg-emerald-500 peer-focus-visible:ring-2 peer-focus-visible:ring-plum-300 after:absolute after:top-0.5 after:left-0.5 after:size-5 after:rounded-full after:bg-white after:transition peer-checked:after:translate-x-5 dark:bg-ink-700" />
        </label>
      </td>
    </tr>
  );
}
