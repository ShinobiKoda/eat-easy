"use server";

import { randomUUID } from "node:crypto";
import { refresh, updateTag } from "next/cache";
import { z } from "zod";
import { CATALOG_TAG } from "@/features/catalog/data";
import { detectImageType } from "@/features/profile/avatar-utils";
import { requireRole } from "@/lib/auth";
import type { Json } from "@/lib/supabase/database.types";
import { createClient } from "@/lib/supabase/server";
import type { AdminMenuCategory, AdminMenuItem, AdminMenuOption } from "./menu-types";
import {
  ADMIN_MENU_ITEM_SELECT,
  type CategoryInput,
  categoryInputSchema,
  categoryUpdateSchema,
  type DishInput,
  dishInputSchema,
  extractMenuImageStoragePath,
  MAX_DISH_IMAGE_BYTES,
  type OptionInput,
  optionInputSchema,
  optionUpdateSchema,
  slugifyDishName,
  toAdminMenuItem,
} from "./menu-utils";

export type ActionResult = { error?: string; success?: string };
export type FieldErrors = Record<string, string[] | undefined>;
type SupabaseServerClient = Awaited<ReturnType<typeof createClient>>;

function dbError(error: { code?: string; message: string }, fallback: string) {
  if (error.code === "P0001") return { error: error.message };
  if (error.code === "23505") return { error: "That already exists" };
  if (error.code === "42501") return { error: "Admin permission required" };
  console.error("[admin]", error);
  return { error: fallback };
}

function zodFieldErrors(error: z.ZodError): FieldErrors {
  return z.flattenError(error).fieldErrors as FieldErrors;
}

async function removeMenuImageIfOwned(
  supabase: SupabaseServerClient,
  imageUrl: string | null,
  restaurantId: string,
) {
  const path = extractMenuImageStoragePath(imageUrl, restaurantId);
  if (!path) return;
  const { error } = await supabase.storage.from("menu-images").remove([path]);
  if (error) console.warn("[admin] menu image cleanup failed", error.message);
}

function invalidateCatalog() {
  updateTag(CATALOG_TAG);
  refresh();
}

// ── Quick Menu Edits ─────────────────────────────────────────────────────────
export async function setItemAvailability(itemId: string, isAvailable: boolean): Promise<ActionResult> {
  await requireRole("admin");
  const id = z.uuid().safeParse(itemId);
  if (!id.success) return { error: "Invalid item" };

  const supabase = await createClient();
  const { error } = await supabase.from("menu_items").update({ is_available: isAvailable }).eq("id", id.data);
  if (error) return dbError(error, "Couldn't update the item");
  invalidateCatalog();
  return {};
}

export async function setItemPrice(itemId: string, naira: number): Promise<ActionResult> {
  await requireRole("admin");
  const parsed = z.object({ id: z.uuid(), naira: z.number().finite().min(0).max(10_000_000) }).safeParse({ id: itemId, naira });
  if (!parsed.success) return { error: "Enter a valid price" };

  const supabase = await createClient();
  const { error } = await supabase
    .from("menu_items")
    .update({ price_kobo: Math.round(parsed.data.naira * 100) })
    .eq("id", parsed.data.id);
  if (error) return dbError(error, "Couldn't update the price");
  invalidateCatalog();
  return { success: "Saved" };
}

// ── Categories CRUD ──────────────────────────────────────────────────────────
export async function createCategory(
  input: CategoryInput,
): Promise<{ ok: true; category: AdminMenuCategory } | { ok: false; error: string }> {
  await requireRole("admin");
  const parsed = categoryInputSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Check category details" };
  }

  const supabase = await createClient();
  let sortOrder = parsed.data.sortOrder;
  if (sortOrder === undefined) {
    const { data: lastCat } = await supabase
      .from("menu_categories")
      .select("sort_order")
      .eq("restaurant_id", parsed.data.restaurantId)
      .order("sort_order", { ascending: false })
      .limit(1)
      .maybeSingle();
    sortOrder = Math.min(999, (lastCat?.sort_order ?? -10) + 10);
  }

  const { data, error } = await supabase
    .from("menu_categories")
    .insert({
      restaurant_id: parsed.data.restaurantId,
      name: parsed.data.name,
      sort_order: sortOrder,
    })
    .select("id, restaurant_id, name, sort_order")
    .single();

  if (error) {
    return {
      ok: false,
      error: error.code === "23505" ? "A category with that name already exists." : "Couldn't create category.",
    };
  }

  invalidateCatalog();
  return { ok: true, category: { ...data, item_count: 0 } };
}

export async function updateCategory(
  categoryId: string,
  input: { name: string; sortOrder: number },
): Promise<{ ok: true; category: { id: string; name: string; sort_order: number } } | { ok: false; error: string }> {
  await requireRole("admin");
  const id = z.uuid().safeParse(categoryId);
  if (!id.success) return { ok: false, error: "Invalid category" };

  const parsed = categoryUpdateSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Check category details" };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("menu_categories")
    .update({ name: parsed.data.name, sort_order: parsed.data.sortOrder })
    .eq("id", id.data)
    .select("id, name, sort_order")
    .single();

  if (error) {
    return {
      ok: false,
      error: error.code === "23505" ? "A category with that name already exists." : "Couldn't update category.",
    };
  }

  invalidateCatalog();
  return { ok: true, category: data };
}

export async function reorderCategory(
  categoryId: string,
  direction: "up" | "down",
): Promise<{ ok: true } | { ok: false; error: string }> {
  await requireRole("admin");
  const id = z.uuid().safeParse(categoryId);
  if (!id.success || (direction !== "up" && direction !== "down")) {
    return { ok: false, error: "Invalid reorder request" };
  }

  const supabase = await createClient();
  const { data: target, error: targetErr } = await supabase
    .from("menu_categories")
    .select("id, restaurant_id")
    .eq("id", id.data)
    .single();
  if (targetErr || !target) return { ok: false, error: "Category not found" };

  const { data: cats, error: listErr } = await supabase
    .from("menu_categories")
    .select("id, sort_order")
    .eq("restaurant_id", target.restaurant_id)
    .order("sort_order")
    .order("name");
  if (listErr || !cats) return { ok: false, error: "Couldn't load categories" };

  const idx = cats.findIndex((c) => c.id === id.data);
  const swapIdx = direction === "up" ? idx - 1 : idx + 1;
  if (idx === -1 || swapIdx < 0 || swapIdx >= cats.length) {
    return { ok: true };
  }

  // Re-index cleanly in steps of 10 so identical sort_order values still swap deterministically.
  const reordered = [...cats];
  const [moved] = reordered.splice(idx, 1);
  reordered.splice(swapIdx, 0, moved);

  const updates = reordered.map((c, position) =>
    supabase
      .from("menu_categories")
      .update({ sort_order: (position + 1) * 10 })
      .eq("id", c.id),
  );
  const results = await Promise.all(updates);
  const failed = results.find((r) => r.error);
  if (failed?.error) return { ok: false, error: "Couldn't save category order" };

  invalidateCatalog();
  return { ok: true };
}

export async function deleteCategory(categoryId: string): Promise<{ ok: true } | { ok: false; error: string }> {
  await requireRole("admin");
  const id = z.uuid().safeParse(categoryId);
  if (!id.success) return { ok: false, error: "Invalid category" };

  const supabase = await createClient();
  const { error } = await supabase.from("menu_categories").delete().eq("id", id.data);
  if (error) return { ok: false, error: dbError(error, "Couldn't delete category").error ?? "Couldn't delete category" };

  invalidateCatalog();
  return { ok: true };
}

// ── Dish Photo Storage ───────────────────────────────────────────────────────
export async function uploadDishImage(
  formData: FormData,
): Promise<{ ok: true; imageUrl: string } | { ok: false; error: string }> {
  await requireRole("admin");

  const restaurantIdParsed = z.uuid().safeParse(String(formData.get("restaurantId") ?? ""));
  if (!restaurantIdParsed.success) {
    return { ok: false, error: "Invalid restaurant" };
  }

  const entry = formData.get("image");
  if (!(entry instanceof File) || entry.size <= 0) {
    return { ok: false, error: "Choose an image to upload." };
  }
  if (entry.size > MAX_DISH_IMAGE_BYTES) {
    return { ok: false, error: "Image must be under 2 MB." };
  }

  const bytes = new Uint8Array(await entry.arrayBuffer());
  const detected = detectImageType(bytes);
  if (!detected) {
    return { ok: false, error: "Please upload a valid JPEG, PNG, or WebP image." };
  }

  const supabase = await createClient();
  const { data: restaurant } = await supabase
    .from("restaurants")
    .select("id")
    .eq("id", restaurantIdParsed.data)
    .maybeSingle();
  if (!restaurant) {
    return { ok: false, error: "Restaurant not found." };
  }

  const path = `${restaurant.id}/${randomUUID()}.${detected.ext}`;
  const { error: uploadError } = await supabase.storage.from("menu-images").upload(path, bytes, {
    contentType: detected.contentType,
    cacheControl: "31536000",
    upsert: false,
  });

  if (uploadError) {
    console.error("[admin] dish photo upload failed", uploadError);
    return { ok: false, error: "Couldn't upload dish photo. Please try again." };
  }

  const { data: pub } = supabase.storage.from("menu-images").getPublicUrl(path);
  return { ok: true, imageUrl: pub.publicUrl };
}

export async function discardUploadedDishImage(
  imageUrl: string,
  restaurantId: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  await requireRole("admin");
  const rId = z.uuid().safeParse(restaurantId);
  if (!rId.success) return { ok: false, error: "Invalid restaurant" };

  const path = extractMenuImageStoragePath(imageUrl, rId.data);
  if (!path) return { ok: true };

  const supabase = await createClient();
  // Never delete if any existing dish row currently references this image URL.
  const { count } = await supabase
    .from("menu_items")
    .select("id", { count: "exact", head: true })
    .eq("image_url", imageUrl);
  if ((count ?? 0) > 0) return { ok: true };

  await removeMenuImageIfOwned(supabase, imageUrl, rId.data);
  return { ok: true };
}

// ── Dishes CRUD ──────────────────────────────────────────────────────────────
export async function createMenuItem(
  input: DishInput,
): Promise<{ ok: true; item: AdminMenuItem } | { ok: false; error: string; fieldErrors?: FieldErrors }> {
  await requireRole("admin");
  const parsed = dishInputSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Check the dish details.",
      fieldErrors: zodFieldErrors(parsed.error),
    };
  }

  const data = parsed.data;
  const supabase = await createClient();

  if (data.categoryId) {
    const { data: cat } = await supabase
      .from("menu_categories")
      .select("id")
      .eq("id", data.categoryId)
      .eq("restaurant_id", data.restaurantId)
      .maybeSingle();
    if (!cat) {
      return {
        ok: false,
        error: "Selected category doesn't belong to this kitchen.",
        fieldErrors: { categoryId: ["Choose a category in this kitchen"] },
      };
    }
  }

  const explicitSlug = Boolean(data.slug);
  const baseSlug = data.slug ?? slugifyDishName(data.name);

  const attemptInsert = (slug: string) =>
    supabase
      .from("menu_items")
      .insert({
        restaurant_id: data.restaurantId,
        category_id: data.categoryId,
        slug,
        name: data.name,
        description: data.description,
        price_kobo: Math.round(data.priceNaira * 100),
        is_available: data.isAvailable,
        image_url: data.imageUrl,
        cuisine: data.cuisine,
        tags: data.tags,
        ingredients: data.ingredients,
        method: data.method,
        nutrition: data.nutrition as NonNullable<Json>,
      })
      .select(ADMIN_MENU_ITEM_SELECT)
      .single();

  let res = await attemptInsert(baseSlug);
  if (res.error?.code === "23505" && !explicitSlug) {
    const suffixed = `${baseSlug.slice(0, 56)}-${randomUUID().slice(0, 6)}`;
    res = await attemptInsert(suffixed);
  }

  if (res.error || !res.data) {
    if (res.error?.code === "23505") {
      return {
        ok: false,
        error: "That slug is already used in this kitchen.",
        fieldErrors: { slug: ["Choose a unique slug for this kitchen"] },
      };
    }
    return {
      ok: false,
      error: dbError(res.error ?? { message: "unknown" }, "Couldn't create dish.").error ?? "Couldn't create dish.",
    };
  }

  invalidateCatalog();
  return { ok: true, item: toAdminMenuItem(res.data) };
}

export async function updateMenuItem(
  itemId: string,
  input: DishInput,
): Promise<{ ok: true; item: AdminMenuItem } | { ok: false; error: string; fieldErrors?: FieldErrors }> {
  await requireRole("admin");
  const idParsed = z.uuid().safeParse(itemId);
  if (!idParsed.success) return { ok: false, error: "Invalid dish" };

  const parsed = dishInputSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Check the dish details.",
      fieldErrors: zodFieldErrors(parsed.error),
    };
  }

  const data = parsed.data;
  const supabase = await createClient();

  const { data: existing, error: fetchErr } = await supabase
    .from("menu_items")
    .select("id, restaurant_id, slug, image_url")
    .eq("id", idParsed.data)
    .single();
  if (fetchErr || !existing) {
    return { ok: false, error: "Dish not found." };
  }

  if (data.categoryId) {
    const { data: cat } = await supabase
      .from("menu_categories")
      .select("id")
      .eq("id", data.categoryId)
      .eq("restaurant_id", existing.restaurant_id)
      .maybeSingle();
    if (!cat) {
      return {
        ok: false,
        error: "Selected category doesn't belong to this kitchen.",
        fieldErrors: { categoryId: ["Choose a category in this kitchen"] },
      };
    }
  }

  const { data: updated, error: updateErr } = await supabase
    .from("menu_items")
    .update({
      category_id: data.categoryId,
      slug: data.slug ?? existing.slug,
      name: data.name,
      description: data.description,
      price_kobo: Math.round(data.priceNaira * 100),
      is_available: data.isAvailable,
      image_url: data.imageUrl,
      cuisine: data.cuisine,
      tags: data.tags,
      ingredients: data.ingredients,
      method: data.method,
      nutrition: data.nutrition as NonNullable<Json>,
    })
    .eq("id", existing.id)
    .select(ADMIN_MENU_ITEM_SELECT)
    .single();

  if (updateErr || !updated) {
    if (updateErr?.code === "23505") {
      return {
        ok: false,
        error: "That slug is already used in this kitchen.",
        fieldErrors: { slug: ["Choose a unique slug for this kitchen"] },
      };
    }
    return {
      ok: false,
      error: dbError(updateErr ?? { message: "unknown" }, "Couldn't save dish changes.").error ?? "Couldn't save dish changes.",
    };
  }

  if (existing.image_url && existing.image_url !== data.imageUrl) {
    await removeMenuImageIfOwned(supabase, existing.image_url, existing.restaurant_id);
  }

  invalidateCatalog();
  return { ok: true, item: toAdminMenuItem(updated) };
}

export async function deleteMenuItem(itemId: string): Promise<{ ok: true } | { ok: false; error: string }> {
  await requireRole("admin");
  const idParsed = z.uuid().safeParse(itemId);
  if (!idParsed.success) return { ok: false, error: "Invalid dish" };

  const supabase = await createClient();
  const { data: existing, error: fetchErr } = await supabase
    .from("menu_items")
    .select("id, restaurant_id, image_url")
    .eq("id", idParsed.data)
    .single();
  if (fetchErr || !existing) return { ok: false, error: "Dish not found." };

  const { error: deleteErr } = await supabase.from("menu_items").delete().eq("id", existing.id);
  if (deleteErr) {
    return { ok: false, error: dbError(deleteErr, "Couldn't delete dish.").error ?? "Couldn't delete dish." };
  }

  await removeMenuImageIfOwned(supabase, existing.image_url, existing.restaurant_id);
  invalidateCatalog();
  return { ok: true };
}

// ── Add-On Options CRUD ──────────────────────────────────────────────────────
export async function createMenuOption(
  input: OptionInput,
): Promise<{ ok: true; option: AdminMenuOption } | { ok: false; error: string }> {
  await requireRole("admin");
  const parsed = optionInputSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Check add-on details" };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("menu_item_options")
    .insert({
      menu_item_id: parsed.data.menuItemId,
      name: parsed.data.name,
      price_kobo: Math.round(parsed.data.priceNaira * 100),
      is_available: parsed.data.isAvailable,
      sort_order: parsed.data.sortOrder,
    })
    .select("id, menu_item_id, name, price_kobo, is_available, sort_order")
    .single();

  if (error || !data) {
    return { ok: false, error: dbError(error ?? { message: "unknown" }, "Couldn't add option.").error ?? "Couldn't add option." };
  }

  invalidateCatalog();
  return { ok: true, option: data };
}

export async function updateMenuOption(
  optionId: string,
  input: { name: string; priceNaira: number; isAvailable: boolean; sortOrder: number },
): Promise<{ ok: true; option: AdminMenuOption } | { ok: false; error: string }> {
  await requireRole("admin");
  const idParsed = z.uuid().safeParse(optionId);
  if (!idParsed.success) return { ok: false, error: "Invalid add-on" };

  const parsed = optionUpdateSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Check add-on details" };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("menu_item_options")
    .update({
      name: parsed.data.name,
      price_kobo: Math.round(parsed.data.priceNaira * 100),
      is_available: parsed.data.isAvailable,
      sort_order: parsed.data.sortOrder,
    })
    .eq("id", idParsed.data)
    .select("id, menu_item_id, name, price_kobo, is_available, sort_order")
    .single();

  if (error || !data) {
    return { ok: false, error: dbError(error ?? { message: "unknown" }, "Couldn't update add-on.").error ?? "Couldn't update add-on." };
  }

  invalidateCatalog();
  return { ok: true, option: data };
}

export async function deleteMenuOption(optionId: string): Promise<{ ok: true } | { ok: false; error: string }> {
  await requireRole("admin");
  const idParsed = z.uuid().safeParse(optionId);
  if (!idParsed.success) return { ok: false, error: "Invalid add-on" };

  const supabase = await createClient();
  const { error } = await supabase.from("menu_item_options").delete().eq("id", idParsed.data);
  if (error) {
    return { ok: false, error: dbError(error, "Couldn't delete add-on.").error ?? "Couldn't delete add-on." };
  }

  invalidateCatalog();
  return { ok: true };
}

// ── Users ────────────────────────────────────────────────────────────────────
export async function setUserRole(userId: string, role: string): Promise<ActionResult> {
  await requireRole("admin");
  const parsed = z.object({ id: z.uuid(), role: z.enum(["customer", "staff", "admin"]) }).safeParse({ id: userId, role });
  if (!parsed.success) return { error: "Invalid role" };

  const supabase = await createClient();
  const { error } = await supabase.rpc("set_user_role", { p_user_id: parsed.data.id, p_role: parsed.data.role });
  if (error) return dbError(error, "Couldn't change the role");
  refresh();
  return {};
}

// ── Promo codes ──────────────────────────────────────────────────────────────
const promoSchema = z.object({
  code: z.string().trim().toUpperCase().regex(/^[A-Z0-9-]{4,32}$/, "4–32 letters, numbers or dashes"),
  description: z.string().trim().min(3, "Describe the offer").max(120),
  percentOff: z.coerce.number().int().min(1, "1–100").max(100, "1–100"),
  maxDiscountNaira: z.coerce.number().min(0).max(10_000_000).optional(),
  minSubtotalNaira: z.coerce.number().min(0).max(10_000_000).default(0),
  usageLimit: z.coerce.number().int().min(1).max(1_000_000).optional(),
  expiresAt: z.coerce.date().refine((d) => d > new Date(), "Pick a future date"),
});

export type PromoFormState = ActionResult & { fieldErrors?: Record<string, string[] | undefined> };

const blankToUndefined = (v: FormDataEntryValue | null) => (v === null || v === "" ? undefined : v);

export async function createPromo(_: PromoFormState, formData: FormData): Promise<PromoFormState> {
  await requireRole("admin");
  const parsed = promoSchema.safeParse({
    code: formData.get("code"),
    description: formData.get("description"),
    percentOff: formData.get("percentOff"),
    maxDiscountNaira: blankToUndefined(formData.get("maxDiscountNaira")),
    minSubtotalNaira: blankToUndefined(formData.get("minSubtotalNaira")),
    usageLimit: blankToUndefined(formData.get("usageLimit")),
    expiresAt: formData.get("expiresAt"),
  });
  if (!parsed.success) return { fieldErrors: z.flattenError(parsed.error).fieldErrors };

  const p = parsed.data;
  const supabase = await createClient();
  const { error } = await supabase.from("coupons").insert({
    code: p.code,
    kind: "promo",
    description: p.description,
    percent_off: p.percentOff,
    max_discount_kobo: p.maxDiscountNaira === undefined ? null : Math.round(p.maxDiscountNaira * 100),
    min_subtotal_kobo: Math.round(p.minSubtotalNaira * 100),
    usage_limit: p.usageLimit ?? null,
    expires_at: p.expiresAt.toISOString(),
  });
  if (error) return dbError(error, "Couldn't create the code");
  refresh();
  return { success: `${p.code} is live` };
}

export async function endPromo(couponId: string): Promise<ActionResult> {
  await requireRole("admin");
  const id = z.uuid().safeParse(couponId);
  if (!id.success) return { error: "Invalid code" };

  const supabase = await createClient();
  // starts_at must stay before expires_at (table check), so end it "now" only if it already started.
  const { error } = await supabase
    .from("coupons")
    .update({ expires_at: new Date().toISOString() })
    .eq("id", id.data)
    .lte("starts_at", new Date().toISOString());
  if (error) return dbError(error, "Couldn't end the code");
  refresh();
  return {};
}
