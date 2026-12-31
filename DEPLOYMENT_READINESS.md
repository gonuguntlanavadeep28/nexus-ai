# NEXUS AI — Deployment Readiness (Phase 11)

**Verdict: NOT production-ready yet.** No critical/high code findings remain from this audit, but the configuration items below block a public launch. Do not deploy publicly until the "Must" list is done. (A private preview deploy for the owner is reasonable.)

## Must before public launch
- [x] Apply migration 0010 (phase11-setup.sql) — suspended-admin RLS fix — applied successfully by user 2026-12-31.
- [ ] Enable email confirmation + configure custom SMTP (Supabase Auth); re-test register/confirm/reset end-to-end. *(Currently OFF for development.)*
- [ ] Run `npm audit` in an unrestricted environment/CI and resolve critical/high CVEs (audit endpoint was policy-blocked during Phase 11).
- [ ] Set production env in hosting dashboard: Supabase URL + publishable key, `AI_PROVIDER_API_KEY` (Gemini) server-only, `NEXT_PUBLIC_APP_URL`; verify live AI mode + daily quota.
- [ ] Supabase Auth redirect URLs for the production domain (callback + reset).
- [ ] Confirm backups / point-in-time recovery expectations on the Supabase plan; document restore steps.
- [ ] Legal basics: privacy policy, terms, data-deletion path, AI disclaimer page.

## Should before / soon after launch
- [ ] CI pipeline: typecheck, lint, build, Playwright, phase test scripts, npm audit.
- [ ] Axe accessibility scans + contrast checks; authenticated Playwright fixture (student + admin).
- [ ] Error monitoring + uptime alerts; log review for admin audit trail.
- [ ] Rate-limit hardening at edge/WAF if traffic grows (burst limiter is per-instance).
- [ ] College fees/placements official-source research pass (currently "Information not verified").
- [ ] Custom domain + HTTPS verification (HSTS header already set).

## Verified ready
- Production build, typecheck, lint pass; Playwright suite (desktop/tablet/mobile).
- Live two-user security suites: RLS, AI, colleges/community, resume/interview/roadmap, discussions/notifications/admin-blocking, Phase 11 attack suite — all passing 2026-12-31.
- Security headers + CSRF origin check + body caps (Phase 11 fixes, re-verified).
- Secrets: none in repo/bundle; service-role key unused by app flows.
- Honest labelling: demo AI, sample data, unverified college fields, ATS/AI score disclaimers.

## Known limitations to disclose
- Free-tier Supabase/Gemini limits can change; AI quotas protect cost but cap usage.
- No code execution in interview prep; resume PDF text extraction only (no OCR for scanned PDFs).
- Notifications are in-app only (no email/push yet).
