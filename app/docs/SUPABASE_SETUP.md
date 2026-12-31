# NEXUS AI — Supabase Setup (Phase 06)

Phase 06 code is complete and activates the moment these steps are done.
Until then the app honestly shows "Accounts not connected yet" — there is
no fake auth and no localStorage security anywhere.

You need: a free Supabase account (supabase.com). **Never share the
service-role key in chat or commit it** — Phase 06 does not need it at all.

## 1. Create the project

1. supabase.com → **New project**. Name: `nexus-ai`. Pick a strong database
   password (store it in your password manager) and the closest region
   (e.g. Mumbai / ap-south-1 if offered).
2. Wait for provisioning (~1–2 minutes).

## 2. Apply the migrations (in order)

Dashboard → **SQL Editor** → New query. Paste and run each file from
`~/workspace/nexus-ai/supabase/migrations/` **one at a time, in order**:

1. `0001_extensions_enums_helpers.sql`
2. `0002_core_tables.sql` (profiles, student_profiles, colleges, signup trigger)
3. `0003_product_tables.sql` (mentor, interviews, roadmap, activity, …)
4. `0004_rls_policies.sql` (row-level security on every table)
5. `0005_phase06_onboarding_profile.sql` (state, SSC/Intermediate %,
   preferred roles, RLS hardening)

Each should finish with "Success. No rows returned". Do not edit earlier
files or run them out of order. (Alternative: `supabase db push` with the
Supabase CLI if you link the project — same files, same order.)

## 3. Auth settings

Dashboard → **Authentication**:

- **Providers → Email**: enabled. Keep **Confirm email ON** for production
  (the app handles the confirmation flow). For the RLS test script only,
  you may temporarily turn it off — see step 6.
- **URL Configuration**:
  - Site URL: `http://localhost:3000` (change to your production domain at deploy time)
  - Redirect URLs — add both:
    - `http://localhost:3000/auth/callback`
    - `http://localhost:3000/**` (covers `?next=` variants if your project requires exact matches, the first entry is the important one)

## 4. Environment variables

Dashboard → **Project Settings → API**: copy the **Project URL** and the
**anon / publishable key** (safe for browsers — RLS governs access).

```bash
cd ~/workspace/nexus-ai/app
cp .env.example .env.local
# edit .env.local:
# NEXT_PUBLIC_SUPABASE_URL=https://<your-ref>.supabase.co
# NEXT_PUBLIC_SUPABASE_ANON_KEY=<anon key>            (older projects)
#   or NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=<key>     (newer projects)
npm run dev
```

The service-role key is **not** required for Phase 06. Leave it unset.

## 5. Smoke test in the browser

1. Open http://localhost:3000/register — create an account.
2. If email confirmation is on: click the email link (returns to onboarding).
3. Complete onboarding (3 steps) → dashboard shows your real data.
4. Sign out (account menu), try opening `/dashboard` directly → redirected
   to login. Sign back in → dashboard.
5. "Forgot password?" → reset link → choose a new password.

## 6. Two-user RLS security test

Proves one student cannot read/modify another's private data:

```bash
cd ~/workspace/nexus-ai/app
NEXT_PUBLIC_SUPABASE_URL=https://<your-ref>.supabase.co \
NEXT_PUBLIC_SUPABASE_ANON_KEY=<anon-or-publishable-key> \
node scripts/test-rls.mjs
```

Expect `ALL RLS CHECKS PASSED`. If it stops with "email confirmation is
required", temporarily disable **Confirm email** (Authentication →
Providers → Email), re-run, then turn it back on. The script cleans up its
profile rows; you can delete the two `nexus-rls-*` users in
Authentication → Users afterwards.

## Security model (what protects what)

- **Session**: Supabase Auth JWT in SSR cookies (`@supabase/ssr`); the proxy
  refreshes it and guards `/dashboard`, `/onboarding`, `/profile`;
  server pages re-check with `auth.getUser()` (validates with Supabase,
  never trusts cookie contents alone).
- **Authorisation**: server actions ignore any client-sent user id and
  write with the session user's id only; Postgres RLS
  (`auth.uid() = user_id`) enforces ownership even if app code is bypassed.
- **Validation**: every field re-validated server-side with Zod
  (`src/lib/validations/`), plus database check constraints.
- **Private vs public**: marks/skills/state live in `student_profiles`
  (own-row only). The `public_profiles` view exposes display name/avatar
  only. Role/status cannot be self-escalated (trigger in migration 0005).
- **Secrets**: only the anon/publishable key reaches the browser. The
  service-role key is unused in Phase 06.

## Not yet verified until a live project is connected

Email delivery/confirmation, password-recovery emails, and the RLS script
against a real project. Everything else (build, types, lint, Playwright
without live Supabase) is verified in CI-style local runs — see README.
