import { createServerClient } from "@supabase/ssr";
import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { safeNext } from "@/features/auth/schemas";
import { env } from "@/lib/env";
import type { Database } from "@/lib/supabase/database.types";

const EMAIL_TYPES = new Set<EmailOtpType>(["signup", "magiclink", "recovery", "email", "invite", "email_change"]);

function resolveOrigin(request: NextRequest): string {
  const forwardedHost = request.headers.get("x-forwarded-host")?.split(",")[0]?.trim();
  const forwardedProto = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim() || "https";
  if (forwardedHost) {
    try {
      return new URL(`${forwardedProto}://${forwardedHost}`).origin;
    } catch {
      // fall through
    }
  }
  return request.nextUrl.origin;
}

/**
 * Handles Google sign-in (PKCE ?code=) and the links in our own emails
 * (?token_hash=&type=), attaching session cookies directly to the redirect response.
 */
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const origin = resolveOrigin(request);
  const next = safeNext(searchParams.get("next"));
  const oauthError = searchParams.get("error");
  const oauthDesc = searchParams.get("error_description");

  if (oauthError) {
    console.error("[auth/callback] provider error:", oauthError, oauthDesc);
    return NextResponse.redirect(new URL("/login?error=oauth", origin));
  }

  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;

  const pendingCookies: Parameters<NonNullable<Parameters<typeof createServerClient>[2]["cookies"]["setAll"]>>[0] = [];
  const supabase = createServerClient<Database>(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          pendingCookies.push(...cookiesToSet);
        },
      },
    },
  );

  const redirectWithCookies = (path: string) => {
    const res = NextResponse.redirect(new URL(path, origin));
    for (const { name, value, options } of pendingCookies) {
      res.cookies.set(name, value, options);
    }
    return res;
  };

  if (tokenHash && type && EMAIL_TYPES.has(type)) {
    const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type });
    if (!error) return redirectWithCookies(next);
    console.error("[auth/callback] verifyOtp failed:", error.message);
  }

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return redirectWithCookies(next);
    console.error("[auth/callback] exchangeCodeForSession failed:", error.message);
    return redirectWithCookies("/login?error=oauth");
  }

  return NextResponse.redirect(new URL("/login?error=link", origin));
}
