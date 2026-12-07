import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

// Routes anyone can open. Everything else requires a session.
const PUBLIC_PREFIXES = [
  "/home",
  "/restaurants",
  "/assistant",
  "/checkout",
  "/orders",
  "/help",
  "/api/search",
  "/login",
  "/signup",
  "/verify",
  "/forgot-password",
  "/auth",
  // Email previews; the route itself 404s in production.
  ...(process.env.NODE_ENV === "production" ? [] : ["/dev"]),
];
// Signed-in users are bounced away from these.
const GUEST_ONLY = ["/login", "/signup", "/verify", "/forgot-password"];

function matches(pathname: string, prefixes: string[]) {
  return prefixes.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}

/**
 * Refreshes the Supabase session cookie on every request and gates private routes.
 * This is a fast first line of defence; pages, actions and RLS still check auth themselves.
 */
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabaseKey =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    supabaseKey!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet, headers) {
          for (const { name, value } of cookiesToSet) request.cookies.set(name, value);
          response = NextResponse.next({ request });
          for (const { name, value, options } of cookiesToSet) response.cookies.set(name, value, options);
          for (const [key, value] of Object.entries(headers ?? {})) response.headers.set(key, value);
        },
      },
    },
  );

  // Rescue OAuth redirects that land on "/" if the current origin wasn't in Supabase's allowlist.
  if (request.nextUrl.pathname === "/" && request.nextUrl.searchParams.has("code")) {
    const url = request.nextUrl.clone();
    url.pathname = "/auth/callback";
    return NextResponse.redirect(url);
  }

  // getClaims() verifies the JWT; do not run code between createServerClient and this call.
  const { data } = await supabase.auth.getClaims();
  const isSignedIn = Boolean(data?.claims?.sub);
  const { pathname, search } = request.nextUrl;

  const redirectTo = (path: string) => {
    const url = request.nextUrl.clone();
    url.pathname = path;
    url.search = "";
    if (path === "/login") url.searchParams.set("next", pathname + search);
    const redirect = NextResponse.redirect(url);
    // Carry refreshed auth cookies over to the redirect.
    for (const cookie of response.cookies.getAll()) redirect.cookies.set(cookie);
    return redirect;
  };

  if (!isSignedIn && pathname !== "/" && !matches(pathname, PUBLIC_PREFIXES)) {
    return redirectTo("/login");
  }
  if (isSignedIn && matches(pathname, GUEST_ONLY)) {
    return redirectTo("/home");
  }

  return response;
}

export const config = {
  matcher: [
    // Everything except static assets, images and the payment webhook.
    "/((?!_next/static|_next/image|favicon.ico|images/|sounds/|api/webhooks/|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|mp3|txt|xml|json|webmanifest)$).*)",
  ],
};
