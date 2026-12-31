# NEXUS AI

**Your Education. Your Skills. Your Future.**

A premium AI-powered student career and education platform for Indian college
students — B.Tech and diploma students, engineering graduates, AI/ML and
Computer Science students, job seekers and freshers. Built as a demonstrable
career portfolio project: real authentication, a real database with
row-level security, a provider-independent AI engine, and honest data
practices throughout (no fabricated college statistics, placements,
testimonials or AI scores presented as facts).

> Screenshots are kept with the local project archive; the live deployment shows the real interface.

## Features

- **Cinematic landing page** — live React Three Fiber liquid-chrome hero over
  duotone campus photography, GSAP scroll reveals, Motion micro-interactions,
  separate mobile composition, WebGL/reduced-motion fallback imagery.
- **Authentication & onboarding** — Supabase email/password auth, password
  recovery, protected routes, 3-step onboarding (education, marks, skills,
  interests, preferred roles), profile editing, real-data dashboard.
- **AI Intelligence Engine** — provider-independent server-side AI service:
  career mentor chat with history, study assistance, programming and AI/ML
  guidance, project recommendations, interview question generation and
  answer evaluation, resume feedback, skill-gap analysis, personalised
  roadmap. Daily quotas, rate limits, usage metering, prompt-injection
  hardening, facts-vs-suggestions labelling. Runs in clearly-labelled
  **Demo mode** at $0 until a provider key is configured (Gemini free tier
  verified; any OpenAI-compatible provider or local Ollama works).
- **College Research** — search/filter/compare/save, 20 colleges seeded from
  official sources with source URL + verification date per record; unverified
  fields display "Information not verified" rather than guesses. Eligibility
  estimates are labelled estimates, never admission guarantees.
- **Interview Community** — experiences with rounds/questions/difficulty,
  comments, likes, saved questions, reports, moderation queue.
- **Resume Analyser** — private PDF upload (own-folder storage policies),
  server-side text extraction, deterministic checks + structured report,
  job-description matching. Scores are AI-assessed estimates, not any
  employer's real screening system.
- **AI Interview Preparation** — 11 topics × difficulty × job role, curated
  question bank, rubric evaluation with explanations, session history.
- **Career Roadmap** — personalised weekly tasks and project milestones from
  profile, experience and available learning time, with progress tracking.
- **Community & Notifications** — discussions/Q&A with accepted answers,
  search, categories, likes, saves, reports; notification bell for comments,
  replies, likes, moderation outcomes and learning reminders.
- **Admin Dashboard** — server-side role checks, user management, college
  data management (source fields mandatory), report/community/interview
  moderation, real usage analytics, audit logging of every admin action.

| College Research | AI Mentor |
|---|---|
| **Resume Analyser** | **Career Roadmap** |
| **Discussions** | **Mobile** |

## Architecture

```mermaid
flowchart TB
  subgraph Client["Browser"]
    UI["Next.js App Router UI<br/>React 19 · Tailwind 4 · Motion · GSAP · R3F hero"]
  end
  subgraph Vercel["Vercel (free tier)"]
    API["Next.js server<br/>API routes /api/v1 · Server Actions · Zod validation"]
    AI["AI service (provider-independent)<br/>Demo provider · OpenAI-compatible adapter"]
  end
  subgraph Supabase["Supabase (free tier)"]
    AUTH["Auth<br/>email/password · sessions"]
    DB[("PostgreSQL<br/>RLS on every table")]
    ST["Storage<br/>private resumes bucket"]
  end
  GEM["AI provider (optional)<br/>Gemini free tier / Groq / Ollama"]
  UI --> API
  API --> AUTH
  API --> DB
  API --> ST
  API --> AI
  AI -. "only when key configured" .-> GEM
```

Defence in depth: API routes authenticate, authorise and validate with Zod;
Postgres Row Level Security independently enforces own-row access; the
client-supplied user id/role is never trusted. See
[SYSTEM_ARCHITECTURE.md](SYSTEM_ARCHITECTURE.md),
[DATABASE_SCHEMA.md](DATABASE_SCHEMA.md),
[API_SPECIFICATION.md](API_SPECIFICATION.md),
[SECURITY_AUDIT.md](SECURITY_AUDIT.md) and
[TEST_REPORT.md](TEST_REPORT.md).

## Tech stack

Next.js 16 (App Router) · React 19 · TypeScript strict · Tailwind CSS 4 ·
shadcn/ui-style components on Radix · Lucide · Motion · GSAP ·
Three.js / React Three Fiber · Sonner · Zod · Supabase (PostgreSQL, Auth,
Storage) · unpdf · Playwright. Details: [TECH_STACK.md](TECH_STACK.md).

## Local setup

Prerequisites: Node.js ≥ 20.9, a free [Supabase](https://supabase.com)
project (Mumbai `ap-south-1` recommended for Indian users).

```bash
git clone <your-repo-url>
cd nexus-ai/app
npm install
cp .env.example .env.local   # fill in your Supabase URL + publishable key
npm run dev
```

Database: run the ordered migrations in `supabase/migrations/`
(`0001` → `0010`, then `seed_colleges.sql`) in the Supabase SQL Editor, or
paste the combined setup files in `app/docs/`. Full steps:
[app/docs/SUPABASE_SETUP.md](app/docs/SUPABASE_SETUP.md) and
[app/docs/AI_SETUP.md](app/docs/AI_SETUP.md).

The app also builds and runs with **no env vars set**, in an honest
"not connected / demo" state — useful for UI review.

## Environment variables

Placeholders only in [`app/.env.example`](app/.env.example). Summary:

| Variable | Public? | Purpose |
|---|---|---|
| `NEXT_PUBLIC_APP_URL` | public | Canonical app URL (auth email links) |
| `NEXT_PUBLIC_SUPABASE_URL` | public | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | public (RLS-governed) | Supabase publishable/anon key |
| `SUPABASE_SERVICE_ROLE_KEY` | **secret, optional** | Not required by current flows |
| `AI_PROVIDER_BASE_URL` | server | OpenAI-compatible endpoint (Gemini default) |
| `AI_PROVIDER_MODEL` | server | e.g. `gemini-3.5-flash-lite` |
| `AI_PROVIDER_API_KEY` | **secret** | Enables live AI; absent = Demo mode |
| `AI_DAILY_LIMIT` / `AI_DEMO_DAILY_LIMIT` | server | Per-user daily AI quotas (IST) |

Never commit real values. `.env*` files are git-ignored.

## Testing

```bash
cd app
npm run typecheck
npm run lint
npm run build
npm run test:e2e          # Playwright (desktop/tablet/mobile)
node scripts/test-rls.mjs # two-user RLS attack test (needs live Supabase)
```

Live suites for AI, colleges/community, resume/interview/roadmap,
discussions/notifications/admin and a Phase 11 security attack suite live in
`app/scripts/`. Results: [TEST_REPORT.md](TEST_REPORT.md).

## Deployment (free tier)

Vercel (Next.js) + Supabase (DB/Auth/Storage) + GitHub. Step-by-step guide,
env checklist, Supabase Auth URL configuration and smoke-test checklist:
[DEPLOYMENT_REPORT.md](DEPLOYMENT_REPORT.md). No paid plan, add-on or paid
API is required; free-tier limits can change — verify at deploy time.

## Honest limitations

- AI runs in labelled Demo mode until `AI_PROVIDER_API_KEY` is set in the
  server environment; free-tier AI quotas are the provider's, not guaranteed.
- College fees/placements are **not yet verified** from official sources and
  display "Information not verified" — by design, never fabricated.
- Email confirmation is off for development; enable it with proper SMTP
  before public launch. See [DEPLOYMENT_READINESS.md](DEPLOYMENT_READINESS.md).
- No code execution in interview prep (AI review of approach/answers only).

## Licence

[MIT](LICENSE) — copyright NEXUS AI contributors.
