-- NEXUS AI 0007: Phase 08 college research + interview community (additive, idempotent).
-- Apply in the Supabase SQL editor (whole file, once), then seed_colleges.sql.
-- Admin role = moderator for now (role enum is student/admin; documented).

-- 1. Source attribution on every factual college table.
alter table public.colleges add column if not exists source_name text;
alter table public.colleges add column if not exists academic_year text;
alter table public.college_courses add column if not exists source_name text;
alter table public.college_courses add column if not exists academic_year text;
alter table public.college_courses add column if not exists branch text;
alter table public.college_rankings add column if not exists source_name text;
alter table public.college_placements add column if not exists source_name text;

-- 2. Interview experience fields.
alter table public.interview_experiences add column if not exists interview_date date;
alter table public.interview_experiences add column if not exists difficulty text
  check (difficulty in ('easy','medium','hard','very_hard'));
alter table public.interview_experiences add column if not exists description text
  check (char_length(description) <= 10000);
alter table public.interview_experiences add column if not exists questions jsonb not null default '[]'::jsonb;

-- Published questions as rows so students can save individual questions.
create table if not exists public.experience_questions (
  id uuid primary key default gen_random_uuid(),
  experience_id uuid not null references public.interview_experiences(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  question text not null check (char_length(question) between 5 and 1000),
  topic text check (char_length(topic) <= 60),
  status content_status not null default 'published',
  created_at timestamptz not null default now()
);
create index if not exists experience_questions_exp_idx
  on public.experience_questions (experience_id, created_at);
alter table public.experience_questions enable row level security;
drop policy if exists exp_questions_select on public.experience_questions;
create policy exp_questions_select on public.experience_questions for select
  using ((status = 'published' and auth.uid() is not null) or author_id = auth.uid() or public.is_admin());
drop policy if exists exp_questions_insert_own on public.experience_questions;
create policy exp_questions_insert_own on public.experience_questions for insert
  with check (author_id = auth.uid() and public.is_active_user());
drop policy if exists exp_questions_update_own on public.experience_questions;
create policy exp_questions_update_own on public.experience_questions for update
  using (author_id = auth.uid() or public.is_admin())
  with check (author_id = auth.uid() or public.is_admin());
drop policy if exists exp_questions_delete_own on public.experience_questions;
create policy exp_questions_delete_own on public.experience_questions for delete
  using (author_id = auth.uid() or public.is_admin());

-- Allow saving individual questions.
alter table public.saves drop constraint if exists saves_target_type_check;
alter table public.saves add constraint saves_target_type_check
  check (target_type in ('post','experience','question'));

-- 3. Indexes for search/filters/feeds.
create index if not exists colleges_state_idx on public.colleges (state) where is_published;
create index if not exists college_courses_branch_idx on public.college_courses (branch);
create index if not exists experiences_company_role_idx on public.interview_experiences (company, role);
create index if not exists experiences_difficulty_idx on public.interview_experiences (difficulty, created_at desc);
create index if not exists likes_target_idx on public.likes (target_type, target_id);
create index if not exists saves_target_idx on public.saves (target_type, target_id);

-- 4. Grants (RLS still decides rows). Colleges: guest read published.
grant select on public.colleges, public.college_courses, public.college_rankings,
  public.college_placements to anon, authenticated;
grant select, insert, update, delete on public.saved_colleges to authenticated;
grant select, insert, update, delete on public.interview_experiences to authenticated;
grant select, insert, update, delete on public.experience_questions to authenticated;
grant select, insert, update, delete on public.comments to authenticated;
grant select, insert, delete on public.likes to authenticated;
grant select, insert, delete on public.saves to authenticated;
grant select, insert, update on public.reports to authenticated;
grant select, insert on public.moderation_actions to authenticated;
