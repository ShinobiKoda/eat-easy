"use client";

import { clsx } from "clsx";
import { useEffect, useId, useRef, useState, useTransition, type FormEvent } from "react";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Field, FormMessage } from "@/components/ui/field";
import { autocompleteAddress, lookupAddressByCoords } from "@/features/location/actions";
import type { LocationSuggestion } from "@/lib/locationiq";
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
  const listId = useId();
  const [label, setLabel] = useState(initial?.label ?? "Home");
  const [line, setLine] = useState(initial?.line ?? "");
  const [coords, setCoords] = useState<{ latitude: number; longitude: number } | null>(null);
  const [isDefault, setIsDefault] = useState(initial?.isDefault ?? isFirstAddress);
  const [suggestions, setSuggestions] = useState<LocationSuggestion[]>([]);
  const [locating, setLocating] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[] | undefined>>({});
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();

  // Skip autocomplete right after a suggestion or GPS lookup populates the field.
  const skipSearchRef = useRef(false);

  useEffect(() => {
    const query = line.trim();
    if (skipSearchRef.current) {
      skipSearchRef.current = false;
      return;
    }
    if (query.length < 3) return;

    let cancelled = false;
    const timer = setTimeout(async () => {
      const res = await autocompleteAddress(query);
      if (cancelled) return;
      if (res.ok) setSuggestions(res.suggestions);
    }, 400);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [line]);

  function useCurrentLocation() {
    setError(undefined);
    setSuggestions([]);

    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setError("Location access isn't supported by your browser. Enter your address manually.");
      return;
    }

    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const res = await lookupAddressByCoords(pos.coords.latitude, pos.coords.longitude);
        setLocating(false);
        if (!res.ok) {
          setError(res.error);
          return;
        }
        skipSearchRef.current = true;
        setLine(res.line);
        setCoords({ latitude: res.latitude, longitude: res.longitude });
        if (fieldErrors.line) setFieldErrors((prev) => ({ ...prev, line: undefined }));
      },
      (geoErr) => {
        setLocating(false);
        if (geoErr.code === geoErr.PERMISSION_DENIED) {
          setError("Location permission was denied. Enable it in your browser settings or type your address.");
        } else if (geoErr.code === geoErr.TIMEOUT) {
          setError("Location lookup timed out. Try again or type your address manually.");
        } else {
          setError("Couldn't detect your location. Please type your address manually.");
        }
      },
      { enableHighAccuracy: true, timeout: 10_000, maximumAge: 60_000 },
    );
  }

  function pickSuggestion(s: LocationSuggestion) {
    skipSearchRef.current = true;
    setLine(s.line);
    setCoords({ latitude: s.latitude, longitude: s.longitude });
    setSuggestions([]);
    if (fieldErrors.line) setFieldErrors((prev) => ({ ...prev, line: undefined }));
  }

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(undefined);
    setSuggestions([]);

    const parsed = addressSchema.safeParse({
      id: initial?.id,
      label,
      line,
      isDefault: isFirstAddress ? true : isDefault,
      ...(coords ? { latitude: coords.latitude, longitude: coords.longitude } : {}),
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
        <div className="flex flex-wrap items-center justify-between gap-2">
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

          <button
            type="button"
            disabled={locating || pending}
            onClick={useCurrentLocation}
            className="inline-flex items-center gap-1.5 rounded-full bg-surface px-3.5 py-1.5 text-xs font-semibold text-accent ring-1 ring-line transition hover:bg-hover disabled:opacity-60"
          >
            <svg viewBox="0 0 24 24" className="size-3.5" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <circle cx="12" cy="12" r="3" />
              <path d="M12 2v3M12 19v3M2 12h3M19 12h3" />
            </svg>
            {locating ? "Locating…" : "Use current location"}
          </button>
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

      <div className="relative flex flex-col gap-1.5">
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
            const val = e.target.value;
            setLine(val);
            setCoords(null);
            if (val.trim().length < 3) setSuggestions([]);
            if (fieldErrors.line) setFieldErrors((prev) => ({ ...prev, line: undefined }));
          }}
          rows={2}
          maxLength={240}
          required
          placeholder="Street address, apartment or floor, estate or landmark…"
          aria-invalid={lineError ? true : undefined}
          aria-describedby={lineError ? `${lineId}-error` : undefined}
          aria-controls={suggestions.length > 0 ? listId : undefined}
          className={clsx(
            "w-full rounded-xl border bg-surface p-3.5 text-fg outline-none transition placeholder:text-fg-subtle",
            "focus:border-plum-500 focus:ring-2 focus:ring-plum-100 dark:focus:ring-plum-700",
            lineError ? "border-red-400" : "border-line-strong",
          )}
        />

        {suggestions.length > 0 && (
          <ul
            id={listId}
            role="listbox"
            aria-label="Address suggestions"
            className="flex flex-col divide-y divide-line overflow-hidden rounded-2xl border border-line-strong bg-surface shadow-lg"
          >
            {suggestions.map((s) => (
              <li key={s.id} role="option" aria-selected={false}>
                <button
                  type="button"
                  onClick={() => pickSuggestion(s)}
                  className="flex w-full flex-col gap-0.5 px-4 py-2.5 text-left transition hover:bg-hover"
                >
                  <span className="text-sm font-semibold text-fg">{s.label}</span>
                  <span className="truncate text-xs text-fg-subtle">{s.line}</span>
                </button>
              </li>
            ))}
          </ul>
        )}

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
          <Button type="button" variant="secondary" disabled={pending || locating} onClick={onCancel} className="h-10 px-4 text-sm">
            Cancel
          </Button>
        )}
        <Button type="submit" pending={pending} disabled={locating} className="h-10 px-4 text-sm">
          {submitLabel ?? (initial ? "Save address" : "Add address")}
        </Button>
      </div>
    </form>
  );
}
