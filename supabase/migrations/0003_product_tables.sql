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
