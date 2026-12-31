# NEXUS AI — Security Audit (Phase 11)

Date: 2026-12-31 · Auditor: independent senior security/QA pass · Scope: `app/src` (26 API routes, auth proxy, server actions, AI service, upload, admin), `supabase/migrations/0001–0009`, dependencies, live Supabase project.
Method: code review + live attack tests (`app/scripts/test-phase11-security.mjs`, two fresh user accounts) + existing suites re-run. **This audit does not claim zero vulnerabilities or zero bugs.** Findings below are only marked fixed where a re-run verified the fix.

## Findings

| ID | Severity | Finding | Status | Verification |
|---|---|---|---|---|
| SEC-01 | Medium | No security headers (CSP, nosniff, frame, referrer, permissions, HSTS); `X-Powered-By` exposed | **Fixed** — `next.config.ts` headers, `poweredByHeader:false` | Phase 11 script header checks PASS |
| SEC-02 | Medium | No CSRF origin check on cookie-authenticated mutations (relied on SameSite alone) | **Fixed** — proxy rejects cross-origin / `sec-fetch-site: cross-site` mutations 403; bearer clients unaffected | Cross-origin POST 403, same-origin allowed, PASS |
| SEC-03 | Medium | JSON body parsing unbounded (resource exhaustion) in `parseBody`/`parseJsonBody`; resume multipart had no pre-parse size check | **Fixed** — 256 KB JSON cap (413), 6 MB multipart precheck | Oversized body 413, oversize upload 400, PASS |
| SEC-04 | Low | College/discussion search sanitiser missed `;:*\"'` — `x); DROP TABLE…` search returned 500 | **Fixed** — extended sanitiser | Injection probes return 200, no leak, PASS |
| SEC-05 | Low | Malformed UUID in discussion ID reached Postgres → 500 | **Fixed** — `requireUuid` guard on discussion/experience/interview/resume/roadmap-item/conversation/college-save routes | Malformed IDs 404, PASS |
| SEC-06 | Low | Auth callback `next` allowed backslash paths (`/\evil`) | **Fixed** — backslash rejected, same-site only | Code review; callback redirect logic |
| SEC-07 | Info | `npm audit` endpoint blocked by package-registry policy (403 policy_denied) — dependency CVEs **not verified** this pass | **Open** — re-run audit in an unrestricted environment / CI before deploy | `npm outdated`: only @types/node, lucide-react, typescript majors behind (pinned deliberately) |

Independent code review additionally found: **H1 High** — suspended admin retained RLS admin rights (`is_admin()` ignored status); fix in migration `0010_phase11_security_hardening.sql` / `app/docs/phase11-setup.sql`, applied successfully by user in SQL editor 2026-12-31. **H2 High** — unlimited resume uploads; fixed with 10/day cap + 30-page PDF cap, re-verified (Phase 09 + 11 suites pass). Mediums fixed: suspended-student enforcement in API auth helpers, AI quota fail-closed in live mode, prompt-injection fencing (profile moved out of system prompt, fence-escape stripped), canonical app origin for auth emails. Remaining mediums open: rate-limit gaps on likes/public GETs, unbounded secondary count queries, audit-log silent failure.

## Checklist 1–17

1. **Auth/session** — Supabase SSR cookies, `getUser()` JWT validation in proxy + per-route, protected prefixes, expired/forged JWT → 401 (tested). Email confirmation OFF is a dev-only risk (see DEPLOYMENT_READINESS).
2. **RLS** — own-row policies, admin via `is_admin()`, private profiles; two-user attack suite PASS (read/update/delete/insert/escalation blocked).
3. **API authorisation** — all 26 routes authenticated except guest college reads; IDOR tests PASS (conversation/post/resume/notifications).
4. **Server validation** — Zod strict schemas; client `user_id`/`role` rejected 400 (tested across phases).
5. **XSS** — no `dangerouslySetInnerHTML` with user/AI content; HTML stripped on write, text-node rendering; payloads tested in discussions/experiences/comments.
6. **SQL injection** — Supabase parameterised queries only; PostgREST `.or()` search input sanitised (SEC-04); injection probes PASS.
7. **CSRF** — SameSite session cookies + origin/sec-fetch check added (SEC-02); server actions inherit Next.js origin checks.
8. **Rate limiting** — AI burst 10/min + daily quotas (tested 429), posting daily limits (discussions/experiences/comments/reports).
9. **File upload** — PDF magic bytes + mime/extension, 5 MB cap, page/text bounds; non-PDF/oversize/traversal-name tested.
10. **Private files** — private `resumes` bucket, `{user_id}/` paths, own-file 60 s signed URLs, cross-user 404 (Phase 09 suite).
11. **Secrets** — grep clean for token patterns in src/docs; no `NEXT_PUBLIC_` AI/service keys; client bundle grep clean; `.env*` gitignored (except example).
12. **Admin checks** — server-side role from `profiles` on every admin page/API; student 403 on all admin endpoints; forged `x-role` ignored; audit-logged actions; last-admin safeguards.
13. **Dependencies** — audit endpoint blocked (SEC-07, open); outdated majors are deliberate pins (TS 5.9, lucide).
14. **Error leakage** — uniform error shape, generic 500s; leak-pattern assertions in Phase 11 script PASS.
15. **Abuse/spam** — daily caps, duplicate checks, link limits, reports + moderation queue.
16. **AI prompt injection** — guardrail system prompt, `<student_input>` fencing, profile minimisation, output sanitisation, demo labelling; injection probe: no system/key leak, no invented stats.
17. **Resource exhaustion** — body caps (SEC-03), pagination/limit caps on lists, AI timeouts/quotas, upload bounds. Burst limiter is per-instance (serverless caveat).

## Remaining risks (honest)

- Email confirmation OFF + no custom SMTP (dev configuration) — must fix before public launch.
- Dependency CVE status unverified (SEC-07).
- AI live mode not enabled in app env (demo default); free-tier limits can change.
- Per-instance burst limiting; no WAF/bot protection; no penetration test by an external firm.
- College fees/placements largely unverified (shown as such in UI).
- Admin-positive path not live-tested with the owner's credentials (by design — password never shared); non-admin blocking is proven.
