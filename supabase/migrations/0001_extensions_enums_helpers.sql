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
