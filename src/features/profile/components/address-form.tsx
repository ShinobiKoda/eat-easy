"use client";

import { clsx } from "clsx";
import { useId, useState, useTransition, type FormEvent } from "react";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Field, FormMessage } from "@/components/ui/field";
import { saveAddress } from "../actions";
import type { SavedAddress } from "../data";
import { addressSchema } from "../schemas";

const LABEL_PRESETS = ["Home", "Work", "Other"] as const;

type Props = {
  initial?: SavedAddress;
  isFirstAddress?: boolean;
  onSaved: (address: SavedAddress) => void;
  onCancel?: () => void;
  submitLabel?: string;
};

export function AddressForm({ initial, isFirstAddress = false, onSaved, onCancel, submitLabel }: Props) {
  const lineId = useId();
  const [label, setLabel] = useState(initial?.label ?? "Home");
  const [line, setLine] = useState(initial?.line ?? "");
  const [isDefault, setIsDefault] = useState(initial?.isDefault ?? isFirstAddress);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[] | undefined>>({});
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(undefined);

    const parsed = addressSchema.safeParse({
      id: initial?.id,
      label,
      line,
      isDefault: isFirstAddress ? true : isDefault,
    });

    if (!parsed.success) {
      setFieldErrors(z.flattenError(parsed.error).fieldErrors as Record<string, string[] | undefined>);
      return;
    }

    setFieldErrors({});
    startTransition(async () => {
      const res = await saveAddress(parsed.data);
      if (!res.ok) {
        if (res.fieldErrors) setFieldErrors(res.fieldErrors);
        else setError(res.error);
        return;
      }
      onSaved(res.address);
    });
  }

  const lineError = fieldErrors.line?.[0];

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4 rounded-2xl border border-line bg-fill/40 p-4">
      <FormMessage>{error}</FormMessage>

      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Quick address labels">
          {LABEL_PRESETS.map((preset) => {
            const active = label.trim().toLowerCase() === preset.toLowerCase();
            return (
              <button
                key={preset}
                type="button"
                onClick={() => {
                  setLabel(preset);
                  if (fieldErrors.label) setFieldErrors((prev) => ({ ...prev, label: undefined }));
                }}
                className={clsx(
                  "rounded-full px-3.5 py-1.5 text-xs font-semibold transition",
                  active
                    ? "bg-plum-500 text-white"
                    : "bg-surface text-fg-muted ring-1 ring-line hover:ring-plum-300",
                )}
              >
                {preset}
              </button>
            );
          })}
        </div>

        <Field
          label="Label"
          name="label"
          value={label}
          onChange={(e) => {
            setLabel(e.target.value);
            if (fieldErrors.label) setFieldErrors((prev) => ({ ...prev, label: undefined }));
          }}
          maxLength={40}
          required
          placeholder="Home, Work, Studio…"
          error={fieldErrors.label}
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <div className="flex items-baseline justify-between">
          <label htmlFor={lineId} className="text-sm font-semibold text-fg-muted">
            Delivery address
          </label>
          <span className="text-xs text-fg-subtle tabular-nums">{line.trim().length}/240</span>
        </div>
        <textarea
          id={lineId}
          name="line"
          value={line}
          onChange={(e) => {
            setLine(e.target.value);
            if (fieldErrors.line) setFieldErrors((prev) => ({ ...prev, line: undefined }));
          }}
          rows={2}
          maxLength={240}
          required
          placeholder="Street address, apartment or floor, estate or landmark…"
          aria-invalid={lineError ? true : undefined}
          aria-describedby={lineError ? `${lineId}-error` : undefined}
          className={clsx(
            "w-full rounded-xl border bg-surface p-3.5 text-fg outline-none transition placeholder:text-fg-subtle",
            "focus:border-plum-500 focus:ring-2 focus:ring-plum-100 dark:focus:ring-plum-700",
            lineError ? "border-red-400" : "border-line-strong",
          )}
        />
        {lineError && (
          <p id={`${lineId}-error`} className="text-sm text-red-600 dark:text-red-400">
            {lineError}
          </p>
        )}
      </div>

      {!isFirstAddress && (
        <label className="flex cursor-pointer items-center gap-2.5 text-sm font-medium text-fg-muted">
          <input
            type="checkbox"
            checked={isDefault}
            onChange={(e) => setIsDefault(e.target.checked)}
            className="size-4 rounded border-line-strong accent-plum-500"
          />
          Set as default delivery address
        </label>
      )}

      <div className="flex flex-wrap justify-end gap-2">
        {onCancel && (
          <Button type="button" variant="secondary" disabled={pending} onClick={onCancel} className="h-10 px-4 text-sm">
            Cancel
          </Button>
        )}
        <Button type="submit" pending={pending} className="h-10 px-4 text-sm">
          {submitLabel ?? (initial ? "Save address" : "Add address")}
        </Button>
      </div>
    </form>
  );
}

