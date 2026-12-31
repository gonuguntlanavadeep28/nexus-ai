# NEXUS AI — Technology Stack (as built, Phase 12)

| Layer | Technology |
|---|---|
| Framework | Next.js 16.5 (App Router), React 19.3, TypeScript strict |
| Styling/UI | Tailwind CSS 4.3, shadcn/ui-style components on Radix, Lucide, Sonner |
| Animation/3D | Motion 15 (components), GSAP 3.15 (scroll), Three.js 0.188 + React Three Fiber 9.8 + drei 10.7 (lazy hero, fallback imagery) |
| Validation | Zod 4 (client + server) |
| Backend | Next.js API routes / Server Actions on Vercel (free tier) |
| Database/Auth/Storage | Supabase PostgreSQL + Auth + private Storage, RLS everywhere |
| AI | Provider-independent service; Demo provider default, OpenAI-compatible adapter (Gemini `gemini-3.5-flash-lite` verified on free tier; Groq/Ollama compatible) |
| PDF | unpdf 3.1 (server-side extraction) |
| Testing | Playwright, node live-test suites in `app/scripts/` |
| Hosting target | GitHub + Vercel + Supabase, free tiers only |

Historical proposal/audit follows below (backend decision superseded: Supabase, not Convex).

---
# NEXUS AI — Proposed Technology Architecture

**Date:** 2026-12-31 · **Status:** Superseded in part by Phase 03 approved decisions — backend is **Supabase PostgreSQL + Supabase Auth + Supabase Storage** (not Convex; do not initialise Convex), Next.js API routes + Zod + TypeScript. See `SYSTEM_ARCHITECTURE.md`, `DATABASE_DESIGN.md`, `API_CONTRACTS.md`. Frontend/animation proposals below remain as proposed.
**Companion:** `RESOURCE_AUDIT.md` (evidence for every choice below).

## Product shape assumed (confirm/correct in Phase 02)
Premium AI-powered student career + education platform: marketing landing → auth → student dashboard (profile, career roadmap, courses/skills progress, AI mentor chat, resume tools, opportunities) → mentor/admin roles later. Mobile-first for students, desktop-rich dashboard. If your scope differs, the stack still holds; surface list changes.

## Proposed stack

### Core framework
- **Next.js (App Router) + React + TypeScript** — SSR/SSG for landing/SEO, RSC + client components for dashboard, file routing, image/font optimisation. Governed by Vercel `vercel-react-best-practices` + `vercel-composition-patterns`.
- **Tailwind CSS + shadcn/ui (Radix primitives)** — the component foundation three of your packs already assume (UI/UX Pro Max `ui-styling`, 21st, Anthropic web-artifacts-builder). Components are copied into the repo and owned/restyled to the NEXUS design system — no generic shadcn look ships.
- **Design tokens** from UI/UX Pro Max `design-system` (primitive→semantic→component, CSS variables, DTCG/CSS export), persisted as `design-system/nexus-ai/MASTER.md` + Impeccable `PRODUCT.md`/`DESIGN.md`.

### Design & creative direction (build-time, not runtime)
Hierarchy: **your brief > Taste Skill (art direction, anti-purple-glow) + UI/UX Pro Max (UX data, palettes, typography, charts) > Impeccable (critique/audit/polish gate) > Anthropic frontend-design (support)**. 21st MCP for component sourcing after your sign-in (optional accelerator).

### Animation (runtime: exactly two libraries)
- **Motion (`motion/react`, v15 line)** — component UI: entrances, springs, gestures, layout, modals, onboarding. Emil Kowalski skills govern taste/restraint (frequent actions don't animate; 150–300ms micro-interactions; reduced motion).
- **GSAP (`gsap`, v3.15 line, all plugins free)** — landing scroll storytelling: ScrollTrigger pin/scrub, SplitText headlines, SVG roadmap path drawing. `useGSAP` cleanup, `gsap.matchMedia()` for responsive/reduced-motion.
- Rule: one library owns each element/property. No Anime.js/React Spring/Locomotive/Barba/AOS.
- **Sonner** for toasts (Emil `ask-sonner`). **Lucide** icons (SVG, never emoji icons).

### 3D (optional, approval-gated)
- **Three.js + React Three Fiber (+ drei if needed)**, guided by Claude Design `react-three-fiber`/`threejs-webgl`/`web3d-integration-patterns`, APIs re-verified against current docs (pack is Nov 2025).
- Scope: **one** hero moment only (e.g. interactive skill/career constellation), lazy-loaded client-only (`dynamic`, no SSR), DPR-capped, static/reduced-motion/mobile fallback, never on dashboard critical path. If you prefer zero 3D, GSAP + Motion alone still deliver premium feel with better performance — your call.

### Backend (approval-gated — recommended: Convex)
- **Convex** (all-TypeScript reactive backend): database, server functions, realtime sync, auth, file storage (resumes), crons (reminders), AI agent workflows (`convex-agent`). Skills cover auth/authz, testing (`convex-test` + Vitest), migrations with rehearsal, launch readiness.
- Why: end-to-end type safety with Next.js, realtime dashboard/chat without hand-rolling websockets, fastest path for a solo/small team, your 31 Convex skills already installed.
- Trade-off: vendor lock-in and usage-based pricing (verify current free-tier limits/pricing at setup; not assumed). Production deploy/migrate/billing/env actions only on your explicit request; keys via secure entry, never chat.
- **Alternative if you reject lock-in:** Next.js API routes/Server Actions + Postgres (e.g. Neon/Supabase) + Prisma/Drizzle + Auth.js/Clerk. More ownership, more plumbing (realtime, storage, jobs are separate services). Say the word and Phase 02 scaffolds this instead.
- **Auth:** Convex Auth vs Clerk — decide in Phase 02 (Clerk = faster polished auth UI; Convex Auth = fewer vendors). Roles: student / mentor / admin via `convex-authz` patterns.

### AI layer (your decision — not assumed)
- Provider-agnostic service boundary in the backend (chat, roadmap generation, resume feedback, recommendations) so the model can change without UI rewrites. Streaming responses, tool use where useful, prompt caching for cost.
- If Claude: Anthropic `claude-api` skill governs SDK usage. If another provider: same architecture, different SDK. Cost per student/month must be modelled before launch — flagged as a Phase 02 task, with rate limits (`convex` rate-limiter component pattern) and usage tracking from day one.
- Guardrails: no invented career/course claims in UI copy (Taste rule); AI outputs labelled; student data never sent to design/component search tools.

### Data model sketch (Phase 02 to finalise)
Users/roles · student profiles (education, skills, goals) · career paths & roadmap nodes · courses/lessons & progress · AI chat sessions/messages · resumes/files · opportunities/applications · notifications/reminders. All access scoped by authz; negative tests (wrong user refused) via `convex-verify`.

### Quality, testing, performance
- **Playwright** via Anthropic `webapp-testing` (flows, screenshots, console logs); Vitest (+ `convex-test`) for functions; Impeccable `audit`/`detect` + Vercel `web-design-guidelines` + UI/UX Pro Max pre-delivery checklist before every milestone you review.
- Performance budgets: landing LCP-focused (SSR, optimised fonts/images, 3D lazy), dashboard bundle discipline (Vercel best-practices: waterfalls/bundle first), CLS fixes via Emil `fix-layout-shift`, `break-ui` worst-case data tests.
- Accessibility: WCAG-minded defaults — 4.5:1 contrast, keyboard/focus visible, 44px targets, reduced motion, semantic HTML/forms.

### Hosting & operations (only when you say deploy)
- **Vercel** for Next.js (natural fit; `deploy-to-vercel` skill) + Convex cloud backend. Env/secrets via provider dashboards/secure entry, never chat. `vercel-optimize` + Convex cost/monitor skills after launch.
- Repo: new project folder `~/workspace/nexus-ai/` (this audit lives there); app scaffolded inside it in Phase 02 so docs and code stay together. Nothing deploys without your explicit request.

## What Phase 02 would do (after your approval)
1. Confirm product scope, brand direction (Taste draw + Pro Max design system), backend choice (Convex vs Postgres), AI provider, 3D hero yes/no.
2. Scaffold Next.js + TS + Tailwind + shadcn/ui; install `motion`, `gsap`, `lucide-react`, `sonner` (+ conditional `three`/R3F, `convex`); pin exact versions from current registries.
3. `/impeccable init` (PRODUCT.md/DESIGN.md), persist design system MASTER.md + tokens.
4. Build landing + auth + dashboard shell with real empty/loading/error states; Playwright + Impeccable audit; show you screenshots/preview before deeper features.

## Decisions needed from you
1. Backend: **Convex (recommended)** or Postgres/self-owned?
2. AI provider: Claude, another, or decide later behind the abstraction?
3. 3D hero: yes (constellation) or pure Motion/GSAP?
4. 21st.dev sign-in: do it (component sourcing) or skip?
5. Brand feel: any colours/words you love or hate for NEXUS AI? (Default: avoid generic purple AI glow.)
