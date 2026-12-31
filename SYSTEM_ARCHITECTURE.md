# NEXUS AI — System Architecture (Phase 03)

**Version:** 1.0 · **Date:** 2026-12-31 · **Status:** For user inspection. Nothing initialised, no Supabase project created, no migrations applied, no application code written.
**Approved decisions implemented here:** Supabase PostgreSQL (only primary database — **no Convex, no second database**), Supabase Auth, Supabase Storage, Next.js server-side API routes, Zod validation, TypeScript throughout. Email/password + email verification in production, student/admin roles with server-side verification, guest access (landing + limited college browsing, no private data, login for AI/submissions), provider-independent AI with no paid calls by default, quotas + per-user metering + BYOK demo mode, Asia/Kolkata / INR / Indian education terminology, 30–50 verified college records with source + verification date, unverified marked as such.
**Companions:** `PRODUCT_REQUIREMENTS.md` · `RESOURCE_AUDIT.md` · `DATABASE_DESIGN.md` · `API_CONTRACTS.md` · `supabase/migrations/` (prepared, not applied)

> Note: your Phase 03 prompt ended mid-sentence at "Prepare an ordered…" — interpreted as *prepare an ordered migration plan/files*. If Task 7 meant something else, say so and it will be adjusted.

## 1. Architecture overview

```mermaid
flowchart TB
  subgraph Client["Browser (mobile-first)"]
    UI["Next.js App Router UI<br/>React + TypeScript + Tailwind + shadcn/ui<br/>Motion (UI) · GSAP (scroll) · R3F 3D hero (lazy)"]
  end
  subgraph Server["Next.js server (Vercel target)"]
    RSC["Server Components<br/>(public/landing, college browse)"]
    API["API Routes /api/v1/*<br/>Zod validation · authz · rate limits"]
    AI["AI Service Layer<br/>provider abstraction · quotas · metering"]
    JOBS["Background tasks<br/>(resume extraction, cleanup)"]
  end
  subgraph Supabase["Supabase (only backend platform)"]
    AUTH["Supabase Auth<br/>email/password · verification · sessions"]
    DB[("PostgreSQL<br/>RLS on every table")]
    ST["Storage<br/>private resumes bucket"]
  end
  EXT["AI providers (optional, BYOK/free-tier)<br/>behind adapter interface"]
  UI --> RSC
  UI --> API
  API --> AUTH
  API --> DB
  API --> ST
  API --> AI
  AI --> EXT
  AI --> DB
  JOBS --> DB
  JOBS --> ST
```

**Principles**
- **One database, one auth, one storage** (Supabase). No Convex, no Redis, no second store in MVP. Rate limiting/quota counters live in Postgres (sufficient at MVP scale; documented upgrade path if traffic grows).
- **Defence in depth:** Next.js API routes enforce authn/authz/validation/rate limits; Postgres RLS enforces ownership again at the data layer. A bug in one layer does not expose another student's data.
- **Client never trusted:** role, ownership, quota, and price/fee facts are always resolved server-side from the session + database. Request bodies never carry `user_id`/`role` that the server believes.
- **Service-role key is server-only**, used narrowly (admin operations after role check, AI metering writes, storage signing after ownership check). Browser uses anon key + user JWT, constrained by RLS. Direct client-to-Supabase reads allowed only where RLS makes them safe (public colleges, own profile); all mutations of consequence go through API routes for validation/rate limiting/audit.
- **Zero-cost by default:** Supabase/Vercel free tiers (limits verified at setup, documented, exit path = standard Postgres + Next.js, portable), AI off/BYOK/demo unless configured, minimal dependencies.

## 2. Authentication flow

```mermaid
sequenceDiagram
  actor S as Student
  participant UI as Next.js UI
  participant API as API Routes
  participant AUTH as Supabase Auth
  participant DB as Postgres (RLS)
  S->>UI: Register (name, email, password)
  UI->>AUTH: signUp
  AUTH-->>S: Verification email (production)
  S->>AUTH: Verify link
  AUTH->>DB: Trigger creates profiles row (role=student)
  S->>UI: Login
  UI->>AUTH: signInWithPassword
  AUTH-->>UI: Session (httpOnly cookies via SSR helper)
  UI->>API: Request + session cookie
  API->>AUTH: Validate session server-side (getUser)
  API->>DB: Query with user JWT (RLS applies)
  Note over API,DB: Admin routes additionally check<br/>profiles.role = 'admin' server-side
  S->>UI: Logout / password recovery
  UI->>AUTH: signOut / resetPasswordForEmail (expiring link)
```

- Sessions: Supabase SSR cookie handling, refreshed in middleware; protected routes redirect to `/login?next=…`.
- Role lives in `public.profiles.role`, **not** in client-editable user metadata. Role changes only via admin API (service role) with audit entry; last-admin demotion blocked.
- Suspended users (`profiles.status='suspended'`): API rejects writes, RLS policies exclude suspended authors' new content; login shows clear suspended message.
- Email verification required in production before onboarding/AI use; local dev may auto-confirm (documented, never in production config).

## 3. AI service architecture

Five domain services over one provider abstraction. No paid calls by default: if no provider key/BYOK is configured, AI features return a graceful `AI_NOT_CONFIGURED` state and the rest of the product works fully.

```mermaid
flowchart LR
  REQ["API route<br/>(authenticated)"] --> Q{"Quota check<br/>per-user, per-feature, daily"}
  Q -- exceeded --> ERR["429 AI_QUOTA_EXCEEDED<br/>+ reset time (IST)"]
  Q -- ok --> SVC["Domain service<br/>mentor / interview / resume /<br/>roadmap / skill-gap"]
  SVC --> PROMPT["Prompt builder<br/>minimised profile context<br/>structured output schema (Zod)"]
  PROMPT --> ADP["Provider adapter<br/>interface: complete/stream"]
  ADP --> PROV["Configured provider<br/>free-tier key OR user BYOK"]
  PROV --> VAL{"Output valid?<br/>(schema / safety)"}
  VAL -- no --> RETRY["One repair retry,<br/>then graceful fallback"]
  VAL -- yes --> METER["Meter usage<br/>ai_usage_events"]
  METER --> RESP["Response (streamed for mentor)"]
```

| Service | Input context (minimised) | Output | Notes |
|---|---|---|---|
| Career mentor | Branch, skills, goal, roadmap stage, chat history (bounded) | Streamed markdown | Suggested prompts; session persistence |
| Interview preparation | Role, topic, difficulty, prior answers in session | Questions, follow-ups, structured feedback/report | Coding = AI review, no execution (MVP) |
| Resume analysis | Extracted resume text, target role | Structured report (Zod schema) | Consent stated; text never shared across users |
| Career roadmap | Goal, skills, branch, weekly hours | Structured phases/milestones (Zod schema) | No fabricated resource URLs |
| Skill-gap analysis | Profile skills or resume skills vs target role | Structured gap list + priorities | Shared by resume + dashboard + roadmap |

- **Provider abstraction:** `AiProvider` interface (`complete`, `stream`, model metadata, token usage reporting). Adapters added per provider without touching domain services. Default adapter: none/demo (deterministic sample responses clearly labelled "Demo mode" for recruiter walkthroughs without keys — never presented as real AI output).
- **BYOK demo mode:** user may supply their own provider key; transmitted over HTTPS to API route, used server-side only, **not logged**, stored only if user opts in — then encrypted at rest (AES-GCM with server secret) in `user_ai_credentials`, never returned to client, deletable anytime. Session-only (not stored) is the default.
- **Quota enforcement:** configurable defaults in `ai_quota_config` (per feature daily limits; e.g. mentor messages, mock interviews, resume analyses, roadmap generations — exact numbers set at implementation with cost modelling), checked **before** provider call, counted in Asia/Kolkata day. Admin-adjustable; per-user override possible.
- **Token metering:** every call writes `ai_usage_events` (user, feature, provider, model, prompt/completion tokens where provider reports them, status, latency). Failed calls metered as failed (no quota charge policy decided at implementation; default: charge only successful generations, rate-limit attempts separately).
- **Failure handling:** provider timeout/error/quota → structured `AI_PROVIDER_ERROR` / `AI_QUOTA_EXCEEDED`, partial stream preserved, retry guidance, non-AI product unaffected. Structured outputs: Zod parse → one repair retry → labelled fallback (e.g. starter roadmap template) or honest error. System prompts forbid fabricating college statistics/URLs and require uncertainty language.
- **Credential protection:** provider keys in server env only; BYOK keys never in logs/analytics; prompts/responses not logged with personal data in production (metadata-only logs).

## 4. File storage (resumes)

```mermaid
sequenceDiagram
  actor S as Student
  participant API as API Routes
  participant ST as Supabase Storage (private bucket: resumes)
  participant DB as Postgres
  participant AI as Resume service
  S->>API: POST /resumes (PDF, multipart)
  API->>API: Auth + quota + validate type/size/magic bytes
  API->>ST: Upload to resumes/{user_id}/{resume_id}.pdf (service role)
  API->>DB: Insert resumes row (owner, path, size, status=uploaded)
  API->>API: Extract text server-side (bounded pages/chars)
  API->>DB: Store extracted_text, status=extracted (or extraction_failed)
  S->>API: POST /resumes/{id}/analyse {targetRole}
  API->>AI: Analyse extracted text (quota + metering)
  AI-->>API: Structured report
  API->>DB: Insert resume_analyses
  S->>API: GET /resumes/{id}/download
  API->>DB: Ownership check
  API->>ST: Create signed URL (60s expiry)
  API-->>S: Signed URL
```

- Bucket `resumes` is **private**; no public URLs. Path prefix is the owner id; Storage RLS policies mirror DB ownership. Downloads only via short-lived signed URLs after server ownership check. Admin access only for moderation/investigation, audited.
- Validation: PDF only (extension + MIME + magic bytes `%PDF-`), ≤ 5 MB, ≤ 10 pages extracted, extracted text capped; scanned/image-only PDFs → `extraction_failed` with guidance. Files never executed; extraction in server route with timeouts.
- Deletion: API deletes storage object + `resumes` row (analyses cascade). Account deletion removes all objects under `{user_id}/`.
- Future buckets (avatars) follow same pattern; avatar upload is not MVP-critical (initials avatar default).

## 5. Community moderation flow

```mermaid
flowchart TD
  A["Student publishes post / experience / comment"] --> B{"Rate limit +<br/>account standing ok?"}
  B -- no --> C["429 / suspended message"]
  B -- yes --> D["Content visible (status=published)"]
  D --> E["Peer reports content (reason)"]
  E --> F["reports row → admin queue<br/>+ notification to admins (in-app)"]
  F --> G{"Admin decision"}
  G -- dismiss --> H["Report dismissed, content stays"]
  G -- remove --> I["Content status=removed<br/>(hidden publicly, retained for audit)"]
  G -- suspend author --> J["Author suspended, content reviewed"]
  H --> K["moderation_actions audit entry"]
  I --> K
  J --> K
  K --> L["Author notified in-app of outcome"]
```

## 6. Notifications (in-app, MVP)
`notifications` table (user, type, title, body, link, read_at). Generated server-side for: report outcome, content removed, answer on your question, comment on your experience, quota reset reminders (optional). No email/push in MVP except Supabase Auth emails. RLS: own notifications only.

## 7. Deployment & environments (design only)
- Environments: local (Supabase local or dev project, auto-confirm auth, demo AI), production (Vercel + Supabase project, email verification on, real quotas). `.env.example` documents names; secrets in provider dashboards/secure entry, never repo/chat.
- Migrations applied via Supabase CLI in order (see `DATABASE_DESIGN.md` §6); seed data (colleges, questions) separate from schema migrations and source-attributed.
- Backups: rely on Supabase tier capabilities verified at setup; export path documented (pg_dump) before launch. No deploy without explicit user request.

## 8. What was deliberately not added
Redis/queues (Postgres suffices; resume extraction synchronous with bounds, async upgrade path noted) · separate search engine (Postgres FTS + trigram) · microservices (modular monolith in Next.js) · Convex/second DB (explicitly excluded) · analytics SaaS (SQL aggregates) · payments (future).
