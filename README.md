# Eat Easy

Food ordering app: browse restaurants, get AI-picked dishes for your mood and budget, pay with Paystack, track orders live, earn weekly rewards.

> **Rebuild in progress.** This branch moves the app from a Vite SPA to Next.js + a migration-managed Supabase backend. The old app lives in [`legacy/`](legacy) for reference while features are ported. See [`docs/AUDIT.md`](docs/AUDIT.md) for why.

## Stack

- **Next.js 16** (App Router, Server Actions, Cache Components), React 19, TypeScript, Tailwind CSS 4
- **Supabase**: Postgres + Auth + Storage + Realtime. Schema lives in `supabase/migrations`, never edited in the dashboard
- **Paystack** for payments (NGN, amounts stored as integer kobo)
- **Gemini** for recommendations (server-side only)

## Getting started

Prerequisites: Node 20+, Docker (for the local Supabase stack).

```bash
npm install
npx supabase start          # local Postgres/Auth/Studio; applies migrations + seed
cp .env.example .env.local  # paste the URL + publishable key printed by `supabase start`
npm run db:types            # generate TypeScript types from the local schema
npm run dev
```

- App: http://localhost:3000
- Supabase Studio: http://127.0.0.1:54323
- Local email inbox (verification codes, reset links): http://127.0.0.1:54324

## Database workflow

| Task | Command |
| --- | --- |
| Create a migration | `npx supabase migration new <name>` then write SQL in the new file |
| Rebuild local DB from migrations + seed | `npm run db:reset` |
| Run database tests (pgTAP) | `npm run db:test` |
| Regenerate TS types | `npm run db:types` |
| Deploy migrations to the hosted project | `npx supabase link --project-ref <ref>` once, then `npx supabase db push` |

Rules: the browser never writes orders, payments or coupons. Orders are created by the `place_order` function (prices computed in the database), marked paid only by the server after verifying with Paystack (`mark_order_paid`), and every table has row-level security.

### Making yourself an admin

```sql
update public.profiles set role = 'admin' where email = 'you@example.com';
```

## Payments (Paystack)

1. In the Paystack dashboard (test mode), copy the **test** secret and public keys into `.env.local` as `PAYSTACK_SECRET_KEY` and `NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY`.
2. For deployed environments, set the webhook URL to `https://<your-domain>/api/webhooks/paystack`.
3. Locally, Paystack can't reach your webhook. That's fine: when Paystack redirects back to `/orders/<id>`, the page verifies the transaction with Paystack directly.

Flow: checkout calls `place_order` (DB prices the order) → server initializes a Paystack transaction using the order's reference → customer pays on Paystack → webhook and/or return page call Paystack's verify API → `mark_order_paid` (service role, amount-checked, idempotent) → order page updates live via Supabase Realtime.

Test card: `4084 0840 8408 4081`, any future expiry, CVV `408`, PIN `0000`, OTP `123456`.

## Hosted Supabase project setup

1. Create the project, then `npx supabase link` and `npx supabase db push`.
2. Seed the catalog once (optional): run `supabase/seed.sql` in the SQL editor.
3. Auth → URL configuration: set Site URL to your domain and add `https://your-domain/**` to redirect URLs.
4. Auth → Email templates → "Confirm signup": paste `supabase/templates/confirmation.html` (it shows the 6-digit code).
5. Auth → Providers → Google: add your OAuth client ID/secret.
6. Configure custom SMTP (e.g. Resend) for production email volume.
7. Put the project URL, publishable key and secret key in Vercel env vars (see `.env.example`).
