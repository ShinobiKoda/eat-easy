"use client";

import { clsx } from "clsx";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { FormMessage } from "@/components/ui/field";
import { deleteAddress, setDefaultAddress } from "../actions";
import type { SavedAddress } from "../data";
import { MAX_ADDRESSES } from "../schemas";
import { AddressForm } from "./address-form";

export function AddressesSection({ addresses }: { addresses: SavedAddress[] }) {
  const [adding, setAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();

  const atLimit = addresses.length >= MAX_ADDRESSES;

  function handleSetDefault(id: string) {
    setError(undefined);
    setBusyId(id);
    startTransition(async () => {
      const res = await setDefaultAddress(id);
      setBusyId(null);
      if (!res.ok) setError(res.error);
    });
  }

  function handleDelete(id: string) {
    setError(undefined);
    setBusyId(id);
    startTransition(async () => {
      const res = await deleteAddress(id);
      setBusyId(null);
      setConfirmDeleteId(null);
      if (!res.ok) setError(res.error);
    });
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-fg-subtle">
          {addresses.length} of {MAX_ADDRESSES} saved
        </p>
        {!adding && (
          <Button
            type="button"
            variant="secondary"
            disabled={atLimit || pending}
            onClick={() => {
              setEditingId(null);
              setConfirmDeleteId(null);
              setError(undefined);
              setAdding(true);
            }}
            className="h-10 px-4 text-sm"
          >
            + Add address
          </Button>
        )}
      </div>

      {atLimit && !adding && (
        <p className="text-xs text-fg-subtle">
          You&apos;ve reached the limit of {MAX_ADDRESSES} saved addresses. Delete one to add another.
        </p>
      )}

      <FormMessage>{error}</FormMessage>

      {adding && (
        <AddressForm
          isFirstAddress={addresses.length === 0}
          onSaved={() => setAdding(false)}
          onCancel={() => setAdding(false)}
        />
      )}

      {addresses.length === 0 && !adding ? (
        <div className="rounded-2xl border border-dashed border-line-strong p-6 text-center">
          <p className="font-semibold text-fg">No saved addresses yet</p>
          <p className="mt-1 text-sm text-fg-subtle">Save your home or work address for faster checkout.</p>
        </div>
      ) : (
        <ul className="flex flex-col gap-3">
          {addresses.map((addr) => {
            const isEditing = editingId === addr.id;
            const isConfirming = confirmDeleteId === addr.id;
            const isRowBusy = pending && busyId === addr.id;

            if (isEditing) {
              return (
                <li key={addr.id}>
                  <AddressForm
                    initial={addr}
                    isFirstAddress={addresses.length === 1}
                    onSaved={() => setEditingId(null)}
                    onCancel={() => setEditingId(null)}
                  />
                </li>
              );
            }

            return (
              <li
                key={addr.id}
                className={clsx(
                  "flex flex-col gap-3 rounded-2xl border p-4 transition sm:flex-row sm:items-center sm:justify-between",
                  addr.isDefault ? "border-plum-300 bg-accent-soft/45 dark:border-plum-300/40 dark:bg-accent-soft/35" : "border-line bg-surface",
                )}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-fg">{addr.label}</span>
                    {addr.isDefault && (
                      <span className="rounded-full bg-plum-500 px-2.5 py-0.5 text-xs font-semibold text-white">
                        Default
                      </span>
                    )}
                  </div>
                  <p className="mt-1 wrap-break-word text-sm text-fg-muted">{addr.line}</p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {!addr.isDefault && (
                    <button
                      type="button"
                      disabled={pending}
                      onClick={() => handleSetDefault(addr.id)}
                      className="rounded-xl px-3 py-1.5 text-xs font-semibold text-accent transition hover:bg-accent-soft disabled:opacity-50"
                    >
                      {isRowBusy ? "Updating…" : "Set default"}
                    </button>
                  )}

                  <button
                    type="button"
                    disabled={pending}
                    onClick={() => {
                      setAdding(false);
                      setConfirmDeleteId(null);
                      setError(undefined);
                      setEditingId(addr.id);
                    }}
                    className="rounded-xl px-3 py-1.5 text-xs font-semibold text-fg-muted transition hover:bg-hover hover:text-fg disabled:opacity-50"
                  >
                    Edit
                  </button>

                  {isConfirming ? (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={pending}
                        onClick={() => handleDelete(addr.id)}
                        className="rounded-xl bg-red-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-red-700 disabled:opacity-50"
                      >
                        {isRowBusy ? "Deleting…" : "Confirm delete"}
                      </button>
                      <button
                        type="button"
                        disabled={pending}
                        onClick={() => setConfirmDeleteId(null)}
                        className="rounded-xl px-2.5 py-1.5 text-xs font-semibold text-fg-muted hover:bg-hover"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={pending}
                      onClick={() => {
                        setError(undefined);
                        setConfirmDeleteId(addr.id);
                      }}
                      className="rounded-xl px-3 py-1.5 text-xs font-semibold text-red-600 transition hover:bg-red-50 disabled:opacity-50 dark:text-red-400 dark:hover:bg-red-950/30"
                    >
                      Delete
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

