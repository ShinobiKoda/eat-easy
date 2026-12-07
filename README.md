# Eat Easy

Food ordering web app with multi-restaurant menus, a Gemini-powered meal assistant, Paystack checkout, live kitchen tracking, and a points & coupons rewards system.

## Features

- **Customer flow:** Sign up and log in with 6-digit email verification codes (Resend) or Google OAuth, browse restaurants & menus, customize dish add-ons, and check out for **Delivery** or **Pickup**.
- **Payments & live tracking:** Server-priced orders via Paystack (with automatic payment recovery and free ₦0 coupon checkout) and live status updates (`paid → preparing → ready → completed`) over Supabase Realtime.
- **Rewards & welcome gift:** One-time 30% welcome discount popup, `1 pt / ₦100` earned on paid orders, points-to-coupon tier redemptions, and weekly order milestones (`15 / 30 / 50` orders).
- **Smart Assistant:** 4-step mood, budget, party-size, and preference recommender powered by Gemini on the server (with rate limiting, deterministic fallback, and saved history).
- **Profile & saved addresses:** Client-compressed WebP avatars, password setup/change, and up to 10 saved addresses with LocationIQ GPS lookup & autocomplete.
- **Staff & Admin:** Live kitchen board (`/staff`) with sound alerts, plus an admin dashboard (`/admin`) for revenue analytics, orders, menu availability/pricing, promo codes, and user roles.
- **Public pages:** Animated landing page (`/`), browsable menus (`/restaurants`), searchable Help & FAQ (`/help`), and a custom 404 page.

## Tech Stack

- **Frontend / Server:** Next.js 16 (App Router, Server Actions, Cache Components), React 19, TypeScript, Tailwind CSS 4, Motion
- **Backend / DB:** Supabase (Postgres with RLS & `SECURITY DEFINER` RPCs, Auth, Storage, Realtime)
- **Services:** Paystack (payments & webhooks), Google Gemini (menu recommendations), LocationIQ (geocoding & autocomplete), Resend (auth emails)
- **Quality:** Vitest (unit tests), Playwright (E2E smoke & customer flow), pgTAP (database RLS/RPC tests), GitHub Actions CI

## Quick Start

Prerequisites: **Node 22+** and **Docker** (only needed if running a local Supabase stack).

1. **Install dependencies and configure environment:**

   ```bash
   npm install
   cp .env.example .env.local
   ```

2. **Connect Supabase (choose one):**
   - **Local stack (Docker):**
     ```bash
     npx supabase start       # starts Postgres/Auth/Studio and runs migrations + seed
     npm run db:types         # generates src/lib/supabase/database.types.ts
     ```
   - **Hosted Supabase project:**
     Fill `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, and `SUPABASE_SECRET_KEY` in `.env.local`, then push migrations (`npm run db:push`).

3. **Start the dev server:**

   ```bash
   npm run dev              # or `npm run dev:ipv4` if your network prefers IPv4
   ```

- App: `http://localhost:3000`
- Local Supabase Studio (when using `supabase start`): `http://127.0.0.1:54323`
- Local email inbox (Inbucket, when using `supabase start`): `http://127.0.0.1:54324`

## Environment Variables

See [`.env.example`](.env.example) for the full list and comments:

- **Public (`NEXT_PUBLIC_*`):** `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY`
- **Server-only (never exposed to the browser):** `SUPABASE_SECRET_KEY`, `PAYSTACK_SECRET_KEY`, `GEMINI_API_KEY`, `LOCATIONIQ_API_KEY`, `RESEND_API_KEY`, `EMAIL_FROM`, and Google OAuth credentials

## Common Commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start Next.js dev server (`dev:ipv4` forces IPv4 DNS) |
| `npm run build` | Build production bundle |
| `npm run typecheck` | Run TypeScript (`tsc --noEmit`) |
| `npm run lint` | Run ESLint |
| `npm test` | Run Vitest unit tests (`test:watch` for watch mode) |
| `npm run test:e2e` | Run Playwright browser tests |
| `npm run db:push` | Push SQL migrations to the linked Supabase project |
| `npm run db:types` | Regenerate `src/lib/supabase/database.types.ts` |

To run pgTAP database security tests locally against Docker Supabase:

```bash
npx supabase db reset && npx supabase test db
```

To promote an account to admin, run in the SQL editor:

```sql
update public.profiles set role = 'admin' where email = 'you@example.com';
```

## Project Structure & Security Model

```text
src/
  app/            # App Router pages, layouts, auth callback, Paystack webhook
  features/       # Feature modules (admin, assistant, auth, cart, catalog, checkout, help, landing, location, orders, profile, rewards, staff)
  components/     # Shared shell (sidebar, top bar) and UI primitives
  lib/            # Server clients (Supabase, Paystack, Gemini, LocationIQ, Resend), rate limiter, pricing, money
  proxy.ts        # Session refresh and route protection
supabase/
  migrations/     # Versioned Postgres schema, RLS policies, and RPCs
  seed.sql        # Catalog seed data
  tests/          # pgTAP security & business-logic tests
tests/
  unit/           # Vitest unit tests
  e2e/            # Playwright smoke & customer flow specs
docs/             # Architecture audit & production launch checklist
```

Key security boundaries:
- **Zero client trust for money or rewards:** Totals, coupons, VAT, and points are computed in Postgres RPCs (`quote_order`, `place_order`, `mark_order_paid`, `redeem_points_for_coupon`).
- **Default-deny RLS:** Clients cannot write `orders`, `payments`, `reward_accounts`, `reward_transactions`, or `recommendations`.
- **Server-only secrets & rate limits:** Gemini, LocationIQ, Resend, and Paystack secret keys never ship to the client, and auth, checkout, location, and AI endpoints enforce Postgres-backed rate limits.

## Payments (Paystack Dev Testing)

Locally, Paystack cannot reach `localhost` webhooks, so `/orders/[id]` reconciles pending orders directly via Paystack's verify API on redirect. Use Paystack **test keys** in `.env.local`:

- **Test card:** `4084 0840 8408 4081` · any future expiry · CVV `408` · PIN `0000` · OTP `123456`

## Further Documentation

- [`docs/LAUNCH_CHECKLIST.md`](docs/LAUNCH_CHECKLIST.md) — Production cutover steps, Paystack test payment walkthrough, Vercel env vars, webhook & OAuth URLs, and removing `legacy/`.
- [`docs/AUDIT.md`](docs/AUDIT.md) — Original codebase audit and rebuild architecture notes.
