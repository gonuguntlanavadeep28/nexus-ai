-- NEXUS AI 0004: Row Level Security (prepared Phase 03, not applied)
-- Principle: auth.uid() only; never client-supplied role/owner. API routes add
-- validation/rate limits/audit; RLS is the data-layer backstop.

alter table public.profiles enable row level security;
alter table public.student_profiles enable row level security;
alter table public.colleges enable row level security;
alter table public.college_courses enable row level security;
alter table public.college_rankings enable row level security;
alter table public.college_placements enable row level security;
alter table public.saved_colleges enable row level security;
alter table public.mentor_sessions enable row level security;
alter table public.mentor_messages enable row level security;
alter table public.interview_questions enable row level security;
alter table public.interview_sessions enable row level security;
alter table public.interview_answers enable row level security;
alter table public.interview_experiences enable row level security;
alter table public.community_posts enable row level security;
alter table public.comments enable row level security;
alter table public.likes enable row level security;
alter table public.saves enable row level security;
alter table public.reports enable row level security;
alter table public.resumes enable row level security;
alter table public.resume_analyses enable row level security;
alter table public.roadmaps enable row level security;
alter table public.roadmap_milestones enable row level security;
alter table public.learning_goals enable row level security;
alter table public.learning_entries enable row level security;
alter table public.activity_events enable row level security;
alter table public.notifications enable row level security;
alter table public.ai_quota_config enable row level security;
alter table public.ai_usage_events enable row level security;
alter table public.user_ai_credentials enable row level security;
alter table public.moderation_actions enable row level security;

-- Public identity view (display name/avatar only; no role/status/email)
create or replace view public.public_profiles as
  select id, display_name, avatar_url from public.profiles where status = 'active';

-- profiles: own read; admin all. Role/status changes only via service-role admin API.
create policy profiles_select_own on public.profiles for select
  using (id = auth.uid() or public.is_admin());
create policy profiles_update_own on public.profiles for update
  using (id = auth.uid()) with check (id = auth.uid() and role = (select role from public.profiles where id = auth.uid()) and status = (select status from public.profiles where id = auth.uid()));

-- student_profiles: private, own only (admin support via audited API/service role)
create policy student_profiles_all_own on public.student_profiles for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- colleges family: guest read published; admin write
create policy colleges_select_public on public.colleges for select
  using (is_published or public.is_admin());
create policy colleges_write_admin on public.colleges for all
  using (public.is_admin()) with check (public.is_admin());
create policy college_courses_select_public on public.college_courses for select
  using (exists (select 1 from public.colleges c where c.id = college_id and (c.is_published or public.is_admin())));
create policy college_courses_write_admin on public.college_courses for all
  using (public.is_admin()) with check (public.is_admin());
create policy college_rankings_select_public on public.college_rankings for select
  using (exists (select 1 from public.colleges c where c.id = college_id and (c.is_published or public.is_admin())));
create policy college_rankings_write_admin on public.college_rankings for all
  using (public.is_admin()) with check (public.is_admin());
create policy college_placements_select_public on public.college_placements for select
  using (exists (select 1 from public.colleges c where c.id = college_id and (c.is_published or public.is_admin())));
create policy college_placements_write_admin on public.college_placements for all
  using (public.is_admin()) with check (public.is_admin());

create policy saved_colleges_all_own on public.saved_colleges for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- mentor: own sessions/messages
create policy mentor_sessions_all_own on public.mentor_sessions for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy mentor_messages_all_own on public.mentor_messages for all
  using (exists (select 1 from public.mentor_sessions s where s.id = session_id and s.user_id = auth.uid()))
  with check (exists (select 1 from public.mentor_sessions s where s.id = session_id and s.user_id = auth.uid()));

-- interview prep
create policy questions_select_published on public.interview_questions for select
  using ((is_published and auth.uid() is not null) or public.is_admin());
create policy questions_write_admin on public.interview_questions for all
  using (public.is_admin()) with check (public.is_admin());
create policy interview_sessions_all_own on public.interview_sessions for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy interview_answers_all_own on public.interview_answers for all
  using (exists (select 1 from public.interview_sessions s where s.id = session_id and s.user_id = auth.uid()))
  with check (exists (select 1 from public.interview_sessions s where s.id = session_id and s.user_id = auth.uid()));

-- community content: authenticated read published; author own incl. removed; admin all
create policy experiences_select on public.interview_experiences for select
  using ((status = 'published' and auth.uid() is not null) or author_id = auth.uid() or public.is_admin());
create policy experiences_insert_own on public.interview_experiences for insert
  with check (author_id = auth.uid() and public.is_active_user());
create policy experiences_update_own on public.interview_experiences for update
  using (author_id = auth.uid() or public.is_admin())
  with check (author_id = auth.uid() or public.is_admin());
create policy experiences_delete_own on public.interview_experiences for delete
  using (author_id = auth.uid() or public.is_admin());

create policy posts_select on public.community_posts for select
  using ((status = 'published' and auth.uid() is not null) or author_id = auth.uid() or public.is_admin());
create policy posts_insert_own on public.community_posts for insert
  with check (author_id = auth.uid() and public.is_active_user());
create policy posts_update_own on public.community_posts for update
  using (author_id = auth.uid() or public.is_admin())
  with check (author_id = auth.uid() or public.is_admin());
create policy posts_delete_own on public.community_posts for delete
  using (author_id = auth.uid() or public.is_admin());

create policy comments_select on public.comments for select
  using ((status = 'published' and auth.uid() is not null) or author_id = auth.uid() or public.is_admin());
create policy comments_insert_own on public.comments for insert
  with check (author_id = auth.uid() and public.is_active_user());
create policy comments_update_own on public.comments for update
  using (author_id = auth.uid() or public.is_admin())
  with check (author_id = auth.uid() or public.is_admin());
create policy comments_delete_own on public.comments for delete
  using (author_id = auth.uid() or public.is_admin());

create policy likes_all_own on public.likes for all
  using (user_id = auth.uid()) with check (user_id = auth.uid() and public.is_active_user());
create policy saves_all_own on public.saves for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy reports_select on public.reports for select
  using (reporter_id = auth.uid() or public.is_admin());
create policy reports_insert_own on public.reports for insert
  with check (reporter_id = auth.uid() and public.is_active_user());
create policy reports_update_admin on public.reports for update
  using (public.is_admin()) with check (public.is_admin());

-- resume: own only (admin investigation via audited service-role API, no broad policy)
create policy resumes_all_own on public.resumes for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy resume_analyses_all_own on public.resume_analyses for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- roadmap & tracker: own only
create policy roadmaps_all_own on public.roadmaps for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy milestones_all_own on public.roadmap_milestones for all
  using (exists (select 1 from public.roadmaps r where r.id = roadmap_id and r.user_id = auth.uid()))
  with check (exists (select 1 from public.roadmaps r where r.id = roadmap_id and r.user_id = auth.uid()));
create policy learning_goals_all_own on public.learning_goals for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy learning_entries_all_own on public.learning_entries for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- platform
create policy activity_select_own on public.activity_events for select using (user_id = auth.uid());
-- activity inserts: service role only (no insert policy for clients)
create policy notifications_select_own on public.notifications for select using (user_id = auth.uid());
create policy notifications_update_own on public.notifications for update
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy notifications_delete_own on public.notifications for delete using (user_id = auth.uid());
-- notification inserts: service role only

create policy quota_select_auth on public.ai_quota_config for select using (auth.uid() is not null);
create policy quota_write_admin on public.ai_quota_config for all
  using (public.is_admin()) with check (public.is_admin());
create policy ai_usage_select_own on public.ai_usage_events for select
  using (user_id = auth.uid() or public.is_admin());
-- ai_usage inserts: service role only (metering cannot be forged by clients)

-- BYOK credentials: no client policies at all; service-role API only, key never returned.
-- (RLS enabled with zero policies = deny all for anon/authenticated roles.)

create policy moderation_select_admin on public.moderation_actions for select using (public.is_admin());
create policy moderation_insert_admin on public.moderation_actions for insert with check (public.is_admin());
-- append-only: no update/delete policies

-- Storage: private bucket 'resumes' (create via Supabase dashboard/CLI in implementation stage)
-- Object path convention: {user_id}/{resume_id}.pdf
-- Policies (apply after bucket creation):
--   select/insert/delete on storage.objects where bucket_id = 'resumes'
--   and (storage.foldername(name))[1] = auth.uid()::text
-- Downloads additionally gated by API ownership check + 60s signed URLs.
