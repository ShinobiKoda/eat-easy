"use client";

import { clsx } from "clsx";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { formatMoney } from "@/lib/money";
import {
  createMenuItem,
  createMenuOption,
  deleteMenuOption,
  discardUploadedDishImage,
  type FieldErrors,
  updateMenuItem,
  updateMenuOption,
  uploadDishImage,
} from "../actions";
import { compressDishImage } from "../compress-dish-image";
import type { AdminMenuCategory, AdminMenuItem, AdminMenuOption } from "../menu-types";
import {
  parseLineList,
  parseTagList,
  slugifyDishName,
  withActionTimeout,
} from "../menu-utils";

const QUICK_TAGS = ["spicy", "vegetarian", "halal", "gluten-free", "dairy-free", "chef-special", "popular"];

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function DishEditorDrawer({
  restaurantId,
  restaurantSlug,
  currency,
  categories,
  initialItem,
  onClose,
}: {
  restaurantId: string;
  restaurantSlug: string;
  currency: string;
  categories: AdminMenuCategory[];
  initialItem: AdminMenuItem | null;
  onClose: () => void;
}) {
  const router = useRouter();
  const [activeDish, setActiveDish] = useState<AdminMenuItem | null>(initialItem);
  const isEditing = Boolean(activeDish);

  const [name, setName] = useState(initialItem?.name ?? "");
  const [slug, setSlug] = useState(initialItem?.slug ?? "");
  const [slugTouched, setSlugTouched] = useState(Boolean(initialItem));
  const [categoryId, setCategoryId] = useState(initialItem?.category_id ?? "");
  const [priceNaira, setPriceNaira] = useState(
    initialItem ? String(initialItem.price_kobo / 100) : "",
  );
  const [cuisine, setCuisine] = useState(initialItem?.cuisine ?? "");
  const [isAvailable, setIsAvailable] = useState(initialItem?.is_available ?? true);
  const [description, setDescription] = useState(initialItem?.description ?? "");
  const [tagsRaw, setTagsRaw] = useState(initialItem?.tags.join(", ") ?? "");
  const [ingredientsRaw, setIngredientsRaw] = useState(initialItem?.ingredients.join("\n") ?? "");
  const [methodRaw, setMethodRaw] = useState(initialItem?.method.join("\n") ?? "");

  const [kcal, setKcal] = useState(initialItem?.nutrition.kcal !== undefined ? String(initialItem.nutrition.kcal) : "");
  const [grams, setGrams] = useState(initialItem?.nutrition.grams !== undefined ? String(initialItem.nutrition.grams) : "");
  const [protein, setProtein] = useState(initialItem?.nutrition.protein !== undefined ? String(initialItem.nutrition.protein) : "");
  const [carbs, setCarbs] = useState(initialItem?.nutrition.carbs !== undefined ? String(initialItem.nutrition.carbs) : "");
  const [fat, setFat] = useState(initialItem?.nutrition.fat !== undefined ? String(initialItem.nutrition.fat) : "");

  const [imageUrl, setImageUrl] = useState(initialItem?.image_url ?? "");
  const [showUrlInput, setShowUrlInput] = useState(false);
  const [uploadMeta, setUploadMeta] = useState<string | null>(null);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const tempUploadedRef = useRef<Set<string>>(new Set());

  const [options, setOptions] = useState<AdminMenuOption[]>(initialItem?.options ?? []);
  const [newOptName, setNewOptName] = useState("");
  const [newOptPrice, setNewOptPrice] = useState("");
  const [editingOptId, setEditingOptId] = useState<string | null>(null);
  const [editOptName, setEditOptName] = useState("");
  const [editOptPrice, setEditOptPrice] = useState("");
  const [confirmOptDeleteId, setConfirmOptDeleteId] = useState<string | null>(null);
  const [optBusyId, setOptBusyId] = useState<string | null>(null);
  const [optError, setOptError] = useState<string | null>(null);

  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [saving, startSaving] = useTransition();

  const cleanupTempUploads = useCallback(
    async (keepUrl?: string | null) => {
      const urls = [...tempUploadedRef.current].filter((u) => u && u !== keepUrl);
      tempUploadedRef.current.clear();
      await Promise.allSettled(
        urls.map((url) => discardUploadedDishImage(url, restaurantId)),
      );
    },
    [restaurantId],
  );

  const handleClose = useCallback(() => {
    void cleanupTempUploads(activeDish?.image_url ?? null);
    onClose();
  }, [activeDish?.image_url, cleanupTempUploads, onClose]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") handleClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleClose]);

  const checkOnline = (setMsg: (m: string) => void) => {
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      setMsg("You're offline. Reconnect and try again.");
      return false;
    }
    return true;
  };

  const handlePhotoFile = async (file: File | undefined) => {
    if (!file) return;
    if (!checkOnline(setError)) return;
    setError(null);
    setSavedNotice(null);
    setUploadingPhoto(true);
    try {
      const compressed = await compressDishImage(file);
      const fd = new FormData();
      fd.set("restaurantId", restaurantId);
      fd.set("image", compressed.file);

      const res = await withActionTimeout(uploadDishImage(fd), 25_000);
      if (!res.ok) {
        setError(res.error);
        return;
      }

      // Discard previous unsaved temp upload if the admin replaced it before saving.
      if (imageUrl && tempUploadedRef.current.has(imageUrl)) {
        tempUploadedRef.current.delete(imageUrl);
        void discardUploadedDishImage(imageUrl, restaurantId);
      }

      tempUploadedRef.current.add(res.imageUrl);
      setImageUrl(res.imageUrl);
      const pctSaved = compressed.originalBytes > 0
        ? Math.max(0, Math.round((1 - compressed.compressedBytes / compressed.originalBytes) * 100))
        : 0;
      setUploadMeta(
        `${compressed.format.toUpperCase()} · ${compressed.width}×${compressed.height} · ${formatFileSize(compressed.compressedBytes)}${pctSaved > 5 ? ` (saved ${pctSaved}%)` : ""}`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't process that photo. Try again.");
    } finally {
      setUploadingPhoto(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleRemovePhoto = () => {
    if (imageUrl && tempUploadedRef.current.has(imageUrl)) {
      tempUploadedRef.current.delete(imageUrl);
      void discardUploadedDishImage(imageUrl, restaurantId);
    }
    setImageUrl("");
    setUploadMeta(null);
  };

  const toggleQuickTag = (tag: string) => {
    const current = parseTagList(tagsRaw);
    const exists = current.includes(tag);
    const next = exists ? current.filter((t) => t !== tag) : [...current, tag].slice(0, 15);
    setTagsRaw(next.join(", "));
  };

  const submitDish = (keepOpenAfterCreate: boolean) => {
    if (!checkOnline(setError)) return;
    setError(null);
    setFieldErrors({});
    setSavedNotice(null);

    const parsedPrice = Number(priceNaira);
    if (priceNaira.trim() === "" || Number.isNaN(parsedPrice)) {
      setFieldErrors({ priceNaira: ["Enter a valid price in Naira"] });
      return;
    }

    const finalSlug = slug.trim() || slugifyDishName(name);
    const payload = {
      restaurantId,
      categoryId: categoryId || null,
      name,
      slug: finalSlug,
      description,
      priceNaira: parsedPrice,
      cuisine,
      isAvailable,
      imageUrl: imageUrl.trim() || null,
      tags: parseTagList(tagsRaw),
      ingredients: parseLineList(ingredientsRaw, 50),
      method: parseLineList(methodRaw, 30),
      nutrition: {
        kcal: kcal.trim() === "" ? undefined : Number(kcal),
        grams: grams.trim() === "" ? undefined : Number(grams),
        protein: protein.trim() === "" ? undefined : Number(protein),
        carbs: carbs.trim() === "" ? undefined : Number(carbs),
        fat: fat.trim() === "" ? undefined : Number(fat),
      },
    };

    startSaving(async () => {
      try {
        const res = activeDish
          ? await withActionTimeout(updateMenuItem(activeDish.id, payload))
          : await withActionTimeout(createMenuItem(payload));

        if (!res.ok) {
          setError(res.error);
          if (res.fieldErrors) setFieldErrors(res.fieldErrors);
          return;
        }

        // Clean up any other temp images from this drawer except the saved one.
        await cleanupTempUploads(res.item.image_url);
        router.refresh();

        if (!activeDish && keepOpenAfterCreate) {
          setActiveDish(res.item);
          setSlug(res.item.slug);
          setSlugTouched(true);
          setOptions(res.item.options);
          setSavedNotice("Dish created! You can now add extras & sides below.");
          return;
        }

        onClose();
      } catch (err) {
        setError(err instanceof Error ? err.message : "Network error while saving dish.");
      }
    });
  };

  const handleAddOption = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeDish) return;
    if (!checkOnline(setOptError)) return;
    setOptError(null);

    const optPrice = newOptPrice.trim() === "" ? 0 : Number(newOptPrice);
    if (!newOptName.trim()) {
      setOptError("Enter an add-on name.");
      return;
    }
    if (!Number.isFinite(optPrice) || optPrice < 0) {
      setOptError("Enter a valid add-on price.");
      return;
    }

    setOptBusyId("add");
    void (async () => {
      try {
        const res = await withActionTimeout(
          createMenuOption({
            menuItemId: activeDish.id,
            name: newOptName.trim(),
            priceNaira: optPrice,
            isAvailable: true,
            sortOrder: (options.length + 1) * 10,
          }),
        );
        if (!res.ok) {
          setOptError(res.error);
          return;
        }
        setOptions((prev) => [...prev, res.option]);
        setNewOptName("");
        setNewOptPrice("");
        router.refresh();
      } catch (err) {
        setOptError(err instanceof Error ? err.message : "Couldn't add extra.");
      } finally {
        setOptBusyId(null);
      }
    })();
  };

  const handleSaveOption = (opt: AdminMenuOption) => {
    if (!checkOnline(setOptError)) return;
    setOptError(null);
    const parsedPrice = editOptPrice.trim() === "" ? 0 : Number(editOptPrice);
    if (!editOptName.trim() || !Number.isFinite(parsedPrice) || parsedPrice < 0) {
      setOptError("Enter a valid add-on name and price.");
      return;
    }
    setOptBusyId(opt.id);
    void (async () => {
      try {
        const res = await withActionTimeout(
          updateMenuOption(opt.id, {
            name: editOptName.trim(),
            priceNaira: parsedPrice,
            isAvailable: opt.is_available,
            sortOrder: opt.sort_order,
          }),
        );
        if (!res.ok) {
          setOptError(res.error);
          return;
        }
        setOptions((prev) => prev.map((o) => (o.id === opt.id ? res.option : o)));
        setEditingOptId(null);
        router.refresh();
      } catch (err) {
        setOptError(err instanceof Error ? err.message : "Couldn't update add-on.");
      } finally {
        setOptBusyId(null);
      }
    })();
  };

  const handleToggleOption = (opt: AdminMenuOption, nextAvailable: boolean) => {
    if (!checkOnline(setOptError)) return;
    setOptError(null);
    setOptBusyId(opt.id);
    void (async () => {
      try {
        const res = await withActionTimeout(
          updateMenuOption(opt.id, {
            name: opt.name,
            priceNaira: opt.price_kobo / 100,
            isAvailable: nextAvailable,
            sortOrder: opt.sort_order,
          }),
        );
        if (!res.ok) {
          setOptError(res.error);
          return;
        }
        setOptions((prev) => prev.map((o) => (o.id === opt.id ? res.option : o)));
        router.refresh();
      } catch (err) {
        setOptError(err instanceof Error ? err.message : "Couldn't update add-on.");
      } finally {
        setOptBusyId(null);
      }
    })();
  };

  const handleDeleteOption = (optId: string) => {
    if (!checkOnline(setOptError)) return;
    setOptError(null);
    setOptBusyId(optId);
    void (async () => {
      try {
        const res = await withActionTimeout(deleteMenuOption(optId));
        if (!res.ok) {
          setOptError(res.error);
          return;
        }
        setOptions((prev) => prev.filter((o) => o.id !== optId));
        setConfirmOptDeleteId(null);
        router.refresh();
      } catch (err) {
        setOptError(err instanceof Error ? err.message : "Couldn't delete add-on.");
      } finally {
        setOptBusyId(null);
      }
    })();
  };

  const activeTags = parseTagList(tagsRaw);
  const slugPreview = slug.trim() || slugifyDishName(name || "new-dish");

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        aria-hidden
        onClick={handleClose}
        className="fixed inset-0 bg-ink-900/50 backdrop-blur-xs transition-opacity"
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={isEditing ? `Edit ${activeDish?.name}` : "Add new dish"}
        className="relative z-10 flex h-full w-full max-w-2xl flex-col bg-surface shadow-2xl ring-1 ring-line"
      >
        <div className="flex items-center justify-between gap-4 border-b border-line px-6 py-4">
          <div>
            <h2 className="text-lg font-bold text-fg">
              {isEditing ? `Edit ${activeDish?.name}` : "Add new dish"}
            </h2>
            <p className="text-xs text-fg-subtle">
              Changes go live immediately on{" "}
              <span className="font-mono text-fg-muted">/restaurants/{restaurantSlug}/{slugPreview}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close dish editor"
            className="rounded-full p-2 text-fg-muted transition hover:bg-fill hover:text-fg"
          >
            <svg className="size-5" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8">
              <path d="M5 5l10 10M15 5L5 15" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5">
          {error && (
            <div role="alert" className="rounded-2xl bg-red-500/10 px-4 py-3 text-sm font-medium text-red-600 ring-1 ring-red-500/20">
              {error}
            </div>
          )}
          {savedNotice && (
            <div role="status" className="rounded-2xl bg-emerald-500/10 px-4 py-3 text-sm font-medium text-emerald-700 ring-1 ring-emerald-500/20">
              {savedNotice}
            </div>
          )}

          {/* Dish photo uploader */}
          <section className="space-y-2.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold uppercase tracking-wider text-fg-subtle">
                Dish photo
              </label>
              <button
                type="button"
                onClick={() => setShowUrlInput((s) => !s)}
                className="text-xs font-semibold text-accent hover:underline"
              >
                {showUrlInput ? "Hide URL field" : "Or paste an image URL"}
              </button>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => void handlePhotoFile(e.target.files?.[0])}
              className="sr-only"
            />

            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragActive(true);
              }}
              onDragLeave={() => setDragActive(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragActive(false);
                void handlePhotoFile(e.dataTransfer.files?.[0]);
              }}
              className={clsx(
                "flex flex-col gap-4 rounded-2xl border-2 border-dashed p-4 transition sm:flex-row sm:items-center",
                dragActive ? "border-plum-500 bg-plum-50/40" : "border-line-strong bg-fill/50",
              )}
            >
              <div className="relative h-24 w-32 shrink-0 overflow-hidden rounded-xl bg-fill ring-1 ring-line">
                {imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element -- instant preview for newly uploaded & arbitrary external URLs
                  <img src={imageUrl} alt={name || "Dish preview"} className="size-full object-cover" />
                ) : (
                  <div className="flex size-full flex-col items-center justify-center text-fg-subtle">
                    <svg className="size-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
                      <rect x="3" y="4" width="18" height="16" rx="3" />
                      <circle cx="9" cy="10" r="1.5" />
                      <path d="M21 16l-5-5-4 4-3-3-6 6" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                    <span className="mt-1 text-[11px]">No photo</span>
                  </div>
                )}
                {uploadingPhoto && (
                  <div className="absolute inset-0 flex items-center justify-center bg-ink-900/60 text-xs font-semibold text-white">
                    Uploading…
                  </div>
                )}
              </div>

              <div className="flex-1 space-y-2">
                <p className="text-xs text-fg-muted">
                  Drop a JPEG, PNG, or WebP photo here. Automatically compressed to WebP (max 1200px) before upload.
                </p>
                {uploadMeta && (
                  <p className="inline-flex items-center rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                    {uploadMeta}
                  </p>
                )}
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={uploadingPhoto || saving}
                    onClick={() => fileInputRef.current?.click()}
                    className="rounded-xl bg-surface px-3.5 py-1.5 text-xs font-semibold text-fg ring-1 ring-line-strong transition hover:bg-fill disabled:opacity-60"
                  >
                    {uploadingPhoto ? "Compressing & uploading…" : imageUrl ? "Replace photo" : "Upload photo"}
                  </button>
                  {imageUrl && (
                    <button
                      type="button"
                      disabled={uploadingPhoto || saving}
                      onClick={handleRemovePhoto}
                      className="rounded-xl px-3 py-1.5 text-xs font-semibold text-red-600 ring-1 ring-line transition hover:bg-red-500/10 disabled:opacity-60"
                    >
                      Remove
                    </button>
                  )}
                </div>
              </div>
            </div>

            {showUrlInput && (
              <div>
                <input
                  type="url"
                  value={imageUrl}
                  onChange={(e) => {
                    setImageUrl(e.target.value);
                    setUploadMeta(null);
                  }}
                  placeholder="https://images.unsplash.com/..."
                  className="h-10 w-full rounded-xl bg-surface px-3.5 text-sm text-fg ring-1 ring-line-strong outline-none focus:ring-2 focus:ring-plum-300"
                />
                {fieldErrors.imageUrl?.[0] && (
                  <p className="mt-1 text-xs text-red-600">{fieldErrors.imageUrl[0]}</p>
                )}
              </div>
            )}
          </section>

          {/* Core details */}
          <section className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor="dish-name" className="text-xs font-semibold uppercase tracking-wider text-fg-subtle">
                Dish name *
              </label>
              <input
                id="dish-name"
                value={name}
                onChange={(e) => {
                  const val = e.target.value;
                  setName(val);
                  if (!slugTouched) setSlug(slugifyDishName(val));
                  setFieldErrors((prev) => ({ ...prev, name: undefined }));
                }}
                placeholder="e.g. Smoky Party Jollof & Peppered Chicken"
                maxLength={120}
                className="mt-1.5 h-10 w-full rounded-xl bg-surface px-3.5 text-sm text-fg ring-1 ring-line-strong outline-none focus:ring-2 focus:ring-plum-300"
              />
              {fieldErrors.name?.[0] && <p className="mt-1 text-xs text-red-600">{fieldErrors.name[0]}</p>}
            </div>

            <div>
              <label htmlFor="dish-slug" className="text-xs font-semibold uppercase tracking-wider text-fg-subtle">
                URL slug
              </label>
              <input
                id="dish-slug"
                value={slug}
                onChange={(e) => {
                  setSlugTouched(true);
                  setSlug(e.target.value.toLowerCase());
                  setFieldErrors((prev) => ({ ...prev, slug: undefined }));
                }}
                placeholder="auto-generated-from-name"
                maxLength={80}
                className="mt-1.5 h-10 w-full rounded-xl bg-surface px-3.5 font-mono text-xs text-fg ring-1 ring-line-strong outline-none focus:ring-2 focus:ring-plum-300"
              />
              {fieldErrors.slug?.[0] && <p className="mt-1 text-xs text-red-600">{fieldErrors.slug[0]}</p>}
            </div>

            <div>
              <label htmlFor="dish-category" className="text-xs font-semibold uppercase tracking-wider text-fg-subtle">
                Category
              </label>
              <select
                id="dish-category"
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="mt-1.5 h-10 w-full rounded-xl bg-surface px-3 text-sm text-fg ring-1 ring-line-strong outline-none focus:ring-2 focus:ring-plum-300"
              >
                <option value="">Uncategorized</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
              {fieldErrors.categoryId?.[0] && <p className="mt-1 text-xs text-red-600">{fieldErrors.categoryId[0]}</p>}
            </div>

            <div>
              <label htmlFor="dish-price" className="text-xs font-semibold uppercase tracking-wider text-fg-subtle">
                Price (₦) *
              </label>
              <div className="mt-1.5 flex h-10 items-center gap-1.5 rounded-xl bg-surface px-3.5 ring-1 ring-line-strong focus-within:ring-2 focus-within:ring-plum-300">
                <span className="text-sm text-fg-subtle">₦</span>
                <input
                  id="dish-price"
                  value={priceNaira}
                  onChange={(e) => {
                    setPriceNaira(e.target.value);
                    setFieldErrors((prev) => ({ ...prev, priceNaira: undefined }));
                  }}
                  inputMode="decimal"
                  placeholder="4500"
                  className="h-full w-full bg-transparent text-sm tabular-nums text-fg outline-none"
                />
              </div>
              {fieldErrors.priceNaira?.[0] && <p className="mt-1 text-xs text-red-600">{fieldErrors.priceNaira[0]}</p>}
            </div>

            <div>
              <label htmlFor="dish-cuisine" className="text-xs font-semibold uppercase tracking-wider text-fg-subtle">
                Cuisine
              </label>
              <input
                id="dish-cuisine"
                value={cuisine}
                onChange={(e) => setCuisine(e.target.value)}
                placeholder="e.g. Nigerian, Grills, Fusion"
                maxLength={60}
                className="mt-1.5 h-10 w-full rounded-xl bg-surface px-3.5 text-sm text-fg ring-1 ring-line-strong outline-none focus:ring-2 focus:ring-plum-300"
              />
            </div>

            <div className="sm:col-span-2 flex items-center justify-between rounded-2xl bg-fill/70 px-4 py-3 ring-1 ring-line">
              <div>
                <p className="text-sm font-semibold text-fg">Available for ordering</p>
                <p className="text-xs text-fg-subtle">Turn off to mark this dish as sold out right away.</p>
              </div>
              <label className="relative inline-flex cursor-pointer items-center">
                <input
                  type="checkbox"
                  role="switch"
                  checked={isAvailable}
                  onChange={(e) => setIsAvailable(e.target.checked)}
                  className="peer sr-only"
                />
                <span className="relative h-6 w-11 rounded-full bg-line-strong transition peer-checked:bg-emerald-500 peer-focus-visible:ring-2 peer-focus-visible:ring-plum-300 after:absolute after:top-0.5 after:left-0.5 after:size-5 after:rounded-full after:bg-white after:transition peer-checked:after:translate-x-5" />
              </label>
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="dish-desc" className="text-xs font-semibold uppercase tracking-wider text-fg-subtle">
                Description
              </label>
              <textarea
                id="dish-desc"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={3}
                maxLength={600}
                placeholder="Tell diners what makes this dish special — aroma, spice level, or serving style."
                className="mt-1.5 w-full rounded-xl bg-surface p-3.5 text-sm text-fg ring-1 ring-line-strong outline-none focus:ring-2 focus:ring-plum-300"
              />
            </div>
          </section>

          {/* Tags, ingredients & method */}
          <section className="space-y-4 border-t border-line pt-5">
            <div>
              <label htmlFor="dish-tags" className="text-xs font-semibold uppercase tracking-wider text-fg-subtle">
                Dietary & discovery tags
              </label>
              <input
                id="dish-tags"
                value={tagsRaw}
                onChange={(e) => setTagsRaw(e.target.value)}
                placeholder="spicy, halal, chef-special"
                className="mt-1.5 h-10 w-full rounded-xl bg-surface px-3.5 text-sm text-fg ring-1 ring-line-strong outline-none focus:ring-2 focus:ring-plum-300"
              />
              <div className="mt-2 flex flex-wrap gap-1.5">
                {QUICK_TAGS.map((tag) => {
                  const selected = activeTags.includes(tag);
                  return (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => toggleQuickTag(tag)}
                      className={clsx(
                        "rounded-full px-2.5 py-1 text-xs font-semibold transition",
                        selected
                          ? "bg-plum-500 text-white"
                          : "bg-fill text-fg-muted hover:bg-plum-50 hover:text-plum-700",
                      )}
                    >
                      {selected ? "✓ " : "+ "}
                      {tag}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="dish-ingredients" className="text-xs font-semibold uppercase tracking-wider text-fg-subtle">
                  Ingredients (one per line)
                </label>
                <textarea
                  id="dish-ingredients"
                  value={ingredientsRaw}
                  onChange={(e) => setIngredientsRaw(e.target.value)}
                  rows={4}
                  placeholder={"Long-grain parboiled rice\nTomatoes & scotch bonnet\nGroundnut oil"}
                  className="mt-1.5 w-full rounded-xl bg-surface p-3 text-sm text-fg ring-1 ring-line-strong outline-none focus:ring-2 focus:ring-plum-300"
                />
                <p className="mt-1 text-[11px] text-fg-subtle">Powers customer allergen alerts across the menu.</p>
              </div>
              <div>
                <label htmlFor="dish-method" className="text-xs font-semibold uppercase tracking-wider text-fg-subtle">
                  Kitchen notes / method
                </label>
                <textarea
                  id="dish-method"
                  value={methodRaw}
                  onChange={(e) => setMethodRaw(e.target.value)}
                  rows={4}
                  placeholder={"Simmer pepper base slowly\nSmoke over firewood for aroma"}
                  className="mt-1.5 w-full rounded-xl bg-surface p-3 text-sm text-fg ring-1 ring-line-strong outline-none focus:ring-2 focus:ring-plum-300"
                />
              </div>
            </div>
          </section>

          {/* Nutrition */}
          <section className="space-y-2.5 border-t border-line pt-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-fg-subtle">
              Nutrition per serving (optional)
            </p>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
              {[
                { id: "kcal", label: "kcal", val: kcal, set: setKcal },
                { id: "grams", label: "Weight (g)", val: grams, set: setGrams },
                { id: "protein", label: "Protein (g)", val: protein, set: setProtein },
                { id: "carbs", label: "Carbs (g)", val: carbs, set: setCarbs },
                { id: "fat", label: "Fat (g)", val: fat, set: setFat },
              ].map((n) => (
                <label key={n.id} className="block">
                  <span className="text-[11px] font-medium text-fg-subtle">{n.label}</span>
                  <input
                    value={n.val}
                    onChange={(e) => n.set(e.target.value)}
                    inputMode="numeric"
                    placeholder="—"
                    className="mt-1 h-9 w-full rounded-xl bg-surface px-2.5 text-sm tabular-nums text-fg ring-1 ring-line-strong outline-none focus:ring-2 focus:ring-plum-300"
                  />
                </label>
              ))}
            </div>
            {fieldErrors.nutrition?.[0] && <p className="text-xs text-red-600">{fieldErrors.nutrition[0]}</p>}
          </section>

          {/* Add-On Options Manager */}
          <section className="space-y-3 border-t border-line pt-5">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-fg">Add-on options & extras</h3>
                <p className="text-xs text-fg-subtle">
                  Sides, proteins, or drink upgrades diners can attach to this dish.
                </p>
              </div>
              {activeDish && (
                <span className="rounded-full bg-fill px-2.5 py-0.5 text-xs font-semibold text-fg-muted tabular-nums">
                  {options.length}
                </span>
              )}
            </div>

            {!activeDish ? (
              <p className="rounded-2xl bg-fill px-4 py-3 text-xs text-fg-muted">
                Use <span className="font-semibold text-fg">Save & add extras</span> below to create this dish and immediately configure add-ons.
              </p>
            ) : (
              <div className="space-y-3">
                {optError && (
                  <div role="alert" className="rounded-xl bg-red-500/10 px-3 py-2 text-xs font-medium text-red-600 ring-1 ring-red-500/20">
                    {optError}
                  </div>
                )}

                <form onSubmit={handleAddOption} className="flex flex-wrap items-center gap-2">
                  <input
                    value={newOptName}
                    onChange={(e) => setNewOptName(e.target.value)}
                    placeholder="Extra name (e.g. Fried Plantain)"
                    maxLength={80}
                    className="h-9 min-w-[180px] flex-1 rounded-xl bg-surface px-3 text-sm text-fg ring-1 ring-line-strong outline-none focus:ring-2 focus:ring-plum-300"
                  />
                  <div className="flex h-9 w-28 items-center gap-1 rounded-xl bg-surface px-2.5 ring-1 ring-line-strong focus-within:ring-2 focus-within:ring-plum-300">
                    <span className="text-xs text-fg-subtle">₦</span>
                    <input
                      value={newOptPrice}
                      onChange={(e) => setNewOptPrice(e.target.value)}
                      inputMode="decimal"
                      placeholder="0"
                      className="h-full w-full bg-transparent text-sm tabular-nums outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={optBusyId === "add"}
                    className="h-9 rounded-xl bg-plum-500 px-3.5 text-xs font-semibold text-white hover:bg-plum-700 disabled:opacity-60"
                  >
                    {optBusyId === "add" ? "Adding…" : "+ Add extra"}
                  </button>
                </form>

                {options.length > 0 && (
                  <ul className="divide-y divide-line rounded-2xl ring-1 ring-line">
                    {options.map((opt) => {
                      const isEd = editingOptId === opt.id;
                      const isConf = confirmOptDeleteId === opt.id;
                      const busy = optBusyId === opt.id;

                      return (
                        <li
                          key={opt.id}
                          className={clsx(
                            "flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 text-sm",
                            !opt.is_available && !isEd && "opacity-60",
                          )}
                        >
                          {isEd ? (
                            <div className="flex flex-1 flex-wrap items-center gap-2">
                              <input
                                value={editOptName}
                                onChange={(e) => setEditOptName(e.target.value)}
                                maxLength={80}
                                className="h-8 min-w-[150px] flex-1 rounded-lg bg-surface px-2.5 text-xs ring-1 ring-plum-300 outline-none"
                              />
                              <input
                                value={editOptPrice}
                                onChange={(e) => setEditOptPrice(e.target.value)}
                                inputMode="decimal"
                                className="h-8 w-24 rounded-lg bg-surface px-2.5 text-xs tabular-nums ring-1 ring-plum-300 outline-none"
                              />
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => handleSaveOption(opt)}
                                className="rounded-lg bg-plum-500 px-2.5 py-1 text-xs font-semibold text-white disabled:opacity-60"
                              >
                                Save
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingOptId(null)}
                                className="rounded-lg px-2 py-1 text-xs font-semibold text-fg-muted ring-1 ring-line"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <>
                              <div className="flex items-center gap-2">
                                <span className="font-medium text-fg">{opt.name}</span>
                                <span className="text-xs font-semibold text-fg-subtle tabular-nums">
                                  {opt.price_kobo === 0 ? "Free" : `+${formatMoney(opt.price_kobo, currency)}`}
                                </span>
                              </div>
                              <div className="flex items-center gap-2">
                                <label className="inline-flex cursor-pointer items-center">
                                  <input
                                    type="checkbox"
                                    role="switch"
                                    aria-label={`Availability of ${opt.name}`}
                                    checked={opt.is_available}
                                    disabled={busy}
                                    onChange={(e) => handleToggleOption(opt, e.target.checked)}
                                    className="peer sr-only"
                                  />
                                  <span className="relative h-5 w-9 rounded-full bg-line-strong transition peer-checked:bg-emerald-500 after:absolute after:top-0.5 after:left-0.5 after:size-4 after:rounded-full after:bg-white after:transition peer-checked:after:translate-x-4" />
                                </label>
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() => {
                                    setConfirmOptDeleteId(null);
                                    setEditingOptId(opt.id);
                                    setEditOptName(opt.name);
                                    setEditOptPrice(String(opt.price_kobo / 100));
                                  }}
                                  className="rounded-lg px-2 py-1 text-xs font-semibold text-fg-muted ring-1 ring-line hover:bg-fill"
                                >
                                  Edit
                                </button>
                                {isConf ? (
                                  <div className="flex items-center gap-1 rounded-lg bg-red-500/10 px-1.5 py-0.5 ring-1 ring-red-500/30">
                                    <button
                                      type="button"
                                      disabled={busy}
                                      onClick={() => handleDeleteOption(opt.id)}
                                      className="rounded bg-red-600 px-2 py-0.5 text-xs font-semibold text-white"
                                    >
                                      Confirm
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setConfirmOptDeleteId(null)}
                                      className="px-1.5 py-0.5 text-xs font-semibold text-fg-muted"
                                    >
                                      Cancel
                                    </button>
                                  </div>
                                ) : (
                                  <button
                                    type="button"
                                    disabled={busy}
                                    onClick={() => setConfirmOptDeleteId(opt.id)}
                                    className="rounded-lg px-2 py-1 text-xs font-semibold text-red-600 ring-1 ring-line hover:bg-red-500/10"
                                  >
                                    Delete
                                  </button>
                                )}
                              </div>
                            </>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            )}
          </section>
        </div>

        {/* Sticky footer */}
        <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-line bg-surface px-6 py-4">
          <button
            type="button"
            onClick={handleClose}
            className="rounded-full px-4 py-2 text-sm font-semibold text-fg-muted ring-1 ring-line transition hover:bg-fill"
          >
            {isEditing && savedNotice ? "Done" : "Cancel"}
          </button>
          {!activeDish && (
            <button
              type="button"
              disabled={saving || uploadingPhoto}
              onClick={() => submitDish(true)}
              className="rounded-full bg-plum-50 px-4 py-2 text-sm font-semibold text-plum-700 ring-1 ring-plum-300 transition hover:bg-plum-100 disabled:opacity-60"
            >
              {saving ? "Saving…" : "Save & add extras"}
            </button>
          )}
          <button
            type="button"
            disabled={saving || uploadingPhoto}
            onClick={() => submitDish(false)}
            className="rounded-full bg-plum-500 px-5 py-2 text-sm font-semibold text-white transition hover:bg-plum-700 disabled:opacity-60"
          >
            {saving ? "Saving…" : isEditing ? "Save changes" : "Create dish"}
          </button>
        </div>
      </aside>
    </div>
  );
}

