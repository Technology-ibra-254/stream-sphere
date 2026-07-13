
# iBlix Premium: Roles, Subscriptions & Payments

This is a large multi-part build. Before implementing, I want to confirm scope and note a few decisions. Nothing under `android/`, `capacitor.config.ts`, or the native downloader (`use-downloads.ts`, `AndroidDownloaderPlugin.java`, `DownloadPlugin.java`) will be touched — I'll only add a permission gate layer on top.

## 1. Database (Lovable Cloud)

Extend the existing `profiles` table (already keyed to `auth.users`) with subscription fields:

- `subscription_type` — enum `free | premium_2weeks | premium_monthly | premium_yearly` (default `free`)
- `subscription_active` — boolean (default false)
- `subscription_started_at` — timestamptz
- `subscription_expiry` — timestamptz
- `country_code` — text (for currency + payment method detection)

New table `subscription_payments` (audit trail, IntaSend-ready):
- `id`, `user_id`, `plan_id`, `amount_kes`, `amount_local`, `currency`, `provider` (`intasend`), `provider_ref`, `status` (`pending|success|failed|cancelled`), `method` (`mpesa|card|other`), `created_at`, `updated_at`.

New table `user_roles` with `app_role` enum (`admin | user`) + `has_role(uuid, app_role)` security-definer function — required for the hidden admin dashboard (roles must never live on `profiles`).

DB function `is_subscription_active(uuid)` — returns true when `subscription_active AND subscription_expiry > now()`.
DB function `expire_subscriptions()` — nightly job flips expired rows back to `free`. Also called on-demand from the client hook so expiry is enforced instantly, not only on cron.

RLS: users read/update their own profile & payments; admins read all via `has_role`.

## 2. Permission layer (no downloader changes)

New hook `useSubscription()` returns `{ role: 'guest' | 'registered' | 'premium', plan, expiry, daysRemaining, isActive, refresh() }`. Wraps the existing `AuthContext` + a query against `profiles`.

New hook `useDownloadPermission()` returns `{ canDownload, requestDownload(onAllowed) }`:
- Guest → opens `<PremiumLockedDialog>` (Sign in / Create account / Cancel).
- Registered → `navigate('/premium')`.
- Premium → calls `onAllowed()` (existing downloader runs untouched).

Wire it into every download entry point (`DownloadSheet`, `InlineDownloadPicker`, any `Download` button in `PlexMovieDetail`, `PlexSeriesDetail`, `Downloads` page CTA). The download functions themselves are not modified.

## 3. Redesigned `/premium` page

Full rewrite of `src/pages/Premium.tsx`:
- Netflix-quality dark hero, iBlix red→yellow gradient accents kept.
- Three plan cards: 2 Weeks / Monthly / Yearly, "Best Value" badge on Yearly.
- Prices shown in user's local currency with KES equivalent underneath (see §4).
- Benefit grid: Unlimited Downloads, Offline Viewing, HD, Full HD, 4K when available.
- Plan comparison strip vs Free.
- CTA opens `<CheckoutSheet>` (see §5).
- Smooth framer-motion entrances, tokenized colors only.

## 4. International pricing

New util `src/lib/pricing.ts`:
- Base prices stored in KES (60 / 180 / 999).
- `useLocalPrice(amountKes)` hook fetches rates once per session from `https://open.er-api.com/v6/latest/KES` (free, no key), caches in `localStorage` (24 h TTL). Falls back to KES on failure.
- Country/currency detection: `Intl.DateTimeFormat().resolvedOptions().timeZone` → country map, with `navigator.language` fallback. Stored on `profiles.country_code` when logged in.

Backend charges remain in KES. Local display is cosmetic per the spec.

## 5. IntaSend-ready payment architecture (no fake payments)

Modular provider interface at `src/services/payments/`:
- `types.ts` — `PaymentProvider`, `CheckoutRequest`, `CheckoutResult`.
- `intasend.ts` — thin client that calls a Supabase edge function `create-intasend-checkout` (to be wired when the user supplies IntaSend keys).
- `index.ts` — provider registry, easy to add PayPal/Stripe later.

Edge function skeletons (deploy-ready, keys requested only when user confirms):
- `create-intasend-checkout` — creates a checkout session, inserts a `pending` row in `subscription_payments`, returns redirect URL.
- `intasend-webhook` — verifies signature, on `success` updates `subscription_payments` + activates `profiles.subscription_*`.

Because the user asked for no fake payments, the checkout sheet will show a clear "Connect IntaSend to enable payments" state until `INTASEND_PUBLIC_KEY` + `INTASEND_SECRET_KEY` secrets are set. I will request those secrets in a follow-up turn once this plan is approved and the schema is in.

Kenya users see M-PESA, Visa, Mastercard tabs; international users see card only (IntaSend determines actual availability at checkout).

## 6. Profile / Me page premium section

New component `<PremiumStatusCard />` on `/me`:
- Current plan, active/expired badge, start date, expiry, days remaining, progress bar.
- "Upgrade" (free) / "Renew" (premium) button → `/premium`.
- Non-invasive addition — the rest of `/me` stays as-is.

## 7. Hidden admin dashboard

Route `/admin` (not in nav). Guarded by `has_role(auth.uid(), 'admin')`. Shows:
- User list with subscription status, plan, expiry.
- Payments table (last 100).
- Manual grant/revoke premium (writes to `profiles`).
- Sign-in required; non-admins get a 404-style redirect.

First admin is bootstrapped via SQL (I'll insert your user id once you tell me which email should be admin, or you can run it yourself after the migration).

## 8. Files touched

**New**
- `src/hooks/use-subscription.ts`
- `src/hooks/use-download-permission.ts`
- `src/hooks/use-local-price.ts`
- `src/lib/pricing.ts`
- `src/components/PremiumLockedDialog.tsx`
- `src/components/PremiumStatusCard.tsx`
- `src/components/CheckoutSheet.tsx`
- `src/services/payments/{types,intasend,index}.ts`
- `src/pages/Admin.tsx`
- `supabase/functions/create-intasend-checkout/index.ts`
- `supabase/functions/intasend-webhook/index.ts`

**Edited**
- `src/pages/Premium.tsx` — full redesign
- `src/pages/Me.tsx` — mount `PremiumStatusCard`
- `src/App.tsx` — add `/admin` route
- `src/components/DownloadSheet.tsx`, `InlineDownloadPicker.tsx`, `PlexMovieDetail.tsx`, `PlexSeriesDetail.tsx`, `pages/Downloads.tsx` — wrap download CTAs with `useDownloadPermission` (no downloader logic changed)

**Not touched**
- `src/hooks/use-downloads.ts`, `src/services/native/*`, `src/services/downloads-sync.ts`, everything under `android/`, `capacitor.config.ts`.

## Two things I need from you before I start

1. **IntaSend keys** — I won't request them yet. Confirm this project is your production IntaSend account so I can also request `INTASEND_WEBHOOK_SECRET` when we wire the webhook.
2. **First admin email** — which existing account should be seeded as the initial `admin` role?

Approve this plan (or tell me what to change) and I'll ship it. I'll do the DB migration first, then the permission layer, redesigned Premium page, and admin dashboard.
