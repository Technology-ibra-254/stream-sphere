# iBlix — migrate to your own Supabase Free Tier project

This kit moves the iBlix backend (database, auth, edge functions, storage) into a Supabase
project you own and control, so you can pause/resume it yourself.

Nothing in the app code is hardcoded to a specific backend except three places listed in
step 6 — everything else reads the `VITE_SUPABASE_*` environment variables.

---

## 1. Create the project

1. Sign up at supabase.com and create a new project (Free tier).
2. Pick a region close to your users (e.g. `eu-central-1` or `us-east-1` for Kenya latency).
3. Save the database password — you need it for the CLI.
4. From **Project Settings → API**, copy:
   - Project URL (`https://<ref>.supabase.co`)
   - Project ref (`<ref>`)
   - `anon` / publishable key
   - `service_role` key (keep secret)

## 2. Create the schema

In **SQL Editor**, run these two files in order:

1. `000_prereqs.sql` — creates the `avatars` storage bucket
2. `001_full_schema.sql` — all tables, grants, RLS policies, functions, triggers and the
   email queue infrastructure, consolidated from `supabase/migrations/`

If a statement fails because an extension is unavailable on the Free tier
(`pg_cron`, `pgmq`, `pg_net`), enable it under **Database → Extensions** and re-run
that block. The email-queue section is optional: skip it if you don't use custom
transactional email.

## 3. Configure auth

**Authentication → Providers**

- **Email**: enabled. Turn "Confirm email" off (iBlix auto-confirms signups).
- **Google**: paste the same Client ID / Client Secret from your Google Cloud Console
  OAuth client.
- **Apple**: paste the same Services ID, Team ID, Key ID and private key.

**Authentication → URL Configuration**

- Site URL: `https://www.iblix.app`
- Redirect URLs (add all):
  - `https://www.iblix.app/**`
  - `https://iblix.app/**`
  - `https://reel-verse-plex.lovable.app/**`
  - `app.iblix://auth/callback` (Android deep link)
  - `http://localhost:8080/**`

**Google Cloud Console → your OAuth client → Authorized redirect URIs**

- `https://www.iblix.app/auth/v1/callback` (proxied — keeps "iblix.app" on the consent screen)
- `https://<new-ref>.supabase.co/auth/v1/callback`

Do the same for the Apple Services ID return URLs.

## 4. Deploy the edge functions

Install the Supabase CLI, then from the project root:

```bash
supabase login
supabase link --project-ref <new-ref>
supabase functions deploy ai-search auth-email-hook check-payment-status \
  create-paystack-checkout paystack-webhook plexhd-proxy plexhd-stream-url \
  process-email-queue tv-link
```

`supabase/config.toml` already sets `verify_jwt = false` for the public webhook and
callback functions; update `project_id` in that file to `<new-ref>` first.

## 5. Set the function secrets

**Edge Functions → Secrets** (or `supabase secrets set KEY=value`):

| Secret | Notes |
| --- | --- |
| `PAYSTACK_SECRET_KEY` | from your Paystack dashboard |
| `PAYSTACK_PUBLIC_KEY` | from your Paystack dashboard |
| `PLEXHD_API_KEY` | streaming source |
| `PLEXHD_BASE_URL` | streaming source |
| `PLEXHD_TOKEN` | streaming source |
| `PLEXHD_URL_SIGNING_KEY` | any long random string (used for HMAC-signed URLs) |
| `PLEXHD_PRIMARY_BASE_URL` | optional mirror preference |
| `PLEXHD_HEALTH_PATH`, `PLEXHD_PROBE_TIMEOUT_MS` | optional tuning |
| `LOVABLE_API_KEY` | only if you keep the AI search on the Lovable gateway; otherwise swap `ai-search` to a Gemini/OpenAI key |
| `LOVABLE_SEND_URL` | only if you keep the managed email sender |

`SUPABASE_URL`, `SUPABASE_ANON_KEY` and `SUPABASE_SERVICE_ROLE_KEY` are injected
automatically by Supabase — do not set them manually.

Also set the Paystack webhook URL in the Paystack dashboard to:
`https://<new-ref>.supabase.co/functions/v1/paystack-webhook`

## 6. Point the app at the new project

**Frontend env vars** (Vercel → Project → Settings → Environment Variables, and a local
`.env.local` for development — Vite loads `.env.local` over `.env`):

```
VITE_SUPABASE_URL=https://<new-ref>.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=<new anon key>
VITE_SUPABASE_PROJECT_ID=<new-ref>
```

**Three files still name the old project ref — update each to `<new-ref>`:**

1. `vercel.json` → the `/auth/v1/:path*` rewrite destination
2. `supabase/config.toml` → `project_id`
3. `public/app-version.template.json` and `src/services/app-updater.ts` → the version-check URL

Then redeploy the web app and rebuild the Android APK so the WebView picks up the new
config.

## 7. Migrate existing data (optional)

Only possible once the old project is reachable again. With both connection strings:

```bash
# schema-less data dump of the app tables from the old project
pg_dump "<old-connection-string>" \
  --data-only --no-owner \
  -t public.profiles -t public.watch_progress -t public.user_downloads \
  -t public.user_roles -t public.subscription_payments -t public.ai_search_usage \
  -t public.title_likes -t public.title_comments -t public.tv_link_codes \
  > iblix-data.sql

psql "<new-connection-string>" -f iblix-data.sql
```

Auth users cannot be dumped with `pg_dump` on hosted Supabase — use
**Authentication → Users → Export** on the old project and the Admin API
(`supabase.auth.admin.createUser`) on the new one, or simply let users sign in again
(profiles are recreated by the `handle_new_user` trigger). Adjust the table list to
whatever exists in `001_full_schema.sql`.

## 8. Verify

- Email sign-up + sign-in
- Google sign-in (consent screen should read `iblix.app`)
- Apple sign-in
- Continue Watching / My List write and read back
- A Paystack test payment reaching `paystack-webhook`
- Video playback through `plexhd-proxy`
