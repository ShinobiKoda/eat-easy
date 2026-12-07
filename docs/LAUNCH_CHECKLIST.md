# Eat Easy — Launch Checklist

## 1. End-to-End Paystack Test Payment
Run with `npm run dev` (or on Vercel Preview) using Paystack **test keys** (`pk_test_...` / `sk_test_...`):
1. Sign in as a customer and verify a saved delivery address exists on `/profile#addresses`.
2. Add a dish to the cart and proceed to `/checkout`.
3. Confirm the server quote (Subtotal, optional Coupon, VAT, Tip, Total) and click **Pay**.
4. Complete the Paystack test card payment on Paystack's hosted page.
5. Verify redirect back to `/orders/<id>?reference=...`:
   - Status transitions to **Order received** (`paid`).
   - Delivery address renders on the order card.
   - Reward points callout shows (`+1 pt per ₦100`).
6. Open `/staff` as a staff/admin user and verify the paid order appears on the Kitchen Board with its delivery address / Pickup badge, and advances through `Preparing → Ready → Completed` in real time.

## 2. Production Secrets & Vercel Deployment
Set all environment variables in **Vercel → Project Settings → Environment Variables** (no `NEXT_PUBLIC_` prefix on secrets):
- `NEXT_PUBLIC_SITE_URL` = `https://<your-production-domain>`
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
- `SUPABASE_SECRET_KEY`
- `PAYSTACK_SECRET_KEY` (switch to `sk_live_...` at cutover)
- `NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY` (switch to `pk_live_...` at cutover)
- `GEMINI_API_KEY` (rotated key)
- `LOCATIONIQ_API_KEY` (rotated key)
- `RESEND_API_KEY`
- `SUPABASE_AUTH_EXTERNAL_GOOGLE_CLIENT_ID`
- `SUPABASE_AUTH_EXTERNAL_GOOGLE_SECRET`

Configure external dashboards for your live domain:
- **Paystack → Settings → API Keys & Webhooks:** set Webhook URL to `https://<your-production-domain>/api/webhooks/paystack`.
- **Supabase → Authentication → URL Configuration:** set Site URL to `https://<your-production-domain>` and add `https://<your-production-domain>/auth/callback` to Redirect URLs.
- **Google Cloud OAuth:** confirm `https://<your-supabase-ref>.supabase.co/auth/v1/callback` is authorized.

## 3. GitHub Actions CI Variables
In **GitHub → Repo Settings → Secrets and variables → Actions → Variables**, add:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
so the `build_and_e2e` job runs `npm run build` and Playwright smoke tests on every PR/push.

## 4. Cleanup & Legacy Data Archival
1. Export or archive any historical rows from the legacy tables (`eat_easy_orders`, `eat_easy_coupons`, `eat_easy_profile`, `eat_easy_cards`, `verification_codes`) if needed, and drop `eat_easy_cards` / plaintext card rows immediately.
2. Once production cutover is verified, delete the `legacy/` folder and merge `rebuild/nextjs` into `main`.

