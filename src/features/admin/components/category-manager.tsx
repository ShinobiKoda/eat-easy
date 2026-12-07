"use client";

import { clsx } from "clsx";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { createCategory, deleteCategory, reorderCategory, updateCategory } from "../actions";
import type { AdminMenuCategory } from "../menu-types";
import { withActionTimeout } from "../menu-utils";

export function CategoryManager({
  restaurantId,
  categories,
  onClose,
}: {
  restaurantId: string;
  categories: AdminMenuCategory[];
  onClose: () => void;
}) {
  const router = useRouter();
  const [newName, setNewName] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const checkOnline = () => {
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      setError("You're offline. Reconnect to save category changes.");
      return false;
    }
    return true;
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!checkOnline()) return;
    setError(null);
    const trimmed = newName.trim();
    if (trimmed.length < 2) {
      setError("Category name must be at least 2 characters.");
      return;
    }
    setBusyId("add");
    start(async () => {
      try {
        const res = await withActionTimeout(createCategory({ restaurantId, name: trimmed }));
        if (!res.ok) {
          setError(res.error);
          return;
        }
        setNewName("");
        router.refresh();
      } catch (err) {
        setError(err instanceof Error ? err.message : "Network error. Please try again.");
      } finally {
        setBusyId(null);
      }
    });
  };

  const handleRename = (cat: AdminMenuCategory) => {
    if (!checkOnline()) return;
    setError(null);
    const trimmed = editName.trim();
    if (trimmed.length < 2) {
      setError("Category name must be at least 2 characters.");
      return;
    }
    setBusyId(cat.id);
    start(async () => {
      try {
        const res = await withActionTimeout(updateCategory(cat.id, { name: trimmed, sortOrder: cat.sort_order }));
        if (!res.ok) {
          setError(res.error);
          return;
        }
        setEditingId(null);
        router.refresh();
      } catch (err) {
        setError(err instanceof Error ? err.message : "Network error. Please try again.");
      } finally {
        setBusyId(null);
      }
    });
  };

  const handleReorder = (catId: string, direction: "up" | "down") => {
    if (!checkOnline()) return;
    setError(null);
    setBusyId(catId);
    start(async () => {
      try {
        const res = await withActionTimeout(reorderCategory(catId, direction));
        if (!res.ok) {
          setError(res.error);
          return;
        }
        router.refresh();
      } catch (err) {
        setError(err instanceof Error ? err.message : "Network error. Please try again.");
      } finally {
        setBusyId(null);
      }
    });
  };

  const handleDelete = (catId: string) => {
    if (!checkOnline()) return;
    setError(null);
    setBusyId(catId);
    start(async () => {
      try {
        const res = await withActionTimeout(deleteCategory(catId));
        if (!res.ok) {
          setError(res.error);
          return;
        }
        setConfirmDeleteId(null);
        router.refresh();
      } catch (err) {
        setError(err instanceof Error ? err.message : "Network error. Please try again.");
      } finally {
        setBusyId(null);
      }
    });
  };

  return (
    <section
      aria-label="Manage categories"
      className="rounded-3xl bg-surface p-5 shadow-sm ring-1 ring-line"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
        <div>
          <h2 className="text-base font-bold text-fg">Menu categories ({categories.length})</h2>
          <p className="text-xs text-fg-subtle">
            Reorder sections or rename groups. Deleting a category keeps its dishes on the menu as Uncategorized.
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded-full px-3 py-1.5 text-xs font-semibold text-fg-muted ring-1 ring-line transition hover:bg-fill"
        >
          Hide panel
        </button>
      </div>

      {error && (
        <div role="alert" className="mt-3 rounded-2xl bg-red-500/10 px-4 py-2.5 text-xs font-medium text-red-600 ring-1 ring-red-500/20">
          {error}
        </div>
      )}

      <form onSubmit={handleAdd} className="mt-4 flex flex-wrap items-center gap-2">
        <input
          value={newName}
          onChange={(e) => {
            setNewName(e.target.value);
            if (error) setError(null);
          }}
          placeholder="New category name (e.g. Grills & Shawarma)"
          maxLength={60}
          className="h-10 min-w-[220px] flex-1 rounded-xl bg-surface px-3.5 text-sm text-fg ring-1 ring-line-strong outline-none focus:ring-2 focus:ring-plum-300"
        />
        <button
          type="submit"
          disabled={pending && busyId === "add"}
          className="h-10 rounded-xl bg-plum-500 px-4 text-sm font-semibold text-white transition hover:bg-plum-700 disabled:opacity-60"
        >
          {pending && busyId === "add" ? "Adding…" : "Add category"}
        </button>
      </form>

      {categories.length === 0 ? (
        <p className="mt-4 rounded-2xl bg-fill px-4 py-3 text-sm text-fg-subtle">
          No categories yet. Add one above to organize your menu sections.
        </p>
      ) : (
        <ul className="mt-4 divide-y divide-line rounded-2xl ring-1 ring-line">
          {categories.map((cat, idx) => {
            const isEditing = editingId === cat.id;
            const isConfirming = confirmDeleteId === cat.id;
            const isBusy = pending && busyId === cat.id;

            return (
              <li
                key={cat.id}
                className={clsx(
                  "flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 text-sm transition",
                  isBusy && "opacity-60",
                )}
              >
                {isEditing ? (
                  <div className="flex flex-1 flex-wrap items-center gap-2">
                    <input
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      maxLength={60}
                      aria-label={`Rename ${cat.name}`}
                      className="h-9 min-w-[180px] flex-1 rounded-xl bg-surface px-3 text-sm ring-1 ring-plum-300 outline-none focus:ring-2 focus:ring-plum-500"
                    />
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleRename(cat)}
                      className="rounded-lg bg-plum-500 px-3 py-1.5 text-xs font-semibold text-white hover:bg-plum-700 disabled:opacity-60"
                    >
                      Save
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingId(null)}
                      className="rounded-lg px-3 py-1.5 text-xs font-semibold text-fg-muted ring-1 ring-line hover:bg-fill"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center gap-2.5">
                    <span className="font-semibold text-fg">{cat.name}</span>
                    <span className="rounded-full bg-fill px-2 py-0.5 text-xs font-medium text-fg-subtle tabular-nums">
                      {cat.item_count} {cat.item_count === 1 ? "dish" : "dishes"}
                    </span>
                  </div>
                )}

                {!isEditing && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      disabled={idx === 0 || isBusy}
                      onClick={() => handleReorder(cat.id, "up")}
                      aria-label={`Move ${cat.name} up`}
                      className="rounded-lg px-2 py-1 text-xs font-semibold text-fg-muted ring-1 ring-line transition hover:bg-fill disabled:opacity-40"
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      disabled={idx === categories.length - 1 || isBusy}
                      onClick={() => handleReorder(cat.id, "down")}
                      aria-label={`Move ${cat.name} down`}
                      className="rounded-lg px-2 py-1 text-xs font-semibold text-fg-muted ring-1 ring-line transition hover:bg-fill disabled:opacity-40"
                    >
                      ↓
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => {
                        setConfirmDeleteId(null);
                        setEditingId(cat.id);
                        setEditName(cat.name);
                      }}
                      className="rounded-lg px-2.5 py-1 text-xs font-semibold text-fg-muted ring-1 ring-line transition hover:bg-fill"
                    >
                      Rename
                    </button>

                    {isConfirming ? (
                      <div className="flex items-center gap-1.5 rounded-lg bg-red-500/10 px-2 py-1 ring-1 ring-red-500/30">
                        <span className="text-xs font-medium text-red-600">
                          {cat.item_count > 0 ? `Unlink ${cat.item_count} dishes?` : "Confirm?"}
                        </span>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleDelete(cat.id)}
                          className="rounded bg-red-600 px-2 py-0.5 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-60"
                        >
                          {isBusy ? "Deleting…" : "Delete"}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="rounded px-1.5 py-0.5 text-xs font-semibold text-fg-muted hover:bg-fill"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => {
                          setEditingId(null);
                          setConfirmDeleteId(cat.id);
                        }}
                        className="rounded-lg px-2.5 py-1 text-xs font-semibold text-red-600 ring-1 ring-line transition hover:bg-red-500/10"
                      >
                        Delete
                      </button>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

