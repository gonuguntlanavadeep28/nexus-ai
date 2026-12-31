# NEXUS AI — API Specification (summary)

Full contracts: [API_CONTRACTS.md](API_CONTRACTS.md). Implemented routes
live under `app/src/app/api/v1/`. All inputs are Zod-validated server-side;
client-sent `user_id`/`role` fields are rejected; errors use a uniform
shape with no stack/SQL leakage; mutations enforce same-origin (CSRF) and
body-size caps.

## Auth model

Supabase session cookie (SSR) or `Authorization: Bearer <JWT>`. Guests may
read published colleges only. Admin routes resolve role from the `profiles`
table via the session — never from the browser — and audit-log actions.

## Routes

| Area | Routes |
|---|---|
| AI | `POST /api/v1/ai/chat`, `GET /api/v1/ai/conversations`, `GET /api/v1/ai/conversations/[id]`, `POST /api/v1/ai/feature`, `GET /api/v1/ai/usage` |
| Colleges | `GET /api/v1/colleges`, `GET /api/v1/colleges/[id]`, `POST/DELETE /api/v1/colleges/[id]/save` |
| Interview community | `GET/POST /api/v1/community/experiences`, `GET/PATCH/DELETE /api/v1/community/experiences/[id]`, `POST /api/v1/community/actions` (like/save/comment/report) |
| Discussions | `GET/POST /api/v1/discussions`, `GET/PATCH/DELETE /api/v1/discussions/[id]`, `POST /api/v1/discussions/actions` |
| Interviews | `GET/POST /api/v1/interviews`, `GET/POST /api/v1/interviews/[id]` (answer + evaluate) |
| Resume | `GET/POST /api/v1/resume` (PDF upload / paste text), `GET/DELETE /api/v1/resume/[id]` (signed download) |
| Roadmap | `GET/POST /api/v1/roadmap`, `PATCH /api/v1/roadmap/items/[id]` |
| Notifications | `GET/PATCH /api/v1/notifications` |
| Admin | `GET /api/v1/admin/overview`, `GET/POST /api/v1/admin/users`, `GET/POST /api/v1/admin/colleges`, `GET/POST /api/v1/admin/reports`, `GET/POST /api/v1/admin/content` |
| Auth | `GET /auth/callback` (code exchange, same-site `next` only) |

## Rate limits & quotas (defaults, env-configurable)

AI: 10 requests/min/user burst; daily quota 20 live / 100 demo (IST day),
checked before provider call and metered in `ai_usage_events`. Community:
5 discussion posts, 3 interview experiences, 20 comments, 10 reports per
day. Resume analyses: 10/day, PDF ≤ 5 MB and ≤ 30 pages.
