# Eat Easy — Codebase Audit & Overhaul Plan

_Audit date: 2026-12-06. Scope: whole repo (`api/`, `src/`, SQL, config, CI)._

## TL;DR

The app works as a demo, but almost all business logic runs in the browser, and the browser is trusted for everything: prices, totals, discounts, coupons, rewards, order status and admin checks. Two third-party API keys ship in the JS bundle, and full card numbers are stored in plaintext. The database schema is only partly in the repo (several tables were made by hand in the dashboard) and there are no migrations. Fixing this means a rebuild with a real server layer, not a patch job.

---

## 1. Critical: fix or contain now, before anyone else uses the deployed app

| # | Issue | Where | Fix direction |
|---|---|---|---|
| C1 | **Gemini API key is in the client bundle** (`VITE_` prefix). Anyone can take it and bill you. The "1 recommendation per day" limit is checked only in the client. | `src/config/geminiClient.ts:3`, `src/services/recommendationService.ts:47`, `pages/VirtualAssistant/GenerateAIRecommendations.tsx:47-83` | **Rotate the key now.** Move the call to a server route that enforces the rate limit. |
| C2 | **LocationIQ key is hardcoded** in source and in git history. | `src/context/LocationContext.tsx:40` | **Rotate it.** Proxy the call through the server, with the key in an env var. |
| C3 | **Full card numbers (PAN) stored in plaintext** in `eat_easy_cards`, read back and shown in full. CVV is held in React state. "Payment" is a `setTimeout`. This is a PCI violation. | `components/Checkout/Newcard.tsx:182-189`, `services/cardService.ts`, `pages/OrderCheckout.tsx:109,459,747` | **Delete the existing rows now.** Use Stripe (Checkout or Elements) and store only the Stripe payment-method id, brand and last 4 digits. |
| C4 | **The client sends `subtotal`/`tax`/`total`** and the DB accepts them. The `orderTotal` can come from `location.state`, which the user controls. | `pages/OrderCheckout.tsx:113-128, 333-341`, `services/orderService.ts` | Server-side `place_order` takes only item ids, quantities and a coupon code, then computes everything from DB prices. |
| C5 | **Users can create their own coupons.** RLS allows `INSERT`/`UPDATE` on `eat_easy_coupons` for the owner, so anyone can insert a 100%-off coupon or set `is_used=false`. Rewards are calculated in the browser. | `src/sql/coupons_setup.sql:24-37`, `services/couponService.ts:120-350`, `pages/auth/ConfirmLink.tsx:135` | Users get `SELECT` only. Grant and redeem coupons on the server, inside the order transaction. |
| C6 | **Anyone can insert orders for themselves** with any items and price (`INSERT` policy on `eat_easy_orders`). | `src/sql/create_orders_table.sql:30-33` | Remove client `INSERT`. Orders are created only by the server or a `SECURITY DEFINER` RPC. |
| C7 | **The OTP signup flow can be brute-forced and abused:**<br>• The 4-digit code uses `Math.random`, with no attempt counter and no rate limit, so all 9,000 codes can be tried in minutes.<br>• `/api/send` is unauthenticated with no rate limit or captcha, so it can be used to spam any inbox from your domain.<br>• The plaintext password travels through router state into `/api/verify-code`.<br>• When the user already exists, it force-confirms that account's email.<br>• `listUsers()` only reads the first page (50 users).<br>• CORS is `*`. | `api/send.ts`, `api/verify-code.ts`, `pages/auth/SignUp.tsx:53`, `ConfirmLink.tsx:96` | Delete the custom flow. Use Supabase Auth's native email OTP or magic link (rate limits are built in), or a 6-digit `crypto` code with hashed storage, 5 attempts max and per-IP/email limits. |

## 2. High

- **Order status is faked.** Kitchen progress is a `setInterval` over `localStorage` "batches" that turn "ready" after 2 minutes, and nothing reaches the DB (`components/OrderBatchMonitor.tsx`, `schemas/OrderStatusSchema.ts`, `pages/OrderStatus.tsx:27`). Fix: add an `orders.status` column changed by the server or restaurant staff, pushed to the client through Supabase Realtime.
- **The kitchen starts before payment, and items get counted twice.** "Send order" writes a batch (`context/OrderContext.tsx:107-172`). Checkout then merges the same items again (`OrderCheckout.tsx:148-237`).
- **Totals are wrong.** The subtotal ignores quantity (`ViewOrder.tsx:28`, `OrderCheckout.tsx:334`). Tax is applied twice, because `sent.total` already includes it and checkout adds 11% again (`OrderCheckout.tsx:333-337`). Tax (11%) and "free item = $5" are hardcoded.
- **Payment failures are hidden.** The success modal shows even when saving the order throws (`OrderCheckout.tsx:135-141`). Coupon redemption is a separate, non-atomic call.
- **The admin check runs only in the client** (`AdminRoute.tsx`), and the admin flag is cached in a module variable that survives logout (`services/adminService.ts:37`). RLS does protect the data, but the role should come from a JWT claim or a server check.
- **There is no migration history.** `eat_easy_profile`, `eat_easy_cards`, `menu_items` and `verification_codes` have no SQL in the repo and were made by hand in the dashboard. The SQL files in `src/sql/` are run-once scripts, not migrations. Their RLS for `verification_codes` and `eat_easy_cards` is unknown.
- **The menu isn't scoped to a restaurant.** `getMenuItems()` loads every row (`services/menuService.ts:5`). Orders store `restaurant_name` as text (default `'Gram Bistro'`) instead of a foreign key.
- **Profile is created from the client after sign-in** (`ConfirmLink.tsx:125`). It should be a DB trigger on `auth.users`.

## 3. Medium: architecture and code quality

- **God components:**
  - `Sidebar.tsx` (790 lines)
  - `Profile.tsx` (790)
  - `OrderCheckout.tsx` (764)
  - `Header.tsx` (616)
- **Components talk through `window` CustomEvents** (`sidebar-state`, `toggle-sidebar`, `order-batch-ready`) instead of state.
- **localStorage is the source of truth** for cart, orders, restaurant and location. `JSON.parse` has no try/catch, so corrupt data crashes the app (`RestaurantContext.tsx:25`, `LocationContext.tsx:28`). Nothing is cleared on logout, so data leaks between users on a shared device.
- **Data fetching** uses raw `useEffect` with no caching, cancellation or error UI. Pages query Supabase directly.
- **Typing is weak:**
  - 105 lint errors, mostly `any`.
  - There are no generated DB types.
  - The cart item type `PropType` has no `qty` field.
- **Duplicated logic:**
  - Batch-merge exists ×3.
  - `getCardTypeIcon` ×2.
  - Avatar gradients ×2.
  - The "Gram Bistro" fallback appears everywhere.
- **Fake 3-second loaders** block the UI on checkout and order status.
- **No validation on avatar upload** (type or size).
- **Repo cruft:**
  - `test-env.mjs` and `tsconfig.server.json` point at a deleted `src/Server.ts`.
  - `express`, `cors`, `bcrypt`, `nodemailer` types and `axios` are unused or barely used.
  - `.env.example` is out of date (it is missing the Gemini, service-role, Resend and `API_URL`/`API_SECRET` vars).
- **`keep_alive.yml`** pings a Supabase function to dodge free-tier pausing. That's fine for a hobby project, but not something to build on.

## 4. Low

- Route naming is inconsistent (`/FullMenu`, `/Checkout`, `/step2-budget`).
- The catch-all route sits mid-list.
- The sidebar route whitelist duplicates the route table.
- Accessibility: clickable `div`s, and modals have no focus trap.
- Leftover `console.debug` calls.
- The Splash page auto-redirects with `setTimeout`, which hurts SEO and crawling.

## 5. Dependencies (done 2026-12-06)

- `npm audit fix` cleared 52 of 61 vulnerabilities. `@vercel/node` was bumped 5 → 36.
- **Production dependencies now report 0 vulnerabilities.**
- 9 remain, all dev-only and pinned inside `@vercel/node`'s build tooling (`tar`, `undici`, `ajv`, `path-to-regexp`). That package is only used for two type imports, and the rebuild removes it.

---

## 6. Feature inventory (what the rebuild must cover)

**Public:**
- Splash and landing
- Get started
- Sign-up method choice (email or Google)
- Sign up / log in
- Forgot / reset password
- Email OTP verification
- OAuth callback
- 404

**Authenticated:**
- **Onboarding:** set location (geolocation + reverse geocode), custom location, choose restaurant
- **Home:** dashboard plus a welcome-discount modal
- **Menu:** full menu with search, filters, pagination, dish detail and cart
- **Checkout:** saved cards, coupon, tip, pay
- **Order status:** live progress, ready toast and sound
- **Order history**
- **Rewards:**
  - Coupons
  - Weekly milestones at 15, 30 and 50 orders (5%, 10%, 15%)
  - "Lucky day" free drink
- **Profile:** edit details, avatar, password reset, stats
- **Saved locations**
- **Help / FAQ**
- **AI assistant:** mood → budget → party size → food type → Gemini picks → results, plus history
- **Admin:** stats, users and orders
- **Theme toggle**

## 7. Proposed target architecture

- **Framework:** Next.js (App Router) + TypeScript, on Vercel. See §8 for why.
- **Database:** Supabase Postgres, with the **schema in `supabase/migrations/`** managed by the Supabase CLI. Run a local stack with `supabase start`, generate types with `supabase gen types`, and keep seed data in `supabase/seed.sql`.
- **Auth:** Supabase Auth using `@supabase/ssr` (cookie sessions). A `handle_new_user` trigger creates the profile. Roles (`customer`, `staff`, `admin`) are stored in a table and exposed as a JWT custom claim.
- **Server logic:**
  - Server Actions and Route Handlers for app flows.
  - Postgres `SECURITY DEFINER` functions for anything that must be atomic: `place_order` (prices, tax, coupon redemption, reward grants in one transaction).
- **RLS:**
  - Default-deny.
  - Users can read their own rows.
  - Writes go through the server or RPCs.
  - Catalog tables are public read-only.
- **Payments:** Stripe (Payment Element). An order is created as `pending_payment`, and the Stripe webhook moves it to `paid`. No card data ever reaches our DB.
- **Order lifecycle:** a `status` enum (`pending_payment → paid → preparing → ready → completed/cancelled`) plus an `order_events` table, with Supabase Realtime pushing updates to the status page and a simple staff/kitchen view.
- **Data model (first pass):**
  - `restaurants`
  - `menu_categories`
  - `menu_items` (FK → restaurant, price in integer cents)
  - `item_options`
  - `profiles`
  - `addresses`
  - `carts` / `cart_items` (server-side cart)
  - `orders`
  - `order_items` (price snapshotted at order time)
  - `order_events`
  - `coupons` + `coupon_redemptions`
  - `reward_rules`
  - `recommendations`
  - `payment_methods` (Stripe ids + last 4 only)
- **Client:**
  - TanStack Query, or Server Components plus small client islands.
  - Zod validation shared between client and server.
  - Feature folders (`features/menu`, `features/checkout`, …) instead of god components.
- **Secrets:** Gemini, LocationIQ, Stripe, Resend and the service-role key live **only** on the server, with no `NEXT_PUBLIC_` prefix.
- **Quality:**
  - ESLint and `tsc` clean.
  - Vitest for pure logic (pricing, rewards).
  - pgTAP or SQL tests for RLS and the RPCs.
  - Playwright for signup → order → status.
  - GitHub Actions CI to run them all.

### Suggested phases

1. **Contain now (current app):** rotate the Gemini and LocationIQ keys, delete the stored card rows, remove the client `INSERT`/`UPDATE` policies on coupons and orders, and disable `/api/send` or add a rate limit to it.
2. **Foundation:** set up the Next.js app, the Supabase CLI, a `db pull` baseline migration, then the new schema migrations, RLS, a seed and generated types.
3. **Auth and onboarding:** native Supabase auth, the profile trigger, locations, choosing a restaurant.
4. **Catalog and cart:** menu, dish detail, a server cart.
5. **Checkout and orders:** the `place_order` RPC, Stripe and its webhook, the order status lifecycle with Realtime, plus a staff view.
6. **Rewards and coupons,** handled on the server.
7. **AI assistant,** run on the server with rate limits.
8. **Admin dashboard,** history, profile, help.
9. **Tests, CI, cutover,** and data migration from the old tables.

## 8. Vite vs Next.js

**Recommendation: move to Next.js.** You're rewriting most of the code anyway, so the switch costs little now. Reasons:

- **You need a real server.** Secrets (Gemini, Stripe, LocationIQ), Stripe webhooks, order creation, rate limits and admin actions all need one. With Vite you'd run a second backend project (Express, Hono or Edge Functions), with its own deploy, CORS and auth plumbing. Next.js puts Route Handlers and Server Actions in the same repo, typed end to end, on the Vercel setup you already use (`api/` is already half Vercel functions).
- **Cookie-based Supabase sessions** (`@supabase/ssr`) allow server-side auth checks in middleware. This replaces the client-only `AdminRoute`/`PublicRoute` guards.
- **SEO and first load.** Landing, restaurant and menu pages can be server-rendered and indexed. Today the whole app is one blank `index.html` until the JS loads.
- **Your current stack carries over:** React 19, Tailwind 4, `motion`, `react-hook-form`, `zod`.

**When staying on Vite would be fine:** if every page stays behind login, you don't care about SEO, and you're happy to put all logic in Postgres RPCs and Supabase Edge Functions. That works, but you'd be maintaining two runtimes (the Vite SPA and Deno edge functions) instead of one.
