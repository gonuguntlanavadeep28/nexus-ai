# NEXUS AI — Database Schema (summary)

Full design rationale: [DATABASE_DESIGN.md](DATABASE_DESIGN.md).
Executable source of truth: ordered migrations in
[`supabase/migrations/`](supabase/migrations/) — apply `0001` → `0010`,
then `seed_colleges.sql`, in the Supabase SQL Editor (or use the combined
one-paste files in `app/docs/`).

**Engine:** Supabase PostgreSQL + Auth + Storage. Row Level Security is
enabled on every public table; guests can read published colleges only;
private rows are own-row (`auth.uid() = user_id`); admin rights require
`role='admin' AND status='active'` (migration 0010).

## Migrations

| File | Contents | Applied to live project |
|---|---|---|
| `0001_extensions_enums_helpers.sql` | pgcrypto/pg_trgm, enums, `is_admin()`/`is_active_user()` | Yes |
| `0002_core_tables.sql` | profiles, student_profiles, colleges + factual tables, auth trigger | Yes |
| `0003_product_tables.sql` | mentor, interviews, resumes, roadmaps, community, notifications, reports | Yes |
| `0004_rls_policies.sql` | RLS policies for all tables | Yes |
| `0005_phase06_onboarding_profile.sql` | onboarding fields (state, SSC/Intermediate/B.Tech marks, roles) | Yes |
| `0006_phase07_ai_engine.sql` | AI session mode, usage metering RPC `record_ai_usage()` | Yes |
| `0007_phase08_colleges_community.sql` | college source fields, experience questions, indexes/grants | Yes |
| `0008_phase09_career_modules.sql` | private `resumes` storage bucket + own-folder policies, grants | Yes |
| `0009_phase10_community_notifications_admin.sql` | discussions, notification triggers, audit metadata | Yes |
| `0010_phase11_security_hardening.sql` | suspended admin loses RLS admin rights | Yes |
| `seed_colleges.sql` | 20 colleges from official sources, source URL + verified date each | Yes |

## Tables by domain

- **Identity:** `profiles` (public identity, role/status), `student_profiles`
  (private education/marks/skills/goals), `user_ai_credentials` (no client
  policies; service-role only), `activity_events`
- **Colleges:** `colleges`, `college_courses`, `college_rankings`,
  `college_placements` (factual rows carry source URL/name, verification
  date, academic year), `saved_colleges`
- **AI:** `mentor_sessions`, `mentor_messages`, `ai_usage_events`,
  `ai_quota_config`
- **Interviews:** `interview_sessions`, `interview_questions`,
  `interview_answers`, `interview_experiences`, `experience_questions`
- **Resume/Roadmap/Learning:** `resumes`, `resume_analyses`, `roadmaps`,
  `roadmap_milestones`, `learning_goals`, `learning_entries`
- **Community:** `community_posts`, `comments`, `likes`, `saves`, `reports`,
  `notifications`, `moderation_actions` (audit log)

## Storage

Private bucket `resumes`, object path `{user_id}/{uuid}.pdf`, own-folder
policies only, 5 MB / PDF-only enforced in the API, short-lived signed URLs
after server-side ownership check.
