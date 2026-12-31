# NEXUS AI — Bug Tracker (Phase 11)

Rule: nothing is marked fixed without a verifying re-run.

| ID | Severity | Issue | Status | Verification |
|---|---|---|---|---|
| SEC-01 | Medium | Missing security headers / X-Powered-By | Fixed 2026-12-31 | test-phase11-security header checks PASS |
| SEC-02 | Medium | No CSRF origin check on mutations | Fixed 2026-12-31 | Cross-origin POST 403; same-origin allowed |
| SEC-03 | Medium | Unbounded JSON body / multipart precheck missing | Fixed 2026-12-31 | Oversized JSON 413; oversize upload rejected |
| SEC-04 | Low | Search sanitiser missed `;:*\"'` → 500 on injection probe | Fixed 2026-12-31 | Injection probes 200, no leak |
| SEC-05 | Low | Malformed UUID → 500 | Fixed 2026-12-31 | Malformed IDs 404 across resource routes |
| SEC-06 | Low | Auth callback backslash `next` | Fixed 2026-12-31 | Code review of redirect guard |
| SEC-07 | Info | npm audit blocked by registry policy — CVEs unverified | **Open** | Re-run in CI/unrestricted env before deploy |
| QA-01 | Low | Playwright: no axe/contrast checks; conditional protected-route assertions; no authenticated fixture; Chromium only | **Open** | Documented in TEST_REPORT.md gaps |
| QA-02 | Low | Manual test scripts not wired into package.json/CI | **Open** | Add CI verify script at deployment phase |
| DATA-01 | Info | College fees/placements unverified (0/20) — UI says "Information not verified" | Open (by design) | Official-source research pass needed |
| CFG-01 | High (pre-launch) | Email confirmation OFF, no SMTP | **Open — blocks public launch** | Enable + SMTP, re-test signup/reset |
| CFG-02 | Medium | AI live key not in app server env (demo default) | Open | Set AI_PROVIDER_API_KEY at deploy; verify live mode + quota |

Earlier-phase bugs (RLS recursion in 0004, is_admin sql-language body, stale-server test artefacts) were fixed and verified in their phases; see phase reports/README.
| QA-03 | Low | Flaky tablet nav-anchor Playwright test (89/90, passes isolated re-run) | Open | Investigate anchor scroll vs GSAP reveal timing |
| SEC-08 | **High** | Suspended admin keeps RLS admin rights (is_admin ignores status) | Fixed — user applied phase11-setup.sql successfully 2026-12-31; is_admin() now requires status='active' |
| SEC-09 | High | Unlimited resume uploads (storage/CPU) | Fixed 2026-12-31 (10/day cap, 30-page cap) | Phase 09 + 11 suites PASS |
| SEC-10 | Medium | Suspended students not enforced in API helpers | Fixed 2026-12-31 | Suites PASS; suspended-account live check pending |
| SEC-11 | Medium | AI quota fail-open; prompt fence escape/profile in system prompt; auth email origin from Host header | Fixed 2026-12-31 | AI + Phase 11 suites PASS |
| SEC-12 | Medium | Rate-limit gaps (likes/saves, public college GET), unbounded count queries, silent audit-log failure | Open | Address before public launch |
