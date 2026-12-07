import { z } from "zod";

const rawSiteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();
const isLocalSiteUrl = Boolean(rawSiteUrl && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?/i.test(rawSiteUrl));
const vercelHost =
  process.env.VERCEL_ENV === "preview"
    ? process.env.VERCEL_URL || process.env.VERCEL_PROJECT_PRODUCTION_URL
    : process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL;

const siteUrl =
  (rawSiteUrl && !(process.env.VERCEL === "1" && isLocalSiteUrl) ? rawSiteUrl : undefined) ||
  (vercelHost ? `https://${vercelHost}` : undefined) ||
  "http://localhost:3000";

const publishableKey =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

// Public env vars must be referenced literally so Next.js can inline them into the client bundle.
const publicEnv = z
  .object({
    NEXT_PUBLIC_SITE_URL: z.url().default("http://localhost:3000"),
    NEXT_PUBLIC_SUPABASE_URL: z.url(),
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: z.string().min(1),
  })
  .parse({
    NEXT_PUBLIC_SITE_URL: siteUrl,
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: publishableKey,
  });

export const env = publicEnv;
