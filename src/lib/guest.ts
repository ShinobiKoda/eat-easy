import "server-only";

import { cookies } from "next/headers";
import {
  findGuestOrderToken,
  GUEST_AI_COOKIE,
  GUEST_ORDERS_COOKIE,
  type GuestOrderGrant,
  isValidGuestTokenFormat,
  parseGuestOrdersCookie,
  serializeGuestOrdersCookie,
  upsertGuestOrderGrant,
} from "./guest-utils";

const TWO_WEEKS_SECONDS = 60 * 60 * 24 * 14;
const THIRTY_DAYS_SECONDS = 60 * 60 * 24 * 30;

export async function getGuestOrderGrants(): Promise<GuestOrderGrant[]> {
  const store = await cookies();
  return parseGuestOrdersCookie(store.get(GUEST_ORDERS_COOKIE)?.value);
}

export async function rememberGuestOrder(id: string, token: string): Promise<void> {
  const store = await cookies();
  const current = parseGuestOrdersCookie(store.get(GUEST_ORDERS_COOKIE)?.value);
  const updated = upsertGuestOrderGrant(current, { id, token });
  store.set(GUEST_ORDERS_COOKIE, serializeGuestOrdersCookie(updated), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: TWO_WEEKS_SECONDS,
  });
}

export async function resolveGuestOrderToken(
  orderId: string,
  queryToken?: string | null,
): Promise<string | null> {
  if (isValidGuestTokenFormat(queryToken)) return queryToken;
  const grants = await getGuestOrderGrants();
  return findGuestOrderToken(grants, orderId);
}

export async function hasUsedGuestAiTrial(): Promise<boolean> {
  const store = await cookies();
  return store.get(GUEST_AI_COOKIE)?.value === "1";
}

export async function markGuestAiTrialUsed(): Promise<void> {
  const store = await cookies();
  store.set(GUEST_AI_COOKIE, "1", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: THIRTY_DAYS_SECONDS,
  });
}

