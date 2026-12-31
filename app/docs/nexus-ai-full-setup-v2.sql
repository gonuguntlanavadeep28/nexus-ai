-- NEXUS AI 0001: extensions, enums, helpers (prepared Phase 03, not applied)
create extension if not exists pgcrypto;
create extension if not exists pg_trgm;

do $$ begin create type user_role as enum ('student','admin'); exception when duplicate_object then null; end $$;
do $$ begin create type user_status as enum ('active','suspended'); exception when duplicate_object then null; end $$;
do $$ begin create type education_level as enum ('diploma','btech','graduate','other'); exception when duplicate_object then null; end $$;
do $$ begin create type marks_unit as enum ('percent','cgpa'); exception when duplicate_object then null; end $$;
do $$ begin create type college_type as enum ('iit','nit','iiit','government','private','deemed','polytechnic','other'); exception when duplicate_object then null; end $$;
do $$ begin create type course_level as enum ('diploma','btech','mtech','other'); exception when duplicate_object then null; end $$;
do $$ begin create type content_status as enum ('published','removed'); exception when duplicate_object then null; end $$;
do $$ begin create type message_role as enum ('user','assistant','system'); exception when duplicate_object then null; end $$;
do $$ begin create type question_category as enum ('technical','hr','coding'); exception when duplicate_object then null; end $$;
do $$ begin create type difficulty_level as enum ('easy','medium','hard'); exception when duplicate_object then null; end $$;
do $$ begin create type interview_mode as enum ('practice','mock','coding'); exception when duplicate_object then null; end $$;
do $$ begin create type session_status as enum ('in_progress','completed','abandoned'); exception when duplicate_object then null; end $$;
do $$ begin create type milestone_status as enum ('not_started','in_progress','done'); exception when duplicate_object then null; end $$;
do $$ begin create type goal_status as enum ('active','completed','archived'); exception when duplicate_object then null; end $$;
do $$ begin create type resume_status as enum ('uploaded','extracted','extraction_failed'); exception when duplicate_object then null; end $$;
do $$ begin create type report_reason as enum ('spam','abuse','misinformation','personal_data','other'); exception when duplicate_object then null; end $$;
do $$ begin create type report_status as enum ('open','dismissed','actioned'); exception when duplicate_object then null; end $$;

create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end; $$;

-- Role/status helpers: read from profiles, never from client claims.
-- Defined here, bodies reference profiles created in 0002 (plpgsql resolves at runtime).
create or replace function public.is_admin()
returns boolean language plpgsql stable security definer set search_path = public as $$
begin return exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'); end;
$$;

create or replace function public.is_active_user()
returns boolean language plpgsql stable security definer set search_path = public as $$
begin return exists (select 1 from public.profiles p where p.id = auth.uid() and p.status = 'active'); end;
$$;
-- NEXUS AI 0002: identity, student profile, colleges (prepared Phase 03, not applied)

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null check (char_length(display_name) between 2 and 60),
  avatar_url text,
  role user_role not null default 'student',
  status user_status not null default 'active',
  last_login_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

-- Auto-create profile on signup; role always defaults to student.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(nullif(new.raw_user_meta_data->>'display_name',''), split_part(new.email,'@',1)))
  on conflict (id) do nothing;
  return new;
end; $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

create table public.colleges (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  city text not null,
  state text not null,
  type college_type not null default 'other',
  established_year int check (established_year between 1800 and 2100),
  accreditation text,
  website_url text,
  overview text,
  source_url text not null,
  last_verified_at date not null,
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (name, city)
);
create trigger colleges_updated_at before update on public.colleges
  for each row execute function public.set_updated_at();
create index colleges_search_idx on public.colleges using gin ((name || ' ' || city || ' ' || state) gin_trgm_ops);
create index colleges_state_type_idx on public.colleges (state, type) where is_published;

create table public.college_courses (
  id uuid primary key default gen_random_uuid(),
  college_id uuid not null references public.colleges(id) on delete cascade,
  name text not null,
  level course_level not null,
  duration_years numeric(3,1),
  total_fee_inr int check (total_fee_inr >= 0),
  fee_notes text,
  eligibility text,
  min_marks_percent numeric(5,2) check (min_marks_percent between 0 and 100),
  source_url text not null,
  last_verified_at date not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (college_id, name)
);
create index college_courses_college_idx on public.college_courses (college_id);

create table public.college_rankings (
  id uuid primary key default gen_random_uuid(),
  college_id uuid not null references public.colleges(id) on delete cascade,
  body text not null,
  category text not null,
  rank int not null check (rank > 0),
  year int not null check (year between 2000 and 2100),
  source_url text not null,
  last_verified_at date not null,
  unique (college_id, body, category, year)
);
create index college_rankings_college_idx on public.college_rankings (college_id);

create table public.college_placements (
  id uuid primary key default gen_random_uuid(),
  college_id uuid not null references public.colleges(id) on delete cascade,
  year int not null check (year between 2000 and 2100),
  median_package_inr int check (median_package_inr >= 0),
  highest_package_inr int check (highest_package_inr >= 0),
  placement_percent numeric(5,2) check (placement_percent between 0 and 100),
  notes text,
  source_url text not null,
  last_verified_at date not null,
  unique (college_id, year)
);
create index college_placements_college_idx on public.college_placements (college_id);

create table public.student_profiles (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  education_level education_level,
  degree text,
  branch text,
  college_name text,
  college_id uuid references public.colleges(id) on delete set null,
  graduation_year int check (graduation_year between 2015 and 2040),
  marks_value numeric(5,2),
  marks_unit marks_unit,
  skills text[] not null default '{}' check (array_length(skills,1) is null or array_length(skills,1) <= 30),
  interests text[] not null default '{}',
  career_goal text check (char_length(career_goal) <= 120),
  weekly_hours int check (weekly_hours between 1 and 80),
  onboarding_completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (
    (marks_unit = 'percent' and marks_value between 0 and 100) or
    (marks_unit = 'cgpa' and marks_value between 0 and 10) or
    marks_value is null
  )
);
create trigger student_profiles_updated_at before update on public.student_profiles
  for each row execute function public.set_updated_at();
create index student_profiles_skills_idx on public.student_profiles using gin (skills);

create table public.saved_colleges (
  user_id uuid not null references public.profiles(id) on delete cascade,
  college_id uuid not null references public.colleges(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, college_id)
);
create index saved_colleges_college_idx on public.saved_colleges (college_id);
-- NEXUS AI 0003: product tables (prepared Phase 03, not applied)

-- AI mentor
create table public.mentor_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null default 'New conversation' check (char_length(title) <= 80),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger mentor_sessions_updated_at before update on public.mentor_sessions
  for each row execute function public.set_updated_at();
create index mentor_sessions_user_idx on public.mentor_sessions (user_id, updated_at desc);

create table public.mentor_messages (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.mentor_sessions(id) on delete cascade,
  role message_role not null,
  content text not null check (char_length(content) <= 20000),
  created_at timestamptz not null default now()
);
create index mentor_messages_session_idx on public.mentor_messages (session_id, created_at);

-- Interview preparation
create table public.interview_questions (
  id uuid primary key default gen_random_uuid(),
  category question_category not null,
  topic text not null,
  difficulty difficulty_level not null,
  prompt text not null,
  source text not null default 'curated' check (source in ('curated','ai_generated')),
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index interview_questions_filter_idx on public.interview_questions (category, topic, difficulty) where is_published;

create table public.interview_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  mode interview_mode not null,
  target_role text,
  topic text,
  difficulty difficulty_level,
  status session_status not null default 'in_progress',
  report jsonb,
  started_at timestamptz not null default now(),
  completed_at timestamptz
);
create index interview_sessions_user_idx on public.interview_sessions (user_id, started_at desc);

create table public.interview_answers (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.interview_sessions(id) on delete cascade,
  question_id uuid references public.interview_questions(id) on delete set null,
  question_text text not null,
  answer_text text check (char_length(answer_text) <= 6000),
  feedback jsonb,
  score numeric(5,2),
  created_at timestamptz not null default now()
);
create index interview_answers_session_idx on public.interview_answers (session_id, created_at);

-- Community
create table public.interview_experiences (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles(id) on delete cascade,
  company text not null check (char_length(company) <= 80),
  role text not null check (char_length(role) <= 80),
  location text,
  rounds jsonb not null default '[]'::jsonb,
  outcome text check (outcome in ('offer','rejected','waiting','not_disclosed')),
  tips text check (char_length(tips) <= 10000),
  status content_status not null default 'published',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger experiences_updated_at before update on public.interview_experiences
  for each row execute function public.set_updated_at();
create index experiences_feed_idx on public.interview_experiences (status, created_at desc);
create index experiences_company_idx on public.interview_experiences using gin ((company || ' ' || role) gin_trgm_ops);

create table public.community_posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles(id) on delete cascade,
  title text not null check (char_length(title) between 10 and 140),
  body text not null check (char_length(body) <= 8000),
  tags text[] not null default '{}' check (array_length(tags,1) is null or array_length(tags,1) <= 5),
  status content_status not null default 'published',
  accepted_comment_id uuid,
  like_count int not null default 0,
  answer_count int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger posts_updated_at before update on public.community_posts
  for each row execute function public.set_updated_at();
create index posts_feed_idx on public.community_posts (status, created_at desc);
create index posts_tags_idx on public.community_posts using gin (tags);
create index posts_search_idx on public.community_posts using gin ((title || ' ' || body) gin_trgm_ops);

create table public.comments (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles(id) on delete cascade,
  target_type text not null check (target_type in ('post','experience')),
  post_id uuid references public.community_posts(id) on delete cascade,
  experience_id uuid references public.interview_experiences(id) on delete cascade,
  body text not null check (char_length(body) <= 4000),
  status content_status not null default 'published',
  like_count int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (
    (target_type = 'post' and post_id is not null and experience_id is null) or
    (target_type = 'experience' and experience_id is not null and post_id is null)
  )
);
create index comments_post_idx on public.comments (post_id, created_at);
create index comments_experience_idx on public.comments (experience_id, created_at);
alter table public.community_posts
  add constraint posts_accepted_comment_fk
  foreign key (accepted_comment_id) references public.comments(id) on delete set null;

create table public.likes (
  user_id uuid not null references public.profiles(id) on delete cascade,
  target_type text not null check (target_type in ('post','comment','experience')),
  target_id uuid not null,
  created_at timestamptz not null default now(),
  primary key (user_id, target_type, target_id)
);
create table public.saves (
  user_id uuid not null references public.profiles(id) on delete cascade,
  target_type text not null check (target_type in ('post','experience')),
  target_id uuid not null,
  created_at timestamptz not null default now(),
  primary key (user_id, target_type, target_id)
);
create table public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  target_type text not null check (target_type in ('post','comment','experience','user')),
  target_id uuid not null,
  reason report_reason not null,
  details text check (char_length(details) <= 1000),
  status report_status not null default 'open',
  resolved_by uuid references public.profiles(id) on delete set null,
  resolved_at timestamptz,
  created_at timestamptz not null default now()
);
create unique index reports_one_open_idx on public.reports (reporter_id, target_type, target_id) where status = 'open';
create index reports_queue_idx on public.reports (status, created_at);

-- Resume
create table public.resumes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  storage_path text not null unique,
  original_name text not null,
  size_bytes int not null check (size_bytes <= 5242880),
  page_count int,
  extracted_text text,
  status resume_status not null default 'uploaded',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index resumes_user_idx on public.resumes (user_id, created_at desc);

create table public.resume_analyses (
  id uuid primary key default gen_random_uuid(),
  resume_id uuid not null references public.resumes(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  target_role text not null,
  report jsonb not null,
  provider text,
  model text,
  created_at timestamptz not null default now()
);
create index resume_analyses_resume_idx on public.resume_analyses (resume_id, created_at desc);

-- Roadmap & tracker
create table public.roadmaps (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  goal text not null,
  status text not null default 'active' check (status in ('active','archived')),
  profile_snapshot jsonb,
  provider text,
  model text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index roadmaps_one_active_idx on public.roadmaps (user_id) where status = 'active';

create table public.roadmap_milestones (
  id uuid primary key default gen_random_uuid(),
  roadmap_id uuid not null references public.roadmaps(id) on delete cascade,
  position int not null,
  phase text,
  title text not null,
  description text,
  skills text[] not null default '{}',
  project_idea text,
  effort_weeks numeric(4,1),
  status milestone_status not null default 'not_started',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (roadmap_id, position)
);

create table public.learning_goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null check (char_length(title) <= 120),
  target_date date,
  milestone_id uuid references public.roadmap_milestones(id) on delete set null,
  status goal_status not null default 'active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table public.learning_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  goal_id uuid references public.learning_goals(id) on delete set null,
  entry_type text not null default 'study' check (entry_type in ('study','project','practice','other')),
  title text not null,
  minutes int not null check (minutes between 1 and 1440),
  notes text,
  entry_date date not null,
  created_at timestamptz not null default now()
);
create index learning_entries_user_idx on public.learning_entries (user_id, entry_date desc);

-- Platform
create table public.activity_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  event_type text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index activity_user_idx on public.activity_events (user_id, created_at desc);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  type text not null,
  title text not null,
  body text not null,
  link_path text,
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index notifications_user_idx on public.notifications (user_id, read_at, created_at desc);

create table public.ai_quota_config (
  feature text primary key,
  daily_limit int not null check (daily_limit >= 0),
  enabled boolean not null default true,
  updated_at timestamptz not null default now()
);
create table public.ai_usage_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  feature text not null,
  provider text,
  model text,
  prompt_tokens int,
  completion_tokens int,
  status text not null check (status in ('success','failed','quota_rejected')),
  latency_ms int,
  created_at timestamptz not null default now()
);
create index ai_usage_user_idx on public.ai_usage_events (user_id, feature, created_at);

create table public.user_ai_credentials (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  provider text not null,
  encrypted_key text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.moderation_actions (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid references public.profiles(id) on delete set null,
  action text not null,
  target_type text not null,
  target_id uuid not null,
  reason text check (char_length(reason) <= 300),
  created_at timestamptz not null default now()
);
create index moderation_actions_created_idx on public.moderation_actions (created_at desc);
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
-- NEXUS AI 0005: Phase 06 onboarding/profile fields + RLS hardening.
-- Additive only: 0001-0004 are never edited in place, so this file can be
-- applied after them on a fresh project in strict numeric order.
--
-- Field mapping for the Phase 06 onboarding form:
--   full name            -> public.profiles.display_name
--   education level      -> student_profiles.education_level (0002)
--   degree/branch/college-> student_profiles.degree/branch/college_name (0002)
--   state                -> student_profiles.state            (added here)
--   graduation year      -> student_profiles.graduation_year  (0002)
--   SSC percentage       -> student_profiles.ssc_percentage   (added here)
--   Intermediate %       -> student_profiles.intermediate_percentage (added)
--   B.Tech % or CGPA     -> student_profiles.marks_value + marks_unit (0002)
--   technical skills     -> student_profiles.skills text[]    (0002)
--   career interests     -> student_profiles.interests text[] (0002, capped here)
--   preferred job roles  -> student_profiles.preferred_roles  (added here)
--   completion           -> student_profiles.onboarding_completed_at (0002)

alter table public.student_profiles
  add column if not exists state text
    check (state is null or char_length(state) between 2 and 60),
  add column if not exists ssc_percentage numeric(5,2)
    check (ssc_percentage is null or ssc_percentage between 0 and 100),
  add column if not exists intermediate_percentage numeric(5,2)
    check (intermediate_percentage is null or intermediate_percentage between 0 and 100),
  add column if not exists preferred_roles text[] not null default '{}'
    check (array_length(preferred_roles, 1) is null or array_length(preferred_roles, 1) <= 10);

-- Cap interests like skills (0002 capped skills at 30).
alter table public.student_profiles
  add constraint student_profiles_interests_cap
  check (array_length(interests, 1) is null or array_length(interests, 1) <= 15);

-- ---------------------------------------------------------------------------
-- RLS hardening
-- ---------------------------------------------------------------------------

-- 0004's profiles_update_own policy subqueries public.profiles from within a
-- policy ON public.profiles, which Postgres rejects at query time with
-- "infinite recursion detected in policy for relation profiles". Replace it
-- with a plain own-row policy and enforce role/status immutability with a
-- trigger instead (admins/service-role still bypass via auth.uid() is null
-- for service role, or is_admin()).
drop policy if exists profiles_update_own on public.profiles;
create policy profiles_update_own on public.profiles for update
  using (id = auth.uid())
  with check (id = auth.uid());

create or replace function public.prevent_profile_privilege_change()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and not public.is_admin() then
    new.role := old.role;
    new.status := old.status;
  end if;
  return new;
end; $$;
drop trigger if exists profiles_prevent_privilege_change on public.profiles;
create trigger profiles_prevent_privilege_change
  before update on public.profiles
  for each row execute function public.prevent_profile_privilege_change();

-- Profile auto-creation normally happens via the handle_new_user trigger
-- (0002). This insert policy is the RLS-safe fallback if a profile row is
-- ever missing (e.g. trigger added after some users existed): a signed-in
-- user may create ONLY their own row, always as an active student.
drop policy if exists profiles_insert_own on public.profiles;
create policy profiles_insert_own on public.profiles for insert
  with check (id = auth.uid() and role = 'student' and status = 'active');

-- Recent activity: students may record their OWN activity events (onboarding
-- completed, profile updated, milestone added). Reads stay own-only (0004).
-- Server-side metering tables (ai_usage_events etc.) remain service-role only.
drop policy if exists activity_insert_own on public.activity_events;
create policy activity_insert_own on public.activity_events for insert
  with check (user_id = auth.uid());

-- student_profiles / learning_goals own-row policies already exist (0004:
-- student_profiles_all_own, learning_goals_all_own) and cover the new
-- columns automatically. Public identity stays split: public_profiles view
-- exposes display_name/avatar only, never marks/skills/state.

-- Grants (RLS still decides row access; grants only allow the roles to
-- attempt queries). Supabase sets similar defaults, but explicit is safer
-- when migrations are pasted into the SQL editor.
grant select, insert, update on public.profiles to authenticated;
grant select, insert, update, delete on public.student_profiles to authenticated;
grant select, insert, update, delete on public.learning_goals to authenticated;
grant select, insert on public.activity_events to authenticated;
grant select on public.public_profiles to anon, authenticated;
