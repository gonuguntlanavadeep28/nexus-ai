# NEXUS AI — Development Blueprint (Project Charter)

**Date:** 2026-12-31 · **Status:** Charter accepted; implementation proceeds stage by stage, each stage inspected by the user before the next begins.
**Companions:** `RESOURCE_AUDIT.md` (Phase 01, complete) · `TECH_STACK.md` (proposal awaiting decisions)

## What this is
Not just a website — a complete AI-powered student career platform, built as a proper software engineering project:
- **Career portfolio project:** demonstrable to recruiters, explainable in interviews, publishable on GitHub, deployable online.
- **Full-stack AI/ML:** requirements, architecture, frontend, backend, database, AI integration, security, testing, deployment — each treated seriously, none skipped.
- Every major decision must be interview-defensible: why this stack, why this schema, how authz works, how AI costs are controlled, how it was tested.

## Stage-gate workflow
1. User pastes one stage prompt at a time.
2. Muse completes only that stage, verifies it (tests/screenshots/audits as applicable), and reports honestly — including failures and gaps.
3. User inspects the result.
4. Only then does the next stage begin. No silent scope creep, no building ahead.

Phase 01 (workspace/resource audit) is complete and reported. Phase 02 does not start until the user sends/approves it.

## Honest constraints
- **No zero-bug guarantee.** Target: tested before deployment — unit/integration tests, Playwright flows, negative authz tests, design/accessibility audits, worst-case data checks.
- **No permanent zero-cost guarantee.** Target zero-cost services and minimal dependencies; free tiers have usage limits and pricing can change. Every external service gets: what its free tier covers (verified at setup, not assumed), what happens when limits are hit, and an exit/migration path.
- **AI inference is the main cost risk.** Architecture must include, from day one: provider abstraction, per-user rate limits, usage tracking, caching, small/cheap model default with escalation only where quality needs it, and a demo/BYOK (bring-your-own-key) or free-tier mode so the portfolio demo never depends on the owner's wallet.
- **Minimal dependencies:** every runtime package must justify itself (see audit: Motion + GSAP only for animation; no duplicate libraries).

## Engineering standards
- TypeScript end-to-end; type-safe data flow from database to UI.
- Security by design: auth + role-based authz (student/mentor/admin), scoped data access, secrets never in chat/repo, input validation, AI output labelling.
- Accessibility and performance budgets as acceptance criteria, not afterthoughts.
- GitHub-ready from the start: clean structure, README with architecture + screenshots + setup, `.env.example` (no real secrets), licence decision before publishing.
- Documentation as we go: requirements, architecture decisions (ADR-style notes in this folder), API/schema docs — the material the user will explain in interviews.

## Open decisions carried from Phase 01
Backend (Convex recommended vs Postgres) · AI provider + zero-cost strategy · 3D hero yes/no · 21st.dev sign-in · brand direction. Resolved at the stage that needs them, with options and trade-offs presented first.
