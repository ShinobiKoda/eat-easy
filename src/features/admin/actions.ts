"use server";

import { refresh, updateTag } from "next/cache";
import { z } from "zod";
import { CATALOG_TAG } from "@/features/catalog/data";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export type ActionResult = { error?: string; success?: string };

function dbError(error: { code?: string; message: string }, fallback: string) {
  if (error.code === "P0001") return { error: error.message };
  if (error.code === "23505") return { error: "That already exists" };
  console.error("[admin]", error);
  return { error: fallback };
}

// ── Menu ─────────────────────────────────────────────────────────────────────
export async function setItemAvailability(itemId: string, isAvailable: boolean): Promise<ActionResult> {
  await requireRole("admin");
  const id = z.uuid().safeParse(itemId);
  if (!id.success) return { error: "Invalid item" };

  const supabase = await createClient();
  const { error } = await supabase.from("menu_items").update({ is_available: isAvailable }).eq("id", id.data);
  if (error) return dbError(error, "Couldn't update the item");
  updateTag(CATALOG_TAG);
  return {};
}

export async function setItemPrice(itemId: string, naira: number): Promise<ActionResult> {
  await requireRole("admin");
  const parsed = z.object({ id: z.uuid(), naira: z.number().min(0).max(10_000_000) }).safeParse({ id: itemId, naira });
  if (!parsed.success) return { error: "Enter a valid price" };

  const supabase = await createClient();
  const { error } = await supabase
    .from("menu_items")
    .update({ price_kobo: Math.round(parsed.data.naira * 100) })
    .eq("id", parsed.data.id);
  if (error) return dbError(error, "Couldn't update the price");
  updateTag(CATALOG_TAG);
  return { success: "Saved" };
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
