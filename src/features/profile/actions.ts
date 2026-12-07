"use server";

import { randomUUID } from "node:crypto";
import type { PostgrestError } from "@supabase/supabase-js";
import { refresh } from "next/cache";
import { z } from "zod";
import type { FormState } from "@/features/auth/actions";
import { getCurrentUser } from "@/lib/auth";
import { byIp, byUser, rateLimit } from "@/lib/rate-limit";
import { createClient } from "@/lib/supabase/server";
import type { SavedAddress } from "./data";
import {
  addressSchema,
  changePasswordSchema,
  MAX_AVATAR_BYTES,
  profileDetailsSchema,
  setPasswordSchema,
} from "./schemas";

type DetectedImage = {
  ext: "jpg" | "png" | "webp";
  contentType: "image/jpeg" | "image/png" | "image/webp";
};

function fieldErrors(error: z.ZodError) {
  return z.flattenError(error).fieldErrors as Record<string, string[] | undefined>;
}

/** Verify image format from file magic bytes rather than trusting the client MIME type. */
function detectImageType(bytes: Uint8Array): DetectedImage | null {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return { ext: "jpg", contentType: "image/jpeg" };
  }
  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return { ext: "png", contentType: "image/png" };
  }
  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return { ext: "webp", contentType: "image/webp" };
  }
  return null;
}

/**
 * Extracts the storage object key only if the URL points inside this user's folder
 * in our own `avatars` bucket (never touches external OAuth avatar URLs).
 */
function extractAvatarStoragePath(avatarUrl: string | null, userId: string): string | null {
  if (!avatarUrl) return null;
  try {
    const { pathname } = new URL(avatarUrl);
    const prefix = `/storage/v1/object/public/avatars/${userId}/`;
    const idx = pathname.indexOf(prefix);
    if (idx === -1) return null;
    const filename = decodeURIComponent(pathname.slice(idx + prefix.length));
    if (!filename || filename.includes("/") || filename.includes("..")) return null;
    return `${userId}/${filename}`;
  } catch {
    return null;
  }
}

function addressDbError(error: PostgrestError, fallback: string): string {
  if (error.code === "42501") return "Please log in to continue.";
  if (error.code === "P0001") return error.message;
  console.error("[profile] address rpc failed", error);
  return fallback;
}

export async function updateProfileDetails(_: FormState, formData: FormData): Promise<FormState> {
  const user = await getCurrentUser();
  if (!user) return { error: "Please log in to continue." };

  const values = {
    fullName: String(formData.get("fullName") ?? ""),
    phone: String(formData.get("phone") ?? ""),
  };

  const limit = await rateLimit("profile.update", [byUser(user.id)], { limit: 20, windowSeconds: 10 * 60 });
  if (!limit.ok) return { error: limit.message, values };

  const parsed = profileDetailsSchema.safeParse(values);
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error), values };

  const supabase = await createClient();
  const { error } = await supabase
    .from("profiles")
    .update({ full_name: parsed.data.fullName, phone: parsed.data.phone })
    .eq("id", user.id);

  if (error) {
    console.error("[profile] update details failed", error);
    return { error: "Couldn't save your profile details. Please try again.", values };
  }

  refresh();
  return {
    success: "Profile updated",
    values: { fullName: parsed.data.fullName, phone: parsed.data.phone ?? "" },
  };
}

export async function uploadAvatar(
  formData: FormData,
): Promise<{ ok: true; avatarUrl: string } | { ok: false; error: string }> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Please log in to continue." };

  const limit = await rateLimit("profile.avatar", [byUser(user.id)], { limit: 10, windowSeconds: 15 * 60 });
  if (!limit.ok) return { ok: false, error: limit.message };

  const entry = formData.get("avatar");
  if (!(entry instanceof File) || entry.size <= 0) {
    return { ok: false, error: "Choose an image to upload." };
  }
  if (entry.size > MAX_AVATAR_BYTES) {
    return { ok: false, error: "Image must be under 2 MB." };
  }

  const bytes = new Uint8Array(await entry.arrayBuffer());
  const detected = detectImageType(bytes);
  if (!detected) {
    return { ok: false, error: "Please upload a valid JPEG, PNG, or WebP image." };
  }

  const supabase = await createClient();
  const { data: current } = await supabase.from("profiles").select("avatar_url").eq("id", user.id).single();
  const previousUrl = current?.avatar_url ?? null;

  const path = `${user.id}/${randomUUID()}.${detected.ext}`;
  const { error: uploadError } = await supabase.storage.from("avatars").upload(path, bytes, {
    contentType: detected.contentType,
    cacheControl: "31536000",
    upsert: false,
  });

  if (uploadError) {
    console.error("[profile] avatar upload failed", uploadError);
    return { ok: false, error: "Couldn't upload your photo. Please try again." };
  }

  const { data: pub } = supabase.storage.from("avatars").getPublicUrl(path);
  const avatarUrl = pub.publicUrl;

  const { error: updateError } = await supabase.from("profiles").update({ avatar_url: avatarUrl }).eq("id", user.id);
  if (updateError) {
    console.error("[profile] avatar profile update failed", updateError);
    // Roll back the uploaded file so failed updates never leave orphans in storage.
    await supabase.storage.from("avatars").remove([path]).catch(() => {});
    return { ok: false, error: "Couldn't save your photo. Please try again." };
  }

  const oldPath = extractAvatarStoragePath(previousUrl, user.id);
  if (oldPath && oldPath !== path) {
    const { error: removeError } = await supabase.storage.from("avatars").remove([oldPath]);
    if (removeError) console.warn("[profile] old avatar cleanup failed", removeError.message);
  }

  refresh();
  return { ok: true, avatarUrl };
}

export async function removeAvatar(): Promise<{ ok: true } | { ok: false; error: string }> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Please log in to continue." };

  const limit = await rateLimit("profile.avatar", [byUser(user.id)], { limit: 10, windowSeconds: 15 * 60 });
  if (!limit.ok) return { ok: false, error: limit.message };

  const supabase = await createClient();
  const { data: current } = await supabase.from("profiles").select("avatar_url").eq("id", user.id).single();
  const previousUrl = current?.avatar_url ?? null;

  const { error } = await supabase.from("profiles").update({ avatar_url: null }).eq("id", user.id);
  if (error) {
    console.error("[profile] avatar remove failed", error);
    return { ok: false, error: "Couldn't remove your photo. Please try again." };
  }

  const oldPath = extractAvatarStoragePath(previousUrl, user.id);
  if (oldPath) {
    const { error: removeError } = await supabase.storage.from("avatars").remove([oldPath]);
    if (removeError) console.warn("[profile] old avatar cleanup failed", removeError.message);
  }

  refresh();
  return { ok: true };
}

export async function changePassword(_: FormState, formData: FormData): Promise<FormState> {
  const user = await getCurrentUser();
  if (!user) return { error: "Please log in to continue." };

  const limit = await rateLimit("profile.change-password", [byUser(user.id), byIp()], {
    limit: 5,
    windowSeconds: 15 * 60,
  });
  if (!limit.ok) return { error: limit.message };

  const supabase = await createClient();
  const { data: authData, error: authError } = await supabase.auth.getUser();
  if (authError || !authData.user) {
    return { error: "Please log in again to update your password." };
  }

  const hasPassword = (authData.user.identities ?? []).some((i) => i.provider === "email");
  const raw = Object.fromEntries(formData);

  if (hasPassword) {
    const parsed = changePasswordSchema.safeParse(raw);
    if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };

    const { error: verifyError } = await supabase.auth.signInWithPassword({
      email: user.email,
      password: parsed.data.currentPassword,
    });
    if (verifyError) {
      return { fieldErrors: { currentPassword: ["Current password is incorrect"] } };
    }

    const { error: updateError } = await supabase.auth.updateUser({ password: parsed.data.password });
    if (updateError) {
      if (updateError.code === "same_password") {
        return { fieldErrors: { password: ["Choose a different password"] } };
      }
      if (updateError.code === "weak_password") {
        return { fieldErrors: { password: ["Choose a stronger password"] } };
      }
      if (updateError.code === "reauthentication_needed") {
        return { error: "For security, please sign out and sign back in, or use Forgot password." };
      }
      console.error("[profile] password update failed", updateError);
      return { error: "We couldn't update your password. Please try again." };
    }

    refresh();
    return { success: "Password updated" };
  }

  const parsed = setPasswordSchema.safeParse(raw);
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };

  const { error: updateError } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (updateError) {
    if (updateError.code === "weak_password") {
      return { fieldErrors: { password: ["Choose a stronger password"] } };
    }
    if (updateError.code === "reauthentication_needed") {
      return { error: "For security, please sign out and sign back in to add a password." };
    }
    console.error("[profile] set password failed", updateError);
    return { error: "We couldn't add a password. Please try again." };
  }

  refresh();
  return { success: "Password added to your account" };
}

export async function saveAddress(input: {
  id?: string;
  label: string;
  line: string;
  isDefault?: boolean;
  latitude?: number | null;
  longitude?: number | null;
}): Promise<{ ok: true; address: SavedAddress } | { ok: false; error: string; fieldErrors?: Record<string, string[] | undefined> }> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Please log in to continue." };

  const limit = await rateLimit("profile.address", [byUser(user.id)], { limit: 30, windowSeconds: 10 * 60 });
  if (!limit.ok) return { ok: false, error: limit.message };

  const parsed = addressSchema.safeParse(input);
  if (!parsed.success) {
    const fe = fieldErrors(parsed.error);
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Check the address details.",
      fieldErrors: fe,
    };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("save_address", {
    p_id: parsed.data.id ?? undefined,
    p_label: parsed.data.label,
    p_line: parsed.data.line,
    p_is_default: parsed.data.isDefault,
  });

  if (error) {
    return { ok: false, error: addressDbError(error, "Couldn't save that address. Please try again.") };
  }

  if (parsed.data.latitude !== undefined || parsed.data.longitude !== undefined) {
    const { error: coordsError } = await supabase
      .from("addresses")
      .update({
        latitude: parsed.data.latitude ?? null,
        longitude: parsed.data.longitude ?? null,
      })
      .eq("id", data.id);
    if (coordsError) console.warn("[profile] address coords update failed", coordsError.message);
  }

  refresh();
  return {
    ok: true,
    address: {
      id: data.id,
      label: data.label,
      line: data.line,
      isDefault: data.is_default,
    },
  };
}

export async function setDefaultAddress(addressId: string): Promise<{ ok: true } | { ok: false; error: string }> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Please log in to continue." };

  const id = z.uuid().safeParse(addressId);
  if (!id.success) return { ok: false, error: "Invalid address." };

  const limit = await rateLimit("profile.address", [byUser(user.id)], { limit: 30, windowSeconds: 10 * 60 });
  if (!limit.ok) return { ok: false, error: limit.message };

  const supabase = await createClient();
  const { error } = await supabase.rpc("set_default_address", { p_address_id: id.data });
  if (error) return { ok: false, error: addressDbError(error, "Couldn't update default address.") };

  refresh();
  return { ok: true };
}

export async function deleteAddress(addressId: string): Promise<{ ok: true } | { ok: false; error: string }> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Please log in to continue." };

  const id = z.uuid().safeParse(addressId);
  if (!id.success) return { ok: false, error: "Invalid address." };

  const limit = await rateLimit("profile.address", [byUser(user.id)], { limit: 30, windowSeconds: 10 * 60 });
  if (!limit.ok) return { ok: false, error: limit.message };

  const supabase = await createClient();
  const { error } = await supabase.rpc("delete_address", { p_address_id: id.data });
  if (error) return { ok: false, error: addressDbError(error, "Couldn't delete that address.") };

  refresh();
  return { ok: true };
}

