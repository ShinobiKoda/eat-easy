import "server-only";

import { headers } from "next/headers";
import { getSiteUrl } from "./seo";

/**
 * Resolves the external origin of the current incoming request (`https://...`),
 * preferring reverse-proxy headers so redirects (Paystack, OAuth, auth emails)
 * stay on the exact host the user is browsing rather than bouncing to another deployment.
 */
export async function getRequestOrigin(): Promise<string> {
  try {
    const h = await headers();
    const rawHost = h.get("x-forwarded-host") ?? h.get("host");
    const host = rawHost?.split(",")[0]?.trim();
    if (!host) return getSiteUrl();

    const rawProto = h.get("x-forwarded-proto")?.split(",")[0]?.trim();
    const isLocal = /^(localhost|127\.0\.0\.1)(:\d+)?$/i.test(host);
    const proto = rawProto || (isLocal ? "http" : "https");
    return new URL(`${proto}://${host}`).origin;
  } catch {
    return getSiteUrl();
  }
}

