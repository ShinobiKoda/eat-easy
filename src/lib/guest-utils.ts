export const GUEST_ORDERS_COOKIE = "ee_guest_orders";
export const GUEST_AI_COOKIE = "ee_guest_ai_used";
export const MAX_GUEST_ORDER_GRANTS = 10;

export type GuestOrderGrant = {
  id: string;
  token: string;
};

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const TOKEN_RE = /^[A-Za-z0-9_-]{16,64}$/;

export function isValidGuestTokenFormat(token: string | null | undefined): token is string {
  return typeof token === "string" && TOKEN_RE.test(token);
}

export function isValidGuestOrderId(id: string | null | undefined): id is string {
  return typeof id === "string" && UUID_RE.test(id);
}

/**
 * Parses and validates the browser's guest order grants cookie (`id:token` pairs stored as JSON).
 * Invalid or malformed entries are silently dropped.
 */
export function parseGuestOrdersCookie(raw: string | undefined): GuestOrderGrant[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const seen = new Set<string>();
    const out: GuestOrderGrant[] = [];
    for (const entry of parsed) {
      if (!entry || typeof entry !== "object") continue;
      const candidate = entry as { id?: unknown; token?: unknown };
      if (
        typeof candidate.id === "string" &&
        isValidGuestOrderId(candidate.id) &&
        typeof candidate.token === "string" &&
        isValidGuestTokenFormat(candidate.token) &&
        !seen.has(candidate.id)
      ) {
        seen.add(candidate.id);
        out.push({ id: candidate.id, token: candidate.token });
        if (out.length >= MAX_GUEST_ORDER_GRANTS) break;
      }
    }
    return out;
  } catch {
    return [];
  }
}

export function upsertGuestOrderGrant(
  grants: GuestOrderGrant[],
  next: GuestOrderGrant,
): GuestOrderGrant[] {
  if (!isValidGuestOrderId(next.id) || !isValidGuestTokenFormat(next.token)) {
    return grants;
  }
  const filtered = grants.filter((g) => g.id !== next.id);
  return [next, ...filtered].slice(0, MAX_GUEST_ORDER_GRANTS);
}

export function serializeGuestOrdersCookie(grants: GuestOrderGrant[]): string {
  return JSON.stringify(grants.slice(0, MAX_GUEST_ORDER_GRANTS));
}

export function findGuestOrderToken(grants: GuestOrderGrant[], orderId: string): string | null {
  return grants.find((g) => g.id === orderId)?.token ?? null;
}

