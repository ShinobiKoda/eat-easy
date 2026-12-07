"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { byUser, rateLimit } from "@/lib/rate-limit";
import { createClient } from "@/lib/supabase/server";
import type { GroupSessionStatus } from "./data";
import { addGroupItemSchema, createGroupSchema } from "./group-utils";

export async function createGroupSession(input: {
  restaurantId: string;
  title?: string;
}): Promise<{ ok: true; code: string } | { ok: false; error: string }> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Please log in to start a group order." };

  const parsed = createGroupSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid group order details." };
  }

  const limit = await rateLimit("group.create", [byUser(user.id)], { limit: 10, windowSeconds: 10 * 60 });
  if (!limit.ok) return { ok: false, error: limit.message };

  try {
    const supabase = await createClient();
    const { data, error } = await supabase.rpc("create_group_session", {
      p_restaurant_id: parsed.data.restaurantId,
      p_title: parsed.data.title || undefined,
    });

    if (error) {
      if (error.code === "P0001") return { ok: false, error: error.message };
      console.error("[group] create failed", error);
      return { ok: false, error: "Couldn't create group order. Please try again." };
    }

    refresh();
    return { ok: true, code: data.code };
  } catch (err) {
    console.error("[group] unexpected create error", err);
    return { ok: false, error: "Couldn't create group order. Please try again." };
  }
}

export async function addGroupItem(input: {
  sessionId: string;
  menuItemId: string;
  quantity: number;
  optionIds?: string[];
  note?: string;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Please log in to add dishes." };

  const parsed = addGroupItemSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid item." };
  }

  const limit = await rateLimit("group.item", [byUser(user.id)], { limit: 60, windowSeconds: 60 });
  if (!limit.ok) return { ok: false, error: limit.message };

  try {
    const supabase = await createClient();
    const { data: session, error: sessError } = await supabase
      .from("group_sessions")
      .select("id, restaurant_id, status, expires_at")
      .eq("id", parsed.data.sessionId)
      .maybeSingle();

    if (sessError || !session) {
      return { ok: false, error: "Group order not found." };
    }
    if (session.status !== "open" || Date.parse(session.expires_at) <= Date.now()) {
      return { ok: false, error: "This group order is locked or has expired." };
    }

    const { data: item, error: itemError } = await supabase
      .from("menu_items")
      .select("id, is_available")
      .eq("id", parsed.data.menuItemId)
      .eq("restaurant_id", session.restaurant_id)
      .maybeSingle();

    if (itemError || !item) return { ok: false, error: "That dish is not on this kitchen's menu." };
    if (!item.is_available) return { ok: false, error: "That dish is currently sold out." };

    const displayName = (user.fullName?.trim() || "Member").slice(0, 60);
    const { error: insertError } = await supabase.from("group_session_items").insert({
      session_id: parsed.data.sessionId,
      user_id: user.id,
      member_name: displayName,
      menu_item_id: parsed.data.menuItemId,
      quantity: parsed.data.quantity,
      option_ids: parsed.data.optionIds,
      note: parsed.data.note ?? null,
    });

    if (insertError) {
      if (insertError.code === "42501") {
        return { ok: false, error: "This group order is locked and cannot accept new items." };
      }
      console.error("[group] insert item failed", insertError);
      return { ok: false, error: "Couldn't add item to the group bag." };
    }

    refresh();
    return { ok: true };
  } catch (err) {
    console.error("[group] add item error", err);
    return { ok: false, error: "Couldn't add item to the group bag." };
  }
}

export async function updateGroupItemQuantity(input: {
  itemId: string;
  quantity: number;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Please log in to continue." };

  const id = z.uuid().safeParse(input.itemId);
  if (!id.success) return { ok: false, error: "Invalid item." };

  const supabase = await createClient();
  if (input.quantity <= 0) {
    const { error } = await supabase.from("group_session_items").delete().eq("id", id.data);
    if (error) return { ok: false, error: "Couldn't remove that item." };
    refresh();
    return { ok: true };
  }

  const safeQty = Math.min(20, Math.max(1, Math.floor(input.quantity)));
  const { error } = await supabase
    .from("group_session_items")
    .update({ quantity: safeQty })
    .eq("id", id.data);

  if (error) return { ok: false, error: "Couldn't update item quantity." };
  refresh();
  return { ok: true };
}

export async function setGroupSessionStatus(input: {
  sessionId: string;
  status: GroupSessionStatus;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Please log in to continue." };

  const id = z.uuid().safeParse(input.sessionId);
  if (!id.success) return { ok: false, error: "Invalid session." };

  const supabase = await createClient();
  const { error } = await supabase
    .from("group_sessions")
    .update({ status: input.status })
    .eq("id", id.data)
    .eq("host_user_id", user.id);

  if (error) {
    console.error("[group] status update failed", error);
    return { ok: false, error: "Couldn't update group status." };
  }

  refresh();
  return { ok: true };
}

