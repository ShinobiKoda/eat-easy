import { z } from "zod";
import type { AdminMenuItem, AdminMenuNutrition, AdminMenuOption } from "./menu-types";

export const MAX_DISH_IMAGE_BYTES = 2 * 1024 * 1024;
export const MAX_RAW_DISH_IMAGE_BYTES = 12 * 1024 * 1024;
export const DISH_SLUG_REGEX = /^[a-z0-9]+(-[a-z0-9]+)*$/;
export const ADMIN_MENU_ITEM_SELECT =
  "id, restaurant_id, category_id, slug, name, description, price_kobo, is_available, image_url, cuisine, tags, ingredients, method, nutrition, rating, review_count, menu_categories (name), menu_item_options (id, menu_item_id, name, price_kobo, is_available, sort_order)";

/**
 * Generates a URL-safe slug matching the database `menu_items` constraint
 * (`^[a-z0-9]+(-[a-z0-9]+)*$`).
 */
export function slugifyDishName(name: string): string {
  const normalized = name
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64)
    .replace(/-+$/g, "");
  return normalized || "dish";
}

/**
 * Splits a comma- or newline-delimited list into deduplicated lowercase tags.
 */
export function parseTagList(raw: string): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const part of raw.split(/[,\n]/)) {
    const tag = part.trim().toLowerCase().replace(/\s+/g, "-").slice(0, 32);
    if (!tag || seen.has(tag)) continue;
    seen.add(tag);
    out.push(tag);
    if (out.length >= 15) break;
  }
  return out;
}

/**
 * Splits a newline-delimited field into trimmed items, stripping optional bullet
 * or numbered list prefixes (`- `, `* `, `• `, `1. `).
 */
export function parseLineList(raw: string, maxItems = 40): string[] {
  const out: string[] = [];
  for (const rawLine of raw.split(/\r?\n/)) {
    const line = rawLine
      .trim()
      .replace(/^(?:[-*•]\s+|\d+[.)]\s+)/, "")
      .trim()
      .slice(0, 240);
    if (!line) continue;
    out.push(line);
    if (out.length >= maxItems) break;
  }
  return out;
}

/**
 * Extracts the storage object key only when `imageUrl` lives inside our own
 * `menu-images` bucket (never touches Unsplash, TheMealDB, or other buckets).
 */
export function extractMenuImageStoragePath(imageUrl: string | null, restaurantId?: string): string | null {
  if (!imageUrl) return null;
  try {
    const { pathname } = new URL(imageUrl);
    const prefix = "/storage/v1/object/public/menu-images/";
    const idx = pathname.indexOf(prefix);
    if (idx === -1) return null;
    const rest = decodeURIComponent(pathname.slice(idx + prefix.length));
    const segments = rest.split("/");
    if (segments.length !== 2) return null;
    const [folder, filename] = segments;
    if (!folder || !filename || folder.includes("..") || filename.includes("..")) return null;
    if (restaurantId && folder !== restaurantId) return null;
    return `${folder}/${filename}`;
  } catch {
    return null;
  }
}

/**
 * Guards client server-action calls against stalled connections on flaky networks.
 */
export async function withActionTimeout<T>(promise: Promise<T>, ms = 18_000): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error("Request timed out. Check your connection and try again.")), ms);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

const optionalTrimmed = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .nullish()
    .transform((v) => (v && v.length > 0 ? v : null));

const optionalHttpUrl = z
  .string()
  .trim()
  .max(1000, "Image URL is too long")
  .nullish()
  .transform((v) => (v && v.length > 0 ? v : null))
  .refine(
    (v) => {
      if (!v) return true;
      try {
        const parsed = new URL(v);
        return parsed.protocol === "https:" || parsed.protocol === "http:";
      } catch {
        return false;
      }
    },
    { message: "Enter a valid http or https image URL" },
  );

const optionalNutritionNumber = z
  .union([z.number(), z.string(), z.null()])
  .optional()
  .transform((val) => {
    if (val === null || val === undefined || val === "") return undefined;
    const num = typeof val === "number" ? val : Number(val);
    return Number.isFinite(num) ? Math.round(num) : Number.NaN;
  })
  .refine((v) => v === undefined || (Number.isInteger(v) && v >= 0 && v <= 10_000), {
    message: "Nutrition numbers must be between 0 and 10,000",
  });

export const nutritionInputSchema = z
  .object({
    kcal: optionalNutritionNumber,
    grams: optionalNutritionNumber,
    protein: optionalNutritionNumber,
    carbs: optionalNutritionNumber,
    fat: optionalNutritionNumber,
  })
  .optional()
  .transform((n): AdminMenuNutrition => {
    if (!n) return {};
    const out: AdminMenuNutrition = {};
    if (n.kcal !== undefined) out.kcal = n.kcal;
    if (n.grams !== undefined) out.grams = n.grams;
    if (n.protein !== undefined) out.protein = n.protein;
    if (n.carbs !== undefined) out.carbs = n.carbs;
    if (n.fat !== undefined) out.fat = n.fat;
    return out;
  });

export const categoryInputSchema = z.object({
  restaurantId: z.uuid("Invalid restaurant"),
  name: z.string().trim().min(2, "Category name must be at least 2 characters").max(60, "Keep under 60 characters"),
  sortOrder: z.number().int().min(0).max(999).optional(),
});

export const categoryUpdateSchema = z.object({
  name: z.string().trim().min(2, "Category name must be at least 2 characters").max(60, "Keep under 60 characters"),
  sortOrder: z.number().int().min(0).max(999),
});

export const dishInputSchema = z.object({
  restaurantId: z.uuid("Invalid restaurant"),
  categoryId: z
    .string()
    .nullish()
    .transform((v) => (v && v.length > 0 ? v : null))
    .refine((v) => v === null || z.uuid().safeParse(v).success, { message: "Invalid category" }),
  name: z.string().trim().min(2, "Dish name must be at least 2 characters").max(120, "Keep under 120 characters"),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .max(80, "Slug must be 80 characters or less")
    .nullish()
    .transform((v) => (v && v.length > 0 ? v : null))
    .refine((v) => v === null || DISH_SLUG_REGEX.test(v), {
      message: "Slug can only use lowercase letters, numbers, and single dashes",
    }),
  description: optionalTrimmed(600),
  priceNaira: z.number().finite("Enter a valid price").min(0, "Price cannot be negative").max(10_000_000, "Price is too high"),
  cuisine: optionalTrimmed(60),
  isAvailable: z.boolean().default(true),
  imageUrl: optionalHttpUrl,
  tags: z.array(z.string().trim().min(1).max(32)).max(15).default([]),
  ingredients: z.array(z.string().trim().min(1).max(160)).max(50).default([]),
  method: z.array(z.string().trim().min(1).max(240)).max(30).default([]),
  nutrition: nutritionInputSchema,
});

export const optionInputSchema = z.object({
  menuItemId: z.uuid("Invalid dish"),
  name: z.string().trim().min(1, "Add-on name is required").max(80, "Keep under 80 characters"),
  priceNaira: z.number().finite("Enter a valid price").min(0, "Price cannot be negative").max(1_000_000, "Price is too high"),
  isAvailable: z.boolean().default(true),
  sortOrder: z.number().int().min(0).max(999).default(0),
});

export const optionUpdateSchema = z.object({
  name: z.string().trim().min(1, "Add-on name is required").max(80, "Keep under 80 characters"),
  priceNaira: z.number().finite("Enter a valid price").min(0, "Price cannot be negative").max(1_000_000, "Price is too high"),
  isAvailable: z.boolean(),
  sortOrder: z.number().int().min(0).max(999),
});

export type DishInput = z.input<typeof dishInputSchema>;
export type CategoryInput = z.input<typeof categoryInputSchema>;
export type OptionInput = z.input<typeof optionInputSchema>;

type RawNutrition = Record<string, unknown> | null | undefined;

export function normalizeNutrition(raw: RawNutrition): AdminMenuNutrition {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const out: AdminMenuNutrition = {};
  for (const key of ["kcal", "grams", "protein", "carbs", "fat"] as const) {
    const val = raw[key];
    if (typeof val === "number" && Number.isFinite(val)) out[key] = val;
  }
  return out;
}

export type RawAdminMenuItemRow = {
  id: string;
  restaurant_id: string;
  category_id: string | null;
  slug: string;
  name: string;
  description: string | null;
  price_kobo: number;
  is_available: boolean;
  image_url: string | null;
  cuisine: string | null;
  tags: string[] | null;
  ingredients: string[] | null;
  method: string[] | null;
  nutrition: unknown;
  rating: number;
  review_count: number;
  menu_categories: { name: string } | null;
  menu_item_options: AdminMenuOption[] | null;
};

export function toAdminMenuItem(row: RawAdminMenuItemRow): AdminMenuItem {
  const options = [...(row.menu_item_options ?? [])].sort(
    (a, b) => a.sort_order - b.sort_order || a.name.localeCompare(b.name),
  );
  return {
    id: row.id,
    restaurant_id: row.restaurant_id,
    category_id: row.category_id,
    category_name: row.menu_categories?.name ?? null,
    slug: row.slug,
    name: row.name,
    description: row.description,
    price_kobo: row.price_kobo,
    is_available: row.is_available,
    image_url: row.image_url,
    cuisine: row.cuisine,
    tags: row.tags ?? [],
    ingredients: row.ingredients ?? [],
    method: row.method ?? [],
    nutrition: normalizeNutrition(row.nutrition as RawNutrition),
    rating: Number(row.rating),
    review_count: row.review_count,
    options,
  };
}
