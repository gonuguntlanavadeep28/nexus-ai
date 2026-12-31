# NEXUS AI — API Contracts (Phase 03)

**Base:** Next.js API routes under `/api/v1`. **Auth:** Supabase session cookie; server validates user on every request. **Validation:** Zod schemas shared client/server (`lib/schemas/*` at implementation); server re-validates always. **IDs:** uuid. **Pagination:** cursor (`?cursor=&limit≤50`) for feeds; page for admin. **Timestamps:** ISO-8601 UTC; UI renders Asia/Kolkata. **Money:** integer INR.

## Global error format
```json
{ "error": { "code": "VALIDATION_ERROR", "message": "Human readable", "fields": { "email": "Invalid email" } } }
```
| Code | HTTP | Meaning |
|---|---|---|
| VALIDATION_ERROR | 400 | Zod validation failed (field map included) |
| UNAUTHORIZED | 401 | No/invalid session |
| EMAIL_NOT_VERIFIED | 403 | Production verification required |
| FORBIDDEN | 403 | Authenticated but not owner/admin |
| ACCOUNT_SUSPENDED | 403 | Suspended user attempted write |
| NOT_FOUND | 404 | Missing or not visible to caller (no existence leak) |
| CONFLICT | 409 | Duplicate (email, like, open report, active roadmap) |
| RATE_LIMITED | 429 | Generic rate limit (Retry-After header) |
| AI_QUOTA_EXCEEDED | 429 | Daily AI quota used; includes `resetsAt` (IST) |
| AI_NOT_CONFIGURED | 503 | No provider/BYOK configured; demo mode hint |
| AI_PROVIDER_ERROR | 502 | Provider failed/timeout; safe retry guidance |
| FILE_TOO_LARGE / FILE_TYPE_INVALID / EXTRACTION_FAILED | 400/400/422 | Resume upload pipeline |
| INTERNAL_ERROR | 500 | Unexpected; no internals leaked |

**Rate limits (defaults, configurable):** auth attempts per Supabase Auth limits + API guard; AI endpoints by quota (§AI) plus burst limit 10/min/user; posting (posts/experiences/comments) 20/hour/user, new accounts (<24h) 5/hour; uploads 10/day/user; reports 20/day/user; public college browse 120/min/IP. Implemented with Postgres counters in MVP.

Auth key: **G** guest · **S** student (active) · **A** admin · **O** owner-only.

## Auth & profile
| Method & endpoint | Auth | Request (Zod) | Response |
|---|---|---|---|
| POST `/auth/register` | G | `{name, email, password≥8}` | `{user, verificationRequired}` (via Supabase Auth; route wraps for validation/rate limit) |
| POST `/auth/login` | G | `{email, password}` | `{user, role, onboardingCompleted}` + session cookie |
| POST `/auth/logout` | S | — | `{ok}` |
| POST `/auth/password-reset/request` | G | `{email}` | `{ok}` always (no enumeration) |
| POST `/auth/password-reset/confirm` | G (token) | `{token/session, newPassword}` | `{ok}` |
| GET `/me` | S | — | `{profile, studentProfile?, role, quotas}` |
| GET `/profile` · PATCH `/profile` | S/O | Partial onboarding fields (PRD §5.3 limits) | `{studentProfile}` |
| POST `/profile/onboarding/complete` | S/O | Full required onboarding schema | `{studentProfile, next: "roadmap"}` |
| DELETE `/me` | S/O | `{confirm: "DELETE"}` | `{ok}` — cascades data + storage |

## Dashboard
| GET `/dashboard` | S/O | — | `{profileSummary, roadmapProgress, nextMilestone, recommendations[], recentActivity[], trackerSummary, savedCollegesCount}` partial-failure tolerant per section |
| GET `/activity?cursor=` | S/O | — | `{items[], nextCursor}` |
| GET `/notifications?cursor=` · PATCH `/notifications/:id/read` · POST `/notifications/read-all` | S/O | — | `{items[], unreadCount}` / `{ok}` |

## AI mentor
| GET `/mentor/sessions?cursor=` | S/O | — | `{items[{id,title,updatedAt}], nextCursor}` |
| POST `/mentor/sessions` | S | `{firstMessage?}` | `{session}` |
| GET `/mentor/sessions/:id` | S/O | — | `{session, messages[]}` |
| POST `/mentor/sessions/:id/messages` | S/O | `{content 1–4000}` | **Streamed** text (SSE/chunked) + final `{messageId, usage}`; errors as global format before stream starts |
| DELETE `/mentor/sessions/:id` | S/O | — | `{ok}` |
| GET `/ai/quota` | S | — | `{features[{feature, used, limit, resetsAt}], aiConfigured, demoMode}` |
| PUT `/ai/byok` · DELETE `/ai/byok` | S/O | `{provider, apiKey, store: boolean}` | `{ok, stored}` — key never returned/logged |

## Colleges (guest limited browse)
| GET `/colleges?q=&state=&type=&course=&feeMax=&cursor=` | G | Query schema | `{items[{id,name,slug,city,state,type,coursesSummary,feeFromInr|null,rankingSummary|null,lastVerifiedAt}], nextCursor}` — null facts render "Not verified yet" |
| GET `/colleges/:slug` | G | — | `{college, courses[], rankings[], placements[], sources[]}` every fact with `sourceUrl,lastVerifiedAt` |
| GET `/colleges/compare?ids=a,b,c` | G | 2–3 uuids | `{colleges[]}` aligned comparison payload |
| POST `/colleges/:id/eligibility` | S | `{marksPercent?, qualification}` (defaults from profile) | `{results[{course, status: likely_eligible|check_official|not_eligible, criteria, sourceUrl}]}` never a guarantee |
| GET/POST/DELETE `/me/saved-colleges[/:collegeId]` | S/O | — | `{items[]}` / `{ok}` |

## Interview preparation
| GET `/interviews/questions?category=&topic=&difficulty=&cursor=` | S | — | `{items[], nextCursor}` |
| POST `/interviews/sessions` | S | `{mode, targetRole, topic, difficulty}` | `{session, firstQuestion}` (AI quota checked for mock) |
| POST `/interviews/sessions/:id/answer` | S/O | `{answer ≤6000}` | `{feedback, nextQuestion?}` structured feedback schema |
| POST `/interviews/sessions/:id/finish` | S/O | — | `{report}` strengths/gaps/nextPlan |
| GET `/interviews/history?cursor=` | S/O | — | `{items[], trend[]}` scores labelled AI-assessed |

## Interview community & student community
| GET `/experiences?company=&role=&cursor=` | S | — | `{items[], nextCursor}` |
| POST `/experiences` | S | `{company, role, location?, rounds[{name,description,questions[]}], outcome?, tips}` | `{experience}` |
| GET/PATCH/DELETE `/experiences/:id` | S (O for write) | Partial update schema | `{experience}` / `{ok}` |
| GET `/posts?tag=&q=&cursor=` | S | — | `{items[], nextCursor}` |
| POST `/posts` | S | `{title 10–140, body ≤8000, tags≤5}` | `{post}` |
| GET/PATCH/DELETE `/posts/:id` | S (O write) | — | `{post, comments[]}` |
| POST `/posts/:id/accept` | S/O (asker) | `{commentId}` | `{post}` |
| POST `/comments` | S | `{targetType, targetId, body ≤4000}` | `{comment}` |
| PATCH/DELETE `/comments/:id` | S/O | `{body}` | `{comment}` / `{ok}` |
| POST/DELETE `/likes` | S | `{targetType, targetId}` | `{liked, likeCount}` idempotent |
| POST/DELETE `/saves` | S | `{targetType, targetId}` | `{saved}` |
| GET `/me/saves` | S/O | — | `{items[]}` |
| POST `/reports` | S | `{targetType, targetId, reason, details?}` | `{report}` one open per reporter/target |

## Resume analyser
| POST `/resumes` (multipart PDF ≤5MB) | S | file | `{resume{id,status,pageCount}}` or FILE_*/EXTRACTION errors |
| GET `/resumes` · GET `/resumes/:id` | S/O | — | `{items[]}` / `{resume, extractedTextPreview, analyses[]}` |
| POST `/resumes/:id/analyse` | S/O | `{targetRole}` | `{analysis{report, skillGap}}` AI quota + metering |
| GET `/resumes/:id/download` | S/O | — | `{signedUrl, expiresInSeconds:60}` |
| DELETE `/resumes/:id` | S/O | — | `{ok}` removes object + rows |

## Roadmap & tracker
| GET `/roadmap` | S/O | — | `{roadmap, milestones[], progressPercent}` or `{roadmap:null}` |
| POST `/roadmap/generate` | S/O | `{goal?, weeklyHours?}` defaults from profile | `{roadmap, milestones[]}` archives previous active |
| PATCH `/roadmap/milestones/:id` | S/O | `{status}` | `{milestone, progressPercent}` |
| GET/POST `/tracker/goals` · PATCH `/tracker/goals/:id` | S/O | `{title, targetDate, milestoneId?}` | `{items[]}` / `{goal}` |
| POST `/tracker/entries` · GET `/tracker/history?cursor=` | S/O | `{goalId?, entryType, title, minutes, notes?, entryDate}` | `{entry}` / `{items[], nextCursor}` |
| GET `/tracker/summary` | S/O | — | `{streakDays, weekMinutes, completedGoals, recentEntries[]}` IST dates |

## Admin (all A, server role check + audit)
| GET `/admin/reports?status=&cursor=` | A | — | `{items[] with target context, nextCursor}` |
| POST `/admin/reports/:id/resolve` | A | `{action: dismiss|remove_content|suspend_author, reason}` | `{report, moderationAction}` + author notification |
| GET `/admin/users?q=&cursor=` · PATCH `/admin/users/:id` | A | `{status?|role?, reason}` last-admin guard | `{items[]}` / `{user}` |
| GET/POST/PATCH/DELETE `/admin/colleges[/:id]` (+ courses/rankings/placements sub-resources) | A | College schemas; `sourceUrl` + `lastVerifiedAt` required | `{college}` |
| GET/POST/PATCH/DELETE `/admin/questions[/:id]` | A | Question schema | `{question}` |
| GET/PUT `/admin/ai-quotas` | A | `{feature, dailyLimit, enabled}` | `{quotas[]}` |
| GET `/admin/analytics` | A | `?range=7d|30d` | `{signups, activationRate, activeUsers, aiUsageByFeature, contentCounts, openReports}` |
| GET `/admin/audit-log?cursor=` | A | — | `{items[], nextCursor}` append-only |

## Contract rules
- No endpoint accepts `user_id`/`role` from client as authority; ownership derived from session.
- Structured AI outputs validated against Zod schemas (`RoadmapSchema`, `ResumeReportSchema`, `InterviewFeedbackSchema`, `SkillGapSchema`) before persistence/response.
- All list endpoints bounded (`limit ≤ 50`); all text fields length-bounded per PRD; unknown fields rejected (Zod strict) on writes.
- Versioning: `/api/v1`; breaking changes require new version + PRD update.
