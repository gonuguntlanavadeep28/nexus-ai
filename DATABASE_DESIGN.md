# NEXUS AI — Database Design & Row Level Security (Phase 03)

**Engine:** Supabase PostgreSQL (only primary database). **Conventions:** `uuid` PKs (`gen_random_uuid()`), `timestamptz` stored UTC / displayed Asia/Kolkata, INR as integer rupees (`*_inr`), enums as Postgres enum types, `created_at`/`updated_at` audit fields on mutable tables (trigger-maintained `updated_at`), soft-delete via `status` for moderated content, hard cascade for owned private data on account deletion. Prepared SQL: `supabase/migrations/` (not applied).

## 1. Entity relationship diagram

```mermaid
erDiagram
  AUTH_USERS ||--|| PROFILES : "1:1"
  PROFILES ||--o| STUDENT_PROFILES : "private onboarding"
  PROFILES ||--o{ SAVED_COLLEGES : saves
  COLLEGES ||--o{ SAVED_COLLEGES : "saved by"
  COLLEGES ||--o{ COLLEGE_COURSES : offers
  COLLEGES ||--o{ COLLEGE_RANKINGS : ranked
  COLLEGES ||--o{ COLLEGE_PLACEMENTS : reports
  PROFILES ||--o{ MENTOR_SESSIONS : owns
  MENTOR_SESSIONS ||--o{ MENTOR_MESSAGES : contains
  PROFILES ||--o{ INTERVIEW_SESSIONS : takes
  INTERVIEW_QUESTIONS ||--o{ INTERVIEW_ANSWERS : "asked in"
  INTERVIEW_SESSIONS ||--o{ INTERVIEW_ANSWERS : contains
  PROFILES ||--o{ INTERVIEW_EXPERIENCES : publishes
  PROFILES ||--o{ COMMUNITY_POSTS : asks
  PROFILES ||--o{ COMMENTS : writes
  PROFILES ||--o{ LIKES : gives
  PROFILES ||--o{ SAVES : bookmarks
  PROFILES ||--o{ REPORTS : files
  PROFILES ||--o{ RESUMES : uploads
  RESUMES ||--o{ RESUME_ANALYSES : analysed
  PROFILES ||--o{ ROADMAPS : owns
  ROADMAPS ||--o{ ROADMAP_MILESTONES : contains
  PROFILES ||--o{ LEARNING_GOALS : sets
  LEARNING_GOALS ||--o{ LEARNING_ENTRIES : logged
  PROFILES ||--o{ LEARNING_ENTRIES : logs
  PROFILES ||--o{ ACTIVITY_EVENTS : generates
  PROFILES ||--o{ NOTIFICATIONS : receives
  PROFILES ||--o{ AI_USAGE_EVENTS : consumes
  PROFILES ||--o| USER_AI_CREDENTIALS : "optional BYOK"
  PROFILES ||--o{ MODERATION_ACTIONS : "admin performs"
```

## 2. Tables

### Identity & profile
**`profiles`** — public-ish identity + role. `id uuid PK FK→auth.users ON DELETE CASCADE`, `display_name text (2–60)`, `avatar_url text null`, `role user_role enum(student,admin) default student`, `status user_status enum(active,suspended) default active`, `created_at`, `updated_at`, `last_login_at timestamptz null`.
**`student_profiles`** — private onboarding (never public). `user_id uuid PK FK→profiles CASCADE`, `education_level enum(diploma,btech,graduate,other)`, `degree text`, `branch text`, `college_name text`, `college_id uuid FK→colleges ON DELETE SET NULL null`, `graduation_year int CHECK 2015–2040`, `marks_value numeric(5,2)`, `marks_unit enum(percent,cgpa)`, CHECK marks within unit range, `skills text[] (≤30)`, `interests text[]`, `career_goal text (≤120)`, `weekly_hours int CHECK 1–80`, `onboarding_completed_at timestamptz null`, audit fields.

### Colleges (public read, admin write; every fact sourced)
**`colleges`** — `id uuid PK`, `name text`, `slug text UNIQUE`, `city`, `state`, `type enum(iit,nit,iiit,government,private,deemed,polytechnic,other)`, `established_year int null`, `accreditation text null`, `website_url text`, `overview text`, `source_url text NOT NULL`, `last_verified_at date NOT NULL`, `is_published bool default false`, audit fields. Unique `(name, city)`.
**`college_courses`** — `id`, `college_id FK CASCADE`, `name` (e.g. B.Tech CSE), `level enum(diploma,btech,mtech,other)`, `duration_years numeric`, `total_fee_inr int null CHECK ≥0`, `fee_notes text`, `eligibility text`, `min_marks_percent numeric null`, `source_url NOT NULL`, `last_verified_at NOT NULL`, audit. Unique `(college_id,name)`.
**`college_rankings`** — `id`, `college_id FK CASCADE`, `body text` (e.g. NIRF), `category text`, `rank int CHECK >0`, `year int`, `source_url NOT NULL`, `last_verified_at NOT NULL`. Unique `(college_id,body,category,year)`.
**`college_placements`** — `id`, `college_id FK CASCADE`, `year int`, `median_package_inr int null`, `highest_package_inr int null`, `placement_percent numeric null CHECK 0–100`, `notes text`, `source_url NOT NULL`, `last_verified_at NOT NULL`. Unique `(college_id,year)`.
**`saved_colleges`** — PK `(user_id FK→profiles CASCADE, college_id FK→colleges CASCADE)`, `created_at`.
> Unavailable facts are `NULL` + UI "Not verified yet" — never estimated. Seed target 30–50 colleges, each row sourced; seed file reviewed by user before load.

### AI mentor
**`mentor_sessions`** — `id`, `user_id FK CASCADE`, `title text ≤80`, audit fields. Index `(user_id, updated_at desc)`.
**`mentor_messages`** — `id`, `session_id FK CASCADE`, `role enum(user,assistant,system)`, `content text CHECK length ≤ 20000`, `created_at`. Index `(session_id, created_at)`. (System prompts are not stored per message; stored only if needed for debugging in dev.)

### Interview preparation
**`interview_questions`** — `id`, `category enum(technical,hr,coding)`, `topic text`, `difficulty enum(easy,medium,hard)`, `prompt text`, `source enum(curated,ai_generated)`, `is_published bool`, audit. Index `(category,topic,difficulty)`.
**`interview_sessions`** — `id`, `user_id FK CASCADE`, `mode enum(practice,mock,coding)`, `target_role text`, `topic text`, `difficulty`, `status enum(in_progress,completed,abandoned)`, `report jsonb null` (structured, Zod-validated), `started_at`, `completed_at null`.
**`interview_answers`** — `id`, `session_id FK CASCADE`, `question_id FK→interview_questions SET NULL null`, `question_text text` (snapshot — survives question edits), `answer_text text ≤6000`, `feedback jsonb null`, `score numeric null` (AI-assessed, labelled), `created_at`.

### Community (shared mechanics, no duplication)
**`interview_experiences`** — `id`, `author_id FK→profiles CASCADE`, `company text ≤80`, `role text ≤80`, `location text null`, `rounds jsonb` (array of {name, description, questions[]}, Zod-validated, bounded), `outcome enum(offer,rejected,waiting,not_disclosed) null`, `tips text`, `status content_status enum(published,removed)`, audit fields. Indexes: `(company)`, `(status, created_at desc)`, FTS on company/role/tips.
**`community_posts`** — `id`, `author_id FK CASCADE`, `title text 10–140`, `body text ≤8000`, `tags text[] ≤5`, `status content_status`, `accepted_comment_id uuid FK→comments SET NULL null` (best answer; nullable, can ship later without migration pain), `like_count int default 0`, `answer_count int default 0` (trigger-maintained), audit. Indexes: GIN `tags`, FTS title/body, `(status, created_at desc)`.
**`comments`** — unified for posts + experiences. `id`, `author_id FK CASCADE`, `target_type enum(post,experience)`, `post_id FK→community_posts CASCADE null`, `experience_id FK→interview_experiences CASCADE null`, CHECK exactly one target set and matches `target_type`, `body text ≤4000`, `status content_status`, `like_count int default 0`, audit.
**`likes`** — PK `(user_id, target_type enum(post,comment,experience), target_id uuid)`, `created_at`. Target existence enforced in API + trigger-maintained counts; polymorphic by design to avoid three identical tables (documented trade-off).
**`saves`** — PK `(user_id, target_type enum(post,experience), target_id)`, `created_at`. (College saves keep FK table `saved_colleges` for referential integrity on the curated dataset.)
**`reports`** — `id`, `reporter_id FK→profiles CASCADE`, `target_type enum(post,comment,experience,user)`, `target_id uuid`, `reason enum(spam,abuse,misinformation,personal_data,other)`, `details text ≤1000`, `status enum(open,dismissed,actioned) default open`, `resolved_by FK→profiles SET NULL null`, `resolved_at null`, `created_at`. Unique partial index: one open report per reporter per target.

### Resume
**`resumes`** — `id`, `user_id FK CASCADE`, `storage_path text UNIQUE` (`{user_id}/{id}.pdf`), `original_name text`, `size_bytes int CHECK ≤ 5242880`, `page_count int null`, `extracted_text text null` (capped), `status enum(uploaded,extracted,extraction_failed)`, audit.
**`resume_analyses`** — `id`, `resume_id FK CASCADE`, `user_id FK CASCADE` (denormalised for RLS simplicity, must equal resume owner — enforced in API), `target_role text`, `report jsonb` (Zod schema), `provider text`, `model text`, `created_at`.

### Roadmap & tracker
**`roadmaps`** — `id`, `user_id FK CASCADE`, `goal text`, `status enum(active,archived)`, `profile_snapshot jsonb` (minimised inputs), `provider/model`, audit. Partial unique index: one `active` roadmap per user.
**`roadmap_milestones`** — `id`, `roadmap_id FK CASCADE`, `position int`, `phase text`, `title text`, `description text`, `skills text[]`, `project_idea text`, `effort_weeks numeric`, `status enum(not_started,in_progress,done) default not_started`, audit. Unique `(roadmap_id, position)`.
**`learning_goals`** — `id`, `user_id FK CASCADE`, `title ≤120`, `target_date date`, `milestone_id FK→roadmap_milestones SET NULL null`, `status enum(active,completed,archived)`, audit.
**`learning_entries`** — `id`, `user_id FK CASCADE`, `goal_id FK→learning_goals SET NULL null`, `entry_type enum(study,project,practice,other)`, `title text`, `minutes int CHECK 1–1440`, `notes text`, `entry_date date` (IST calendar date), `created_at`. Index `(user_id, entry_date desc)`.

### Platform
**`activity_events`** — `id`, `user_id FK CASCADE`, `event_type text`, `metadata jsonb`, `created_at`. Index `(user_id, created_at desc)`. Retention: prune > 180 days (future cron; noted).
**`notifications`** — `id`, `user_id FK CASCADE`, `type text`, `title text`, `body text`, `link_path text null`, `read_at null`, `created_at`. Index `(user_id, read_at, created_at desc)`.
**`ai_quota_config`** — PK `feature text` (mentor, mock_interview, resume_analysis, roadmap, skill_gap), `daily_limit int`, `enabled bool`, audit. Admin-editable.
**`ai_usage_events`** — `id`, `user_id FK CASCADE`, `feature text`, `provider text`, `model text`, `prompt_tokens int null`, `completion_tokens int null`, `status enum(success,failed,quota_rejected)`, `latency_ms int null`, `created_at`. Index `(user_id, feature, created_at)`.
**`user_ai_credentials`** — `user_id PK FK CASCADE`, `provider text`, `encrypted_key text` (AES-GCM ciphertext, server secret), `created_at`, `updated_at`. Never selected by client-facing queries.
**`moderation_actions`** — `id`, `admin_id FK→profiles SET NULL`, `action text`, `target_type text`, `target_id uuid`, `reason text ≤300`, `created_at`. Append-only (no update/delete policies).

### Indexes summary
FK indexes on all FK columns; feed indexes `(status, created_at desc)`; FTS GIN on posts/experiences/colleges(name,city,state); GIN on `tags`, `skills`; quota index above; partial unique indexes noted. No speculative indexes beyond query patterns in API contracts.

### Cascading summary
Account deletion → auth user cascade removes profile and all owned private data (sessions, resumes rows, roadmaps, tracker, usage, notifications); storage objects deleted by API job; community content authored by deleted user is cascade-deleted in MVP (anonymisation is a future decision, documented). College deletion cascades courses/rankings/placements/saves. Content removal is soft (`status=removed`) for audit; reports/moderation history retained with `SET NULL` actor references.

## 3. Row Level Security design

RLS **enabled on every public table**. Helper functions (security definer, stable): `is_admin()` (role check from `profiles`), `is_active_user()` (not suspended). Policies use `auth.uid()` only — never client-supplied ids/roles.

| Table | SELECT | INSERT | UPDATE | DELETE |
|---|---|---|---|---|
| profiles | Own row; others' `display_name/avatar` via public view `public_profiles` only; admin all | Trigger on signup only | Own (name/avatar only — column guard via API; role/status admin-only) | Account deletion flow |
| student_profiles | Own; admin (support, audited via API) | Own | Own | Own (cascade) |
| colleges + courses/rankings/placements | Public where `is_published` (guest browsing); admin all | Admin | Admin | Admin |
| saved_colleges | Own | Own | — | Own |
| mentor_sessions/messages | Own (via session owner) | Own | Own session title | Own |
| interview_questions | Published (authenticated); admin all | Admin | Admin | Admin |
| interview_sessions/answers | Own | Own | Own (status/report via API) | Own |
| interview_experiences | Published (authenticated; guest: no — submissions/community require login per approved guest scope); author own incl. removed; admin all | Own, active user | Author own while published; admin status | Author own; admin remove = status |
| community_posts/comments | Same as experiences | Own, active user | Author own; admin status | Author own; admin status |
| likes/saves | Own | Own | — | Own |
| reports | Reporter own; admin all | Own | Admin (resolve) | — |
| resumes/analyses | Own; admin via API audit only | Own (API) | Own/API status | Own |
| roadmaps/milestones | Own | Own (API generation) | Own milestone status | Own |
| learning_goals/entries | Own | Own | Own | Own |
| activity_events | Own | API/service only | — | Prune job |
| notifications | Own | API/service only | Own (mark read) | Own |
| ai_quota_config | Authenticated read (show limits) | Admin | Admin | Admin |
| ai_usage_events | Own (see own usage); admin aggregates via API | API/service only | — | — |
| user_ai_credentials | **No client select** (API service only, never returns key) | API only | API only | Own via API |
| moderation_actions | Admin | Admin/API | — (append-only) | — |
| Storage `resumes` bucket | Owner path prefix only; signed URLs via API | Owner prefix via API | — | Owner via API |

Guest scope enforced: anon role can SELECT published colleges (+child facts) and nothing else. All AI/submission/community writes require authenticated active user.

## 4. Migration plan (prepared, ordered, not applied)
`supabase/migrations/`
1. `0001_extensions_enums_helpers.sql` — pgcrypto, pg_trgm, enums, `updated_at` trigger fn, `is_admin/is_active_user` helpers.
2. `0002_core_tables.sql` — profiles, student_profiles, colleges family, saved_colleges + signup trigger.
3. `0003_product_tables.sql` — mentor, interview, community, resume, roadmap, tracker, platform tables + indexes.
4. `0004_rls_policies.sql` — enable RLS + all policies + public_profiles view + storage bucket/policies (bucket creation noted for dashboard/CLI).
5. Seed (separate, later, user-reviewed): `supabase/seed/colleges.sql` (30–50 verified records — **not fabricated here; created only from sourced research in its own stage**), `supabase/seed/interview_questions.sql`, quota config defaults.
Rollback: forward-only migrations; each file transactional where Postgres allows; destructive changes require new migration + user approval. Applying migrations requires a Supabase project + explicit user go-ahead in the implementation stage.
