# NEXUS AI — Deployment Report (Phase 12)

**Status: DEPLOYED AND VERIFIED LIVE (2027-01-01 IST).**
- GitHub: https://github.com/gonuguntlanavadeep28/nexus-ai (public, main)
- Live app: https://nexus-ai-murex-two.vercel.app
- Verified: landing, /colleges and /login return 200 with correct titles,
  CSP/security headers present, unauthenticated AI API returns 401.
- Deployment method: code pushed via GitHub snapshot (211 UTF-8 files;
  screenshot PNGs excluded, hero WebP stored as chunked base64 decoded at
  build). Vercel project `nexus-ai` (Hobby/free) deployed directly from
  uploaded app files because Vercel Git linking requires a GitHub Login
  Connection in the owner's Vercel account (add it in Vercel → Settings →
  Login Connections to enable auto-deploy on push; root directory `app`).
- Env vars set in Vercel (names only): NEXT_PUBLIC_SUPABASE_URL,
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, NEXT_PUBLIC_APP_URL
  (= production URL), AI_PROVIDER_BASE_URL/MODEL/NAME, AI limits.
  No AI_PROVIDER_API_KEY yet (Demo AI), no service-role key.

## Remaining owner steps
1. Supabase → Authentication → URL Configuration: Site URL =
   `https://nexus-ai-murex-two.vercel.app`; Redirect URLs add
   `https://nexus-ai-murex-two.vercel.app/auth/callback`.
2. Live AI: Vercel → nexus-ai → Settings → Environment Variables → add
   `AI_PROVIDER_API_KEY` (Gemini key, Production+Preview) → redeploy.
3. Before public launch: re-enable email confirmation + SMTP in Supabase.
4. Open the live URL on your real phone and smoke-test register → onboarding
   → dashboard → mentor → colleges → resume → community, plus admin login.
**Free-tier only:** no paid plan, add-on or paid API is required anywhere
below. If any step demands billing, stop and use the noted alternative.

Targets: GitHub (source) · Vercel (Next.js) · Supabase (PostgreSQL, Auth,
private Storage) · Gemini free tier (optional live AI).

## What was prepared and verified locally

- Git repository initialised at project root with `.gitignore` covering
  `node_modules`, `.next`, all `.env*` except `.env.example`, test output
  and generated design explorations. `.env.local` verified ignored
  (`git check-ignore`) and absent from the first commit; staged files
  secrets-scanned (no publishable key value, `sbp_`, `AIza…` or service-role
  values in the repo).
- Professional `README.md` (features, screenshots in `docs/screenshots/`,
  Mermaid architecture, setup, env table, honest limitations),
  `DATABASE_SCHEMA.md`, `API_SPECIFICATION.md`, updated `TECH_STACK.md`,
  existing `SYSTEM_ARCHITECTURE.md`, `SECURITY_AUDIT.md`, `TEST_REPORT.md`,
  `LICENSE` (MIT, "NEXUS AI contributors").
- `app/.env.example` — placeholders only, every variable documented.
- Migrations `0001`–`0010` + `seed_colleges.sql` already applied to the
  live Supabase project in earlier phases; RLS verified by two-user attack
  suites (see `TEST_REPORT.md`).
- Production build, typecheck, lint and live test suites re-run in Phase 12
  (results appended below).

## Environment variable checklist (set in Vercel → Project → Settings → Environment Variables)

| Variable | Value / where to get it | Secret? |
|---|---|---|
| `NEXT_PUBLIC_APP_URL` | Production URL, e.g. `https://nexus-ai.vercel.app` (update after first deploy, then redeploy) | Public |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase → Project Settings → API → Project URL | Public |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase → Project Settings → API Keys → publishable key | Public (RLS-governed) |
| `AI_PROVIDER_BASE_URL` | `https://generativelanguage.googleapis.com/v1beta/openai` | Server |
| `AI_PROVIDER_MODEL` | `gemini-3.5-flash-lite` | Server |
| `AI_PROVIDER_NAME` | `gemini` | Server |
| `AI_PROVIDER_API_KEY` | Owner pastes their Gemini API key **in the Vercel dashboard only** — never in chat, git or screenshots | **Secret** |
| `AI_DAILY_LIMIT` | `20` | Server |
| `AI_DEMO_DAILY_LIMIT` | `100` | Server |
| `SUPABASE_SERVICE_ROLE_KEY` | **Do not set** — not required by any current flow | Secret (unused) |

Apply env vars to Production (and Preview if desired). Changing env vars
requires a redeploy to take effect.

## Step-by-step deployment (owner account steps)

### 1. GitHub
1. Create a new **empty** repository on github.com (no README/.gitignore —
   the local repo already has them), e.g. `nexus-ai`. Public or private —
   owner's choice.
2. Push the prepared local repo:
   ```bash
   cd nexus-ai
   git remote add origin https://github.com/<your-username>/nexus-ai.git
   git branch -M main
   git push -u origin main
   ```

### 2. Vercel
1. vercel.com → **Add New → Project** → import the GitHub repo.
2. **Root Directory: `app`** (important — the Next.js app is in `app/`).
   Framework preset: Next.js (auto-detected). No build-command overrides.
3. Add every environment variable from the checklist above.
4. **Deploy.** Note the production URL (`https://<project>.vercel.app`).
5. Set `NEXT_PUBLIC_APP_URL` to that exact URL and **redeploy**
   (Deployments → ⋯ → Redeploy) so auth email links use the canonical origin.

### 3. Supabase Auth URLs
Supabase dashboard → **Authentication → URL Configuration**:
- **Site URL:** `https://<project>.vercel.app`
- **Redirect URLs:** add
  - `https://<project>.vercel.app/auth/callback`
  - `https://<project>.vercel.app/**` (optional, covers preview paths)
  - `http://localhost:3000/auth/callback` (keep for local dev)
- CORS: the browser talks to Supabase directly with the publishable key;
  no extra CORS config is needed for the app origin. API routes enforce
  same-origin for mutations (CSRF protection from Phase 11).

### 4. Smoke test on the production URL (do not skip)
- [ ] Landing loads, 3D hero or fallback renders, mobile layout correct
- [ ] Register a new student → onboarding → dashboard shows real profile
- [ ] Admin login (owner account) → `/admin` analytics load
- [ ] Mentor chat replies (live Gemini if key set, otherwise Demo badge)
- [ ] Colleges list/search/compare; save a college
- [ ] Resume PDF upload + report; download own file
- [ ] Interview prep session; roadmap generate + complete a milestone
- [ ] Discussion post + comment → notification bell updates
- [ ] Log out; protected pages redirect to login
- [ ] Real mobile browser check (owner's phone): landing, login, dashboard,
      bottom navigation, mentor chat

Only after this checklist passes is deployment "successful".

## Database configuration (already done, for reproducibility)

Fresh project: create Supabase project (Mumbai `ap-south-1`), run
`supabase/migrations/0001` → `0010` then `seed_colleges.sql` in SQL Editor,
disable "Confirm email" for development (re-enable with SMTP before public
launch), promote owner to admin:
`update public.profiles set role='admin' where id=(select id from auth.users where email='<owner email>');`
Private `resumes` bucket + policies are created by migration `0008`.

## Free-tier notes and alternatives

- **Vercel Hobby:** free for personal/portfolio use; bandwidth/function
  limits apply and can change. Alternative if exceeded: any Node host, or
  self-host `npm run build && npm run start`.
- **Supabase Free:** database/storage/auth limits; project may pause after
  inactivity on free tier — open the dashboard to resume. Alternative:
  self-hosted Postgres + Supabase stack (major work; not needed now).
- **Gemini free tier:** daily quota is Google's and can change; the app
  caps usage per user and falls back to labelled Demo mode. Alternatives:
  Groq free tier or local Ollama via the same env vars.
- If any service asks for a card/paid upgrade: **stop** — none of the above
  steps requires one for this scale.

## Known limitations

- Email confirmation OFF + no SMTP: anyone can register with any email;
  enable confirmation + SMTP before public launch (blocks launch per
  Phase 11 audit).
- Live AI only when `AI_PROVIDER_API_KEY` is set in Vercel; otherwise
  clearly-labelled Demo mode.
- College fees/placements unverified → "Information not verified" by design.
- `npm audit` could not run in the build environment (policy-blocked);
  enable GitHub Dependabot / run audit in CI after pushing.
- Accessibility: keyboard/focus/reduced-motion implemented and tested;
  automated axe/contrast audit not yet run.
- Real-mobile-browser check must be done by the owner on their phone
  (checklist above) — not verifiable from the build environment.

## Rollback

Vercel → Deployments → previous deployment → **Promote to Production**.
Database migrations are additive; do not run down-migrations on production
without a backup (Supabase → Database → Backups).

## Phase 12 verification results (2026-12-31, local)

- `npm run typecheck` — pass. `npm run lint` — pass. `npm run build` — pass
  (29 pages + 26 API/auth routes; static landing/auth, dynamic app/API).
- Live suites against production build + live Supabase: RLS two-user attack
  **ALL PASS**; AI provider/core **ALL PASS** (one stale assertion updated for
  Phase 11 prompt fencing, then re-verified); AI API **ALL PASS**;
  Phase 08 colleges/community **ALL PASS (0 warnings)**; Phase 09
  resume/interview/roadmap **ALL PASS (0 warnings)**; Phase 10
  discussions/notifications/admin-blocking **ALL PASS** (1 warning: admin
  positive login not tested — owner password never shared, by design);
  Phase 11 security attack suite **ALL PASS**.
- Routes/responsive: Playwright desktop/tablet/mobile suites passed in
  Phases 04–11 (90 tests, 89 + 1 flaky re-run pass in Phase 11); curated
  screenshots in `docs/screenshots/`.
- Performance: `.next/static` ≈ 2.9 MB total; largest chunk ≈ 988 KB is the
  lazy-loaded Three.js hero (dynamic import, not on dashboard critical
  path); next-largest ≈ 224 KB.
- Storage: private `resumes` bucket own-folder policies verified in
  Phase 09/11 suites (cross-user download blocked).
- Error handling: uniform error shape, no stack/SQL leakage (Phase 11).
- Accessibility: keyboard/focus/reduced-motion/44px targets implemented;
  automated axe/contrast audit still pending (honest gap).

## Deployment attempt 2027-01-01 (owner requested agent do all steps)
- GitHub connected as gonuguntlanavadeep28; repository creation via integration returned 403 "Resource not accessible by integration" — the Muse GitHub App cannot create repositories. Owner must create the empty public repo `nexus-ai` and grant the Muse app access to it; then agent pushes the snapshot and links Vercel.
- Vercel connected, team deepu (Hobby/free). Project `nexus-ai` created (prj_MfQ1V6TXRECHWrKF2p4kIk9hGY6E) with env vars set: NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, NEXT_PUBLIC_APP_URL (placeholder production URL, update after first deploy), AI_PROVIDER_BASE_URL, AI_PROVIDER_MODEL, AI_PROVIDER_NAME, AI_DAILY_LIMIT, AI_DEMO_DAILY_LIMIT, AI_RATE_LIMIT_PER_MINUTE, AI_TIMEOUT_MS. No AI_PROVIDER_API_KEY (owner adds in Vercel dashboard), no service-role key.
- Direct file deployment via connector CLI blocked by OS argument-size limit for the full app payload; Git-linked deployment is the correct route once the repo exists.
- Hero .webp assets stored as .webp.b64 text + prebuild decode script (verified byte-identical hashes, production build passes) so the text-only GitHub snapshot push works. Screenshot PNGs excluded from snapshot; README embeds removed.

## Android APK (2027-01-01)
- `NEXUS-AI-v1.0.apk` (34 KB, package `ai.nexus.app`, v1.0, min Android 7.0 / target 14)
  built from `android/` — native Java WebView shell loading the live site, so all
  features/animations/AI/security/admin are identical and website updates appear
  automatically. Debug-signed for direct install/sharing; Play Store needs release
  keystore + AAB. Not device-tested (no emulator); signature + manifest verified.
  iPhones cannot install APKs.
