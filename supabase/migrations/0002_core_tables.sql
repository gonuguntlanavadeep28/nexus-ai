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
