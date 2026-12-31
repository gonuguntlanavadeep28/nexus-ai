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
