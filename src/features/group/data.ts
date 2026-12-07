import "server-only";

import { getMenu, getRestaurants, type Menu } from "@/features/catalog/data";
import { requireUser } from "@/lib/auth";
import { paginateMeta } from "@/lib/pagination";
import { createClient } from "@/lib/supabase/server";
import { normalizeGroupCode, type GroupBagRow } from "./group-utils";

export const GROUP_SESSIONS_PAGE_SIZE = 8;

export type GroupSessionStatus = "open" | "locked" | "checked_out" | "cancelled";

export type GroupSessionSummary = {
  id: string;
  code: string;
  title: string;
  status: GroupSessionStatus;
  isHost: boolean;
  expiresAt: string;
  createdAt: string;
  restaurantName: string;
  restaurantSlug: string;
  memberCount: number;
  itemCount: number;
};

export type GroupRoomData =
  | {
      ok: true;
      currentUserId: string;
      isHost: boolean;
      serverNowMs: number;
      session: {
        id: string;
        code: string;
        title: string;
        status: GroupSessionStatus;
        hostUserId: string;
        expiresAt: string;
      };
      members: { userId: string; displayName: string; joinedAt: string }[];
      items: GroupBagRow[];
      menu: Menu;
    }
  | {
      ok: false;
      reason: "invalid" | "not_found" | "expired" | "closed" | "full" | "error";
      message: string;
    };

export async function getMyGroupSessionsPage({
  page = 1,
  pageSize = GROUP_SESSIONS_PAGE_SIZE,
}: {
  page?: number;
  pageSize?: number;
} = {}) {
  const user = await requireUser();
  const supabase = await createClient();
  const serverNowMs = Date.now();

  const buildQuery = (from: number, to: number) =>
    supabase
      .from("group_sessions")
      .select(
        `id, code, title, status, host_user_id, expires_at, created_at,
         restaurants (name, slug),
         group_session_members (user_id),
         group_session_items (quantity)`,
        { count: "exact" },
      )
      .order("created_at", { ascending: false })
      .range(from, to);

  const initialFrom = (Math.max(1, page) - 1) * pageSize;
  const initialTo = initialFrom + pageSize - 1;

  const [restaurants, firstRes] = await Promise.all([
    getRestaurants(),
    buildQuery(initialFrom, initialTo),
  ]);
  if (firstRes.error) throw firstRes.error;

  const total = firstRes.count ?? 0;
  const meta = paginateMeta(total, page, pageSize);
  let rows = firstRes.data;

  if (total > 0 && meta.page !== Math.max(1, page)) {
    const clampedRes = await buildQuery(meta.from, meta.to);
    if (clampedRes.error) throw clampedRes.error;
    rows = clampedRes.data;
  }

  const sessions: GroupSessionSummary[] = rows.map((row) => ({
    id: row.id,
    code: row.code,
    title: row.title,
    status: row.status as GroupSessionStatus,
    isHost: row.host_user_id === user.id,
    expiresAt: row.expires_at,
    createdAt: row.created_at,
    restaurantName: row.restaurants?.name ?? "Kitchen",
    restaurantSlug: row.restaurants?.slug ?? "",
    memberCount: row.group_session_members.length,
    itemCount: row.group_session_items.reduce((sum, i) => sum + i.quantity, 0),
  }));

  return {
    sessions,
    restaurants: restaurants.map((r) => ({ id: r.id, name: r.name, slug: r.slug })),
    total: meta.total,
    page: meta.page,
    totalPages: meta.totalPages,
    pageSize: meta.pageSize,
    serverNowMs,
  };
}

export async function joinAndLoadGroupRoom(rawCode: string): Promise<GroupRoomData> {
  const user = await requireUser();
  const code = normalizeGroupCode(rawCode);
  if (code.length < 4) {
    return { ok: false, reason: "invalid", message: "That group invite code doesn't look right." };
  }

  const supabase = await createClient();
  const serverNowMs = Date.now();

  const { data: session, error: joinError } = await supabase.rpc("join_group_session", { p_code: code });
  if (joinError) {
    const msg = joinError.message;
    if (/expired/i.test(msg)) return { ok: false, reason: "expired", message: msg };
    if (/full/i.test(msg)) return { ok: false, reason: "full", message: msg };
    if (/no longer/i.test(msg)) return { ok: false, reason: "closed", message: msg };
    if (joinError.code === "P0001") return { ok: false, reason: "not_found", message: msg };
    console.error("[group] join failed", joinError);
    return { ok: false, reason: "error", message: "Couldn't load that group order. Please try again." };
  }

  const [restRes, membersRes, itemsRes] = await Promise.all([
    supabase.from("restaurants").select("slug").eq("id", session.restaurant_id).maybeSingle(),
    supabase
      .from("group_session_members")
      .select("user_id, display_name, joined_at")
      .eq("session_id", session.id)
      .order("joined_at", { ascending: true }),
    supabase
      .from("group_session_items")
      .select("id, user_id, member_name, menu_item_id, quantity, option_ids, note")
      .eq("session_id", session.id)
      .order("created_at", { ascending: true }),
  ]);

  if (restRes.error || membersRes.error || itemsRes.error) {
    console.error("[group] room load error", restRes.error ?? membersRes.error ?? itemsRes.error);
    return { ok: false, reason: "error", message: "Couldn't load the group menu right now. Please try again." };
  }

  const slug = restRes.data?.slug;
  const menu = slug ? await getMenu(slug) : null;
  if (!menu) {
    return { ok: false, reason: "closed", message: "This kitchen is no longer available." };
  }

  return {
    ok: true,
    currentUserId: user.id,
    isHost: session.host_user_id === user.id,
    serverNowMs,
    session: {
      id: session.id,
      code: session.code,
      title: session.title,
      status: session.status as GroupSessionStatus,
      hostUserId: session.host_user_id,
      expiresAt: session.expires_at,
    },
    members: membersRes.data.map((m) => ({
      userId: m.user_id,
      displayName: m.display_name,
      joinedAt: m.joined_at,
    })),
    items: itemsRes.data.map((i) => ({
      id: i.id,
      userId: i.user_id,
      memberName: i.member_name,
      menuItemId: i.menu_item_id,
      quantity: i.quantity,
      optionIds: i.option_ids,
      note: i.note,
    })),
    menu,
  };
}

