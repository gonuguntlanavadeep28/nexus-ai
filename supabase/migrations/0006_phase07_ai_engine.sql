-- NEXUS AI — Phase 07: AI Intelligence Engine (additive, idempotent).
--
-- Apply in the Supabase SQL editor (whole file, once). The app degrades
-- gracefully until this lands: chat/features work in demo mode, session
-- inserts fall back without `mode`, and usage metering logs + continues.
-- After applying, daily quota counting and per-mode conversation history
-- become fully durable.
--
-- Why an RPC: ai_usage_events intentionally has NO client insert policy
-- (metering must not be forgeable). record_ai_usage is security-definer
-- and stamps auth.uid() itself — a caller can only ever meter their own
-- usage, never another student's.

-- 1. Conversation mode (mentor/study/programming/aiml + tool features).
alter table public.mentor_sessions
  add column if not exists mode text not null default 'mentor';

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'mentor_sessions_mode_check'
      and conrelid = 'public.mentor_sessions'::regclass
  ) then
    alter table public.mentor_sessions
      add constraint mentor_sessions_mode_check check (mode in (
        'mentor', 'study', 'programming', 'aiml', 'projects',
        'interview-questions', 'interview-evaluate', 'resume-feedback',
        'skill-gap', 'roadmap'
      ));
  end if;
end $$;

-- 2. Error taxonomy on usage events (provider_unavailable, timeout, ...).
alter table public.ai_usage_events
  add column if not exists error_code text;

-- 3. Metering RPC: inserts one ai_usage_events row for auth.uid().
create or replace function public.record_ai_usage(
  p_feature text,
  p_provider text,
  p_model text,
  p_prompt_tokens int,
  p_completion_tokens int,
  p_status text,
  p_latency_ms int,
  p_error_code text
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid := auth.uid();
  v_id uuid;
begin
  if v_user is null then
    raise exception 'record_ai_usage requires an authenticated user';
  end if;
  if p_feature not in (
    'mentor', 'study', 'programming', 'aiml', 'projects',
    'interview-questions', 'interview-evaluate', 'resume-feedback',
    'skill-gap', 'roadmap'
  ) then
    raise exception 'unknown ai feature: %', p_feature;
  end if;
  if p_status not in ('success', 'failed', 'quota_rejected') then
    raise exception 'unknown ai usage status: %', p_status;
  end if;

  insert into public.ai_usage_events (
    user_id, feature, provider, model,
    prompt_tokens, completion_tokens, status, latency_ms, error_code
  ) values (
    v_user,
    p_feature,
    left(p_provider, 80),
    left(p_model, 120),
    case when p_prompt_tokens is null or p_prompt_tokens < 0 then null else p_prompt_tokens end,
    case when p_completion_tokens is null or p_completion_tokens < 0 then null else p_completion_tokens end,
    p_status,
    case when p_latency_ms is null or p_latency_ms < 0 then null else p_latency_ms end,
    left(p_error_code, 60)
  )
  returning id into v_id;

  return v_id;
end;
$$;

revoke all on function public.record_ai_usage(text, text, text, int, int, text, int, text)
  from public, anon;
grant execute on function public.record_ai_usage(text, text, text, int, int, text, int, text)
  to authenticated;

-- 4. Grants (RLS still decides row access; grants only allow attempting
--    queries). No insert grant on ai_usage_events: RPC only, by design.
grant select, insert, update, delete on public.mentor_sessions to authenticated;
grant select, insert, update, delete on public.mentor_messages to authenticated;
grant select on public.ai_usage_events to authenticated;
grant select on public.ai_quota_config to authenticated;
