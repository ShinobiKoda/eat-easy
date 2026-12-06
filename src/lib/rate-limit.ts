import "server-only";

import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { createAdminClient } from "@/lib/supabase/server";

/**
 * Shared rate limiting for Server Actions and Route Handlers.
 *
 *   const limit = await rateLimit("auth.login", [byIp(), byValue("email", email)], { limit: 5, windowSeconds: 300 });
 *   if (!limit.ok) return { error: limit.message };
 *
 * Counters live in Postgres (public.rate_limit_hit), so every server instance shares
 * them. If the database can't be reached, an in-process counter takes over so limits
 * still apply on that instance rather than failing open entirely.
 */

export type RateLimitRule = { limit: number; windowSeconds: number };

export type RateLimitResult =
  | { ok: true; remaining: number }
  | { ok: false; retryAfterSeconds: number; message: string };

/** Every subject is checked; the request is refused if any one of them is over its limit. */
export async function rateLimit(name: string, subjects: (string | Promise<string>)[], rule: RateLimitRule): Promise<RateLimitResult> {
  const keys = (await Promise.all(subjects)).map((s) => `${name}:${s}`);
  const hits = await Promise.all(keys.map((key) => hit(key, rule)));
  const blocked = hits.filter((h) => !h.allowed);
  if (blocked.length === 0) return { ok: true, remaining: Math.min(...hits.map((h) => h.remaining)) };

  const resetAt = Math.max(...blocked.map((h) => h.resetAt));
  const retryAfterSeconds = Math.max(1, Math.ceil((resetAt - Date.now()) / 1000));
  return { ok: false, retryAfterSeconds, message: tooManyMessage(retryAfterSeconds) };
}

/** The caller's IP, from the proxy headers set by the host (Vercel, Netlify, nginx...). */
export async function byIp() {
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
  return `ip:${ip}`;
}

/** A user-supplied value such as an email, hashed so the table never stores it in clear. */
export function byValue(kind: string, value: string) {
  return `${kind}:${createHash("sha256").update(value.trim().toLowerCase()).digest("hex").slice(0, 32)}`;
}

/** A signed-in user. */
export function byUser(userId: string) {
  return `user:${userId}`;
}

export function tooManyMessage(seconds: number) {
  const wait = seconds < 60 ? `${seconds} seconds` : `${Math.ceil(seconds / 60)} minute${seconds > 60 ? "s" : ""}`;
  return `Too many attempts. Please try again in ${wait}.`;
}

// ---------- stores ----------

type Hit = { allowed: boolean; remaining: number; resetAt: number };

async function hit(key: string, rule: RateLimitRule): Promise<Hit> {
  try {
    const { data, error } = await createAdminClient()
      .rpc("rate_limit_hit", { p_key: key, p_limit: rule.limit, p_window_seconds: rule.windowSeconds })
      .single();
    if (error) throw error;
    return { allowed: data.allowed, remaining: data.remaining, resetAt: Date.parse(data.reset_at) };
  } catch (err) {
    warnOnce(err);
    return memoryHit(key, rule);
  }
}

const memory = new Map<string, { start: number; hits: number }>();

function memoryHit(key: string, { limit, windowSeconds }: RateLimitRule): Hit {
  const now = Date.now();
  const windowMs = windowSeconds * 1000;
  let entry = memory.get(key);
  if (!entry || entry.start + windowMs <= now) {
    entry = { start: now, hits: 0 };
    memory.set(key, entry);
  }
  entry.hits++;
  if (memory.size > 10_000) {
    for (const [k, v] of memory) if (v.start + windowMs <= now) memory.delete(k);
  }
  return { allowed: entry.hits <= limit, remaining: Math.max(0, limit - entry.hits), resetAt: entry.start + windowMs };
}

let warned = false;
function warnOnce(err: unknown) {
  if (warned) return;
  warned = true;
  console.warn("[rate-limit] database store unavailable, using in-memory counters:", err instanceof Error ? err.message : err);
}
