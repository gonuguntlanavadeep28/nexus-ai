# NEXUS AI — App (Phase 10: Community, Notifications, Administration)

Implementation of the **approved Concept H design** ("Student to Hired — restraint + scale",
final visual approval 2026-12-31). Phase 04 delivered the foundation; Phase 05 builds the
premium landing page: cinematic real-time 3D chrome hero (R3F), headline "Your Education.
Your Skills. Your Future.", animated capabilities and honest showcase sections (mentor,
colleges, interviews, resume, community), final CTA ("Student to Hired." brand line retained)
and footer. Phase 06 adds **real Supabase Auth** (register/login/logout/password recovery,
SSR-cookie sessions, proxy route protection), 3-step onboarding, profile editing and a
real-data dashboard (education summary, skills, profile-based progress, learning milestones,
recent activity, rule-based project recommendations, module shortcuts). Phase 07 adds the
**AI Intelligence Engine**: mentor chat (mentor/study/programming/AI-ML modes, persisted
conversations) and an AI hub (projects, interview questions/evaluate, resume feedback,
skill-gap, roadmap) behind `/api/v1/ai/*`, with a provider abstraction — **demo mode by
default** (deterministic, clearly labelled local samples, $0, no paid calls) and any
OpenAI-compatible live provider (Gemini default `gemini-3.5-flash-lite`, live-verified
2026-12-31; also Ollama local no-key, Groq, OpenRouter) via
server-only env; daily Asia/Kolkata quotas, burst rate limit, per-attempt metering.
See `docs/AI_SETUP.md` (apply migration `0006` for durable metering/quota counting).
It activates when Supabase env vars are set — see `docs/SUPABASE_SETUP.md`; without them
the app builds/runs and honestly shows "Accounts not connected yet" (no fake auth).
Phase 08 adds **College Research** (`/colleges`, guest browse, search/state/branch/course/type
filters, detail with sourced fees/placements/programmes/admission or "Information not
verified", compare up to 3, save, labelled eligibility estimate) and the **Interview
Community** (`/community`, authenticated experiences with rounds/questions/difficulty,
comments, likes, saved questions, reports, admin moderation queue at `/admin/moderation`;
posting limits 3 experiences / 20 comments / 10 reports per day, HTML stripped, display
names only). College seed: 20 colleges researched from official sources 2026-12-31
(`docs/COLLEGE_DATA_SOURCES.md`); fees/placements are absent where no official source with
a year was verified — never fabricated. **Apply `docs/phase08-setup.sql`** (migration 0007
+ seed, one paste) in the Supabase SQL editor to activate live data/grants; until then
colleges show an honest empty state and community writes are blocked by missing grants.
Phase 09 adds **Career Intelligence Modules**: **Resume Analyser** (`/resume`, PDF upload
max 5MB with magic-byte validation, server-side extraction via unpdf, deterministic checks
+ AI/demo structured report, ATS score labelled an AI-assessed estimate — never an
employer's real screening system, private storage bucket, own-file signed downloads),
**AI Interview Preparation** (`/interviews`, 11 topics Python→HR, difficulty + role,
curated demo question bank, rubric evaluation correctness/depth/examples/communication
labelled AI-assessed, session history + topic progress, no code execution), and
**Career Roadmap** (`/roadmap`, personalised from profile skills/interests/roles +
experience + weekly hours, weekly tasks, project milestones, completion tracking saved
in DB, no fabricated certificates/offers/eligibility). **Apply `docs/phase09-setup.sql`**
(migration 0008: table grants + private `resumes` storage bucket + own-folder policies)
in the Supabase SQL editor; until then paste-text resume analysis works and modules show
honest migration-pending notices. Live test: `node scripts/test-phase09.mjs`.
Phase 10 adds **Community, Notifications and Administration**: student
**Discussions** (`/discussions`, categories general/academics/placements/projects/
higher-studies/campus-life, discussion vs Q&A with accepted answers, threaded
comments/replies, likes, saved posts, search, category/type filters, new/top sort,
reports, owner edit/delete, 5 posts / 20 comments / 10 reports per day, HTML
stripped, display names only — distinct from the Phase 08 Interview Community),
**Notifications** (bell with unread count, `/notifications`, comment/reply/like/
moderation-outcome notifications created by security-definer DB triggers — clients
cannot forge notifications for others — plus deduped in-app learning reminders from
roadmap/goals; no email yet, labelled), and a role-protected **Admin dashboard**
(`/admin` real DB analytics, `/admin/users` suspend/reactivate/promote/demote with
self/last-admin safeguards and minimised personal info — no email/marks/skills,
`/admin/colleges` create/edit/publish with mandatory source URL+name+verification
date, `/admin/reports` unified queue, `/admin/community` remove/restore,
`/admin/moderation` interview queue). Admin role is resolved server-side from
`profiles` on every page/API (browser-supplied roles are never read) with RLS
`is_admin()` as backstop; every admin action writes the `moderation_actions` audit
log. **Apply `docs/phase10-setup.sql`** (migration 0009) in the Supabase SQL editor,
then promote yourself to admin once:
`update public.profiles set role='admin' where id=(select id from auth.users where email='you@example.com');`
Until then discussions/notifications show honest migration-pending notices and
admin-positive tests warn. Live test: `node scripts/test-phase10.mjs`
(admin checks via `TEST_ADMIN_EMAIL`/`TEST_ADMIN_PASSWORD`).
**No deployment.** Stop after Phase 10; next phase needs user approval.

Design sources of truth (in `../`): `DESIGN_SYSTEM.md`, `design/tokens.css`,
`design/prototype.html`, `design/preview-landing.png`, `design/preview-dashboard.png`.
Requirements/architecture: `../PRODUCT_REQUIREMENTS.md`, `../SYSTEM_ARCHITECTURE.md`,
`../DATABASE_DESIGN.md` (schema + RLS/security), `../API_CONTRACTS.md` (API + AI services),
`../RESOURCE_AUDIT.md`, `../TECH_STACK.md` (partly superseded by Phase 03 decisions:
Supabase only, no Convex).

## Stack (each dependency justified)

| Package | Why |
|---|---|
| next 16.5.3, react 19.3.1 | App Router framework (approved stack) |
| typescript ~5.9 (strict) | Type safety; pinned to 5.9 line for Next/tooling compatibility |
| tailwindcss 4.3 + @tailwindcss/postcss | Utility styling driven by Concept H tokens (`@theme`) |
| @radix-ui/react-{dialog,dropdown-menu,tooltip,slot} | Accessible primitives under shadcn/ui-style components |
| class-variance-authority, clsx, tailwind-merge | shadcn/ui variant + class composition utilities |
| lucide-react | Icon set (approved) |
| motion 15 | Component-level interactions only (mobile menu, app page fade) |
| gsap 3.15 | Scroll-driven reveals only (ScrollTrigger) |
| sonner | Toast notifications |
| zod 4 | Env validation + auth form validation |
| eslint 10 + eslint-config-next, prettier | Lint/format conventions |
| three 0.188 | WebGL renderer for the cinematic chrome hero (Phase 05) |
| @react-three/fiber 9.8 | React renderer for Three.js (React 19 compatible) |
| @react-three/drei 10.7 | Environment/Lightformer (local env map, no HDR download), ContactShadows |
| @types/three (dev) | Three.js types for strict TS |
| @supabase/supabase-js 2.121 | Supabase Auth + Postgres client (anon key + RLS) |
| @supabase/ssr 0.12 | SSR cookie session handling for Next.js server/proxy |
| @playwright/test | Shell interaction/responsive/reduced-motion tests (dev only) |

Animation ownership rule: Motion = component micro-interactions; GSAP = scroll reveals;
CSS = CTA rollover, marquee, expanding accordion, chrome float. Never two libraries on the
same element/property. `prefers-reduced-motion` disables marquee/float/reveals/transitions.

## Run

```bash
npm install
npm run dev          # http://localhost:3000
npm run typecheck    # tsc --noEmit (strict)
npm run lint         # eslint
npm run build        # production build
npm run start        # serve production build
npm run test:e2e     # Playwright (needs a production build; starts server on :3100)
```

Environment: copy `.env.example` to `.env.local` and set the Supabase URL + anon/publishable
key to activate accounts (full steps: `docs/SUPABASE_SETUP.md`, migrations in
`../supabase/migrations/` 0001–0005 applied in order, plus `0006` for AI metering). The app also runs with **no env vars
set** in honest not-connected mode; `src/lib/env.ts` Zod-validates and tolerates missing
optional vars. The service-role key is not needed for Phase 06 and must never reach the
browser. No secrets in git (`.env*` ignored except `.env.example`).

Two-user RLS security test (after setup): `node scripts/test-rls.mjs` with the Supabase
URL + anon key in env — proves cross-user read/update/delete/insert are blocked.
AI tests: `node scripts/test-ai-provider.mjs` (unit, mock provider, no network) and
`node scripts/test-ai.mjs` (live API against a running server: all 10 features,
persistence, isolation, validation; usage-increment check warns until 0006 is applied).

## Structure

```
src/
  app/
    layout.tsx            fonts (Archivo / Instrument Serif italic / JetBrains Mono), providers, toaster
    globals.css           Concept H tokens → Tailwind @theme, base + component classes
    (marketing)/          public shell + landing page (approved prototype, faithful)
    (auth)/login|register|forgot-password|reset-password
                          Supabase Auth forms (server actions; honest not-connected state)
    auth/callback         email-confirmation / recovery code exchange
    (app)/dashboard       real-data dashboard (own RLS rows; honest empty states)
    (app)/mentor          AI mentor chat (4 modes, history, demo/live badge, quota)
    (app)/ai              AI hub tabs (projects/interview/resume/skill-gap/roadmap)
    api/v1/ai/            chat, conversations, conversations/[id], feature, usage
    (app)/onboarding      3-step onboarding (education, marks, direction)
    (app)/profile         profile editing (same form, own data only)
    not-found/error/loading
  components/
    ui/                   button, input/label/field-error, card, badge, dialog, dropdown-menu,
                          tooltip, skeleton, empty/error states, sonner toaster
    layout/               logo, section shell, marketing nav, footer, app shell, dialog preview
    marketing/            GSAP reveal root, chrome knot hero asset, expanding accordion, marquee, FAQ
    auth/                 auth + password forms
    ai/                   mentor chat, AI hub, safe markdown-lite renderer
    profile/              multi-step profile form, milestones
  lib/                    utils (cn), env validation, validations/{auth,profile},
                          supabase/{client,server,proxy,types}, auth/{actions,
                          profile-actions,student}, profile-insights (rule-based),
                          ai/{types,demo,openai-compatible,prompts,config,
                          service,validation,api-auth} (server-only provider
                          abstraction; demo default, no NEXT_PUBLIC_ AI vars)
  proxy.ts                session refresh + protected-route redirects
docs/SUPABASE_SETUP.md    project creation, migration order, auth URLs, RLS test
docs/AI_SETUP.md          demo mode, migration 0006, Ollama/Groq/Gemini/OpenRouter env
tests/shell.spec.ts       Playwright: landing, accordion, FAQ, auth validation/toast,
                          dashboard dialog/dropdown, mobile menu, reduced motion, keyboard focus
screenshots/              desktop/tablet/mobile captures of landing + app shell
```

## What is real vs placeholder (honest inventory)

Real: routing, responsive shells, design tokens/components, landing content/interactions
(expanding accordion, FAQ, marquee, GSAP reveals, mobile menu), form validation, dialog /
dropdown / tooltip behaviour, toasts, empty/loading/error states, accessibility foundations.
Phase 06: Supabase Auth flows (register/login/logout/recovery/callback), proxy + server
route protection, onboarding/profile saving to `profiles` + `student_profiles`, dashboard
from own rows, milestones CRUD, activity events — all behind RLS, server-validated, session
id only (client-sent ids ignored). Verified locally: typecheck/lint/build (zero env AND
dummy env), Playwright without live Supabase.

Pending live verification (needs the user's Supabase project): email confirmation and
recovery delivery, and `scripts/test-rls.mjs` two-user isolation against the real project.
Phase 07: mentor chat + AI hub live in demo mode by default (labelled samples from the
student's own profile), live via any OpenAI-compatible provider; nav Mentor/Roadmap/
Interviews/Resume enabled, dashboard shortcuts open the real modules.
Phase 08: colleges + community modules as above (nav Colleges/Community enabled).
Placeholder: live AI until a provider is configured; college fees/placements mostly
"Information not verified" until official sourced data is added; live Phase 08 data
until phase08-setup.sql is applied.

## Design system notes

Near-black `#0a0a0a`, charcoal cards `#141414`, 1px hairlines, single lime accent `#c8f31d`,
Archivo + Instrument Serif italic accent + JetBrains Mono meta, strict 4-step type scale,
one radius system (frame 28 / panel 24 / card 18 / inner 12 / pill), white pill CTA with black
inset arrow chip + label rollover, hairline grid with "+" marks, inset rounded hero frame,
diagonal lime marquee (one maximum). Landing = Persuade mode; app = Operate mode (same tokens,
clearer/denser). WCAG 2.2 AA practices: lime focus rings, ≥44px targets, semantic landmarks,
aria-expanded/selected, reduced-motion support. `--grey-2` raised to `#8a8a84` for AA meta text.


## Phase 05 — 3D hero notes

- Procedural liquid-chrome torus knot (`src/components/marketing/hero-scene.tsx`):
  `meshPhysicalMaterial` metalness 1 / roughness 0.035, Lightformer environment rendered
  locally (no external HDR), warm key light + lime rim lights, contact shadow, idle
  float/rotation, damped pointer parallax, scroll-linked camera drift (R3F `useFrame`
  only — GSAP keeps scroll reveals, Motion keeps micro-interactions).
- Transparent canvas over the duotone campus photograph, dynamically imported
  (`ssr: false`), DPR capped [1, 1.75] desktop / [1, 1.5] compact, rendering paused
  offscreen (IntersectionObserver).
- Fallback imagery (`chrome-knot-alpha.webp` + photo) for no-WebGL, context/render
  errors (error boundary) and `prefers-reduced-motion` — never a blank hero.
- Mobile is a separate composition: smaller/repositioned knot, reduced geometry
  segments + DPR, stacked headline/CTAs, cards stack — not a shrunk desktop scene.
- Screenshots use versioned filenames (`screenshots/*-v3-phase05.png`) because the
  client app caches same-name images.

## Phase 11 — Security & QA audit (2026-12-31)
See ../SECURITY_AUDIT.md, ../TEST_REPORT.md, ../BUG_TRACKER.md, ../DEPLOYMENT_READINESS.md. Fixes: security headers, CSRF origin check, JSON/upload body caps, search sanitiser, UUID guards, callback redirect hardening — all re-verified by scripts/test-phase11-security.mjs. Verdict: not production-ready until email confirmation+SMTP, npm audit in CI, and production env are done.
