-- NEXUS AI — Phase 09: Career Intelligence Modules (additive, idempotent).
-- Apply in the Supabase SQL editor (whole file, once). Until then the app
-- degrades honestly: paste-text resume analysis works, PDF storage and
-- some persistence may warn.
--
-- Tables already exist (0003) with own-row RLS (0004); this migration adds
-- the missing table grants, private resume storage bucket + own-folder
-- storage policies, and small additive columns.

-- Grants (RLS still decides row access)
grant select, insert, update, delete on public.resumes to authenticated;
grant select, insert, update, delete on public.resume_analyses to authenticated;
grant select, insert, update, delete on public.interview_sessions to authenticated;
grant select, insert, update, delete on public.interview_answers to authenticated;
grant select, insert, update, delete on public.roadmaps to authenticated;
grant select, insert, update, delete on public.roadmap_milestones to authenticated;

-- Additive columns
alter table public.resumes add column if not exists mime_type text;
alter table public.resume_analyses add column if not exists job_description text;
alter table public.interview_sessions add column if not exists question_count int;
alter table public.roadmaps add column if not exists weekly_hours int;
alter table public.roadmaps add column if not exists experience_level text;

-- Private resume storage: bucket is NOT public; objects live under
-- {user_id}/{uuid}.pdf and only the owner folder is accessible.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('resumes', 'resumes', false, 5242880, array['application/pdf'])
on conflict (id) do update
  set public = false,
      file_size_limit = 5242880,
      allowed_mime_types = array['application/pdf'];

drop policy if exists resumes_storage_select_own on storage.objects;
create policy resumes_storage_select_own on storage.objects
  for select to authenticated
  using (bucket_id = 'resumes' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists resumes_storage_insert_own on storage.objects;
create policy resumes_storage_insert_own on storage.objects
  for insert to authenticated
  with check (bucket_id = 'resumes' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists resumes_storage_update_own on storage.objects;
create policy resumes_storage_update_own on storage.objects
  for update to authenticated
  using (bucket_id = 'resumes' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'resumes' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists resumes_storage_delete_own on storage.objects;
create policy resumes_storage_delete_own on storage.objects
  for delete to authenticated
  using (bucket_id = 'resumes' and (storage.foldername(name))[1] = auth.uid()::text);

create index if not exists resume_analyses_user_idx
  on public.resume_analyses (user_id, created_at desc);
create index if not exists roadmap_milestones_roadmap_idx
  on public.roadmap_milestones (roadmap_id, position);
