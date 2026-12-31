-- NEXUS AI Phase 10 one-paste setup (= migration 0009). Paste CONTENTS into
-- Supabase SQL Editor -> Run ("Success. No rows returned").
-- Then make yourself admin (replace the email with your account email):
--   update public.profiles set role='admin'
--   where id=(select id from auth.users where email='you@example.com');
-- After that, re-run: node scripts/test-phase10.mjs
-- (with TEST_ADMIN_EMAIL / TEST_ADMIN_PASSWORD set for admin-positive checks)
--
-- NEXUS AI — Phase 10: Community discussions, notifications, administration
-- (additive, idempotent). Apply in the Supabase SQL editor (whole file, once).
-- Until then the app degrades honestly: discussions/notifications/admin APIs
-- return a "migration pending" notice instead of fake data.
--
-- Design notes:
-- * Discussions reuse community_posts (0003) + comments/likes/saves/reports.
-- * Notifications are created ONLY by security-definer triggers/RPC below —
--   clients cannot insert arbitrary notifications for other users.
-- * Admin = profiles.role 'admin', checked server-side from the session and
--   backstopped by RLS is_admin(). Every admin action writes moderation_actions
--   (the audit log), now with a metadata jsonb column.

-- 1. Discussion fields -------------------------------------------------------
alter table public.community_posts
  add column if not exists category text not null default 'general'
    check (category in ('general','academics','placements','projects','higher-studies','campus-life')),
  add column if not exists post_type text not null default 'discussion'
    check (post_type in ('discussion','question'));
create index if not exists posts_category_idx
  on public.community_posts (category, status, created_at desc);
create index if not exists posts_type_idx
  on public.community_posts (post_type, status, created_at desc);

-- Threaded replies (one level enforced in the API; FK keeps integrity).
alter table public.comments
  add column if not exists parent_comment_id uuid
    references public.comments(id) on delete cascade;
create index if not exists comments_parent_idx on public.comments (parent_comment_id, created_at);
drop trigger if exists comments_updated_at on public.comments;
create trigger comments_updated_at before update on public.comments
  for each row execute function public.set_updated_at();

-- 2. Notifications -----------------------------------------------------------
alter table public.notifications
  add column if not exists actor_id uuid references public.profiles(id) on delete set null,
  add column if not exists target_type text,
  add column if not exists target_id uuid,
  add column if not exists dedupe_key text;
create unique index if not exists notifications_dedupe_idx
  on public.notifications (user_id, dedupe_key) where dedupe_key is not null;
create index if not exists notifications_unread_idx
  on public.notifications (user_id, created_at desc) where read_at is null;

-- Internal creator: never notify yourself, dedupe by key, cap lengths.
create or replace function public.notify_user(
  p_recipient uuid, p_actor uuid, p_type text, p_title text, p_body text,
  p_link text, p_target_type text, p_target_id uuid, p_dedupe text
) returns void language plpgsql security definer set search_path = public as $$
begin
  if p_recipient is null or p_recipient = p_actor then return; end if;
  insert into public.notifications
    (user_id, actor_id, type, title, body, link_path, target_type, target_id, dedupe_key)
  values (p_recipient, p_actor, p_type, left(p_title, 140), left(p_body, 500),
          p_link, p_target_type, p_target_id, p_dedupe)
  on conflict (user_id, dedupe_key) where dedupe_key is not null do nothing;
end; $$;
revoke all on function public.notify_user(uuid,uuid,text,text,text,text,text,uuid,text)
  from public, anon, authenticated;

-- Comment/reply -> notify content author (or parent comment author for replies).
create or replace function public.notify_on_comment()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_author uuid; v_link text; v_actor_name text;
begin
  select display_name into v_actor_name from public.profiles where id = new.author_id;
  if new.parent_comment_id is not null then
    select author_id into v_author from public.comments where id = new.parent_comment_id;
    v_link := case when new.post_id is not null then '/discussions/' || new.post_id
                   else '/community/' || new.experience_id end;
    perform public.notify_user(v_author, new.author_id, 'reply',
      coalesce(v_actor_name,'A student') || ' replied to your comment',
      left(new.body, 200), v_link, 'comment', new.id, 'reply:' || new.id);
  elsif new.post_id is not null then
    select author_id into v_author from public.community_posts where id = new.post_id;
    perform public.notify_user(v_author, new.author_id, 'comment',
      coalesce(v_actor_name,'A student') || ' answered your post',
      left(new.body, 200), '/discussions/' || new.post_id, 'post', new.post_id,
      'comment:' || new.id);
  elsif new.experience_id is not null then
    select author_id into v_author from public.interview_experiences where id = new.experience_id;
    perform public.notify_user(v_author, new.author_id, 'comment',
      coalesce(v_actor_name,'A student') || ' commented on your interview experience',
      left(new.body, 200), '/community/' || new.experience_id, 'experience',
      new.experience_id, 'comment:' || new.id);
  end if;
  return new;
end; $$;
drop trigger if exists comments_notify on public.comments;
create trigger comments_notify after insert on public.comments
  for each row execute function public.notify_on_comment();

-- Like -> notify author, deduped per liker+target+day (no spam on re-like).
create or replace function public.notify_on_like()
returns trigger language plpgsql security definer set search_path = public as $$
declare v_author uuid; v_link text; v_actor_name text;
begin
  select display_name into v_actor_name from public.profiles where id = new.user_id;
  if new.target_type = 'post' then
    select author_id into v_author from public.community_posts where id = new.target_id;
    v_link := '/discussions/' || new.target_id;
  elsif new.target_type = 'experience' then
    select author_id into v_author from public.interview_experiences where id = new.target_id;
    v_link := '/community/' || new.target_id;
  elsif new.target_type = 'comment' then
    select author_id,
           case when post_id is not null then '/discussions/' || post_id
                else '/community/' || experience_id end
      into v_author, v_link from public.comments where id = new.target_id;
  end if;
  perform public.notify_user(v_author, new.user_id, 'like',
    coalesce(v_actor_name,'A student') || ' liked your ' || new.target_type,
    'Keep sharing — your contribution helped another student.',
    v_link, new.target_type, new.target_id,
    'like:' || new.user_id || ':' || new.target_type || ':' || new.target_id
      || ':' || to_char(now() at time zone 'Asia/Kolkata', 'YYYY-MM-DD'));
  return new;
end; $$;
drop trigger if exists likes_notify on public.likes;
create trigger likes_notify after insert on public.likes
  for each row execute function public.notify_on_like();

-- Report resolution -> notify reporter and content author (moderation update).
create or replace function public.notify_on_report_resolved()
returns trigger language plpgsql security definer set search_path = public as $$
declare v_author uuid; v_link text;
begin
  if new.status = old.status or new.status = 'open' then return new; end if;
  if new.target_type = 'post' then
    select author_id into v_author from public.community_posts where id = new.target_id;
    v_link := '/discussions/' || new.target_id;
  elsif new.target_type = 'experience' then
    select author_id into v_author from public.interview_experiences where id = new.target_id;
    v_link := '/community/' || new.target_id;
  elsif new.target_type = 'comment' then
    select author_id,
           case when post_id is not null then '/discussions/' || post_id
                else '/community/' || experience_id end
      into v_author, v_link from public.comments where id = new.target_id;
  end if;
  perform public.notify_user(new.reporter_id, new.resolved_by, 'moderation',
    'Your report was reviewed',
    'A moderator reviewed the content you reported. Thank you for keeping NEXUS AI safe.',
    v_link, new.target_type, new.target_id, 'report-resolved:' || new.id);
  perform public.notify_user(v_author, new.resolved_by, 'moderation',
    'Moderation update on your content',
    case when new.status = 'actioned'
         then 'A moderator acted on a report about your content. It may have been removed.'
         else 'A report about your content was reviewed and dismissed. No action was taken.' end,
    v_link, new.target_type, new.target_id, 'report-author:' || new.id);
  return new;
end; $$;
drop trigger if exists reports_notify on public.reports;
create trigger reports_notify after update on public.reports
  for each row execute function public.notify_on_report_resolved();

-- Learning reminders: a user may create ONLY their own reminder, deduped by
-- key (e.g. learning:2026-12-31). No email is sent — in-app only, labelled.
create or replace function public.create_learning_reminder(
  p_title text, p_body text, p_link text, p_dedupe text
) returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'unauthorized'; end if;
  if p_link is not null and p_link not like '/%' then raise exception 'invalid link'; end if;
  insert into public.notifications (user_id, actor_id, type, title, body, link_path, dedupe_key)
  values (auth.uid(), auth.uid(), 'learning_reminder', left(p_title, 140),
          left(p_body, 500), p_link, p_dedupe)
  on conflict (user_id, dedupe_key) where dedupe_key is not null do nothing;
end; $$;
revoke all on function public.create_learning_reminder(text,text,text,text) from public, anon;
grant execute on function public.create_learning_reminder(text,text,text,text) to authenticated;

-- 3. Admin / audit -------------------------------------------------------------
alter table public.moderation_actions
  add column if not exists metadata jsonb not null default '{}'::jsonb;

-- Admins may update other profiles (role/status); the 0005 trigger already
-- prevents non-admin self-escalation and lets admins through.
drop policy if exists profiles_update_admin on public.profiles;
create policy profiles_update_admin on public.profiles for update
  using (public.is_admin()) with check (public.is_admin());

-- Admin user list needs onboarding completion only; API selects minimal
-- columns server-side and never returns marks/skills to the browser.
drop policy if exists student_profiles_select_admin on public.student_profiles;
create policy student_profiles_select_admin on public.student_profiles for select
  using (public.is_admin());

-- 4. Grants (RLS still decides rows) -------------------------------------------
grant select, insert, update, delete on public.community_posts to authenticated;
grant select, update, delete on public.notifications to authenticated;
grant select, insert, update, delete on public.colleges to authenticated;
grant select, insert, update, delete on public.college_courses to authenticated;
grant select, insert, update, delete on public.college_rankings to authenticated;
grant select, insert, update, delete on public.college_placements to authenticated;
grant select on public.ai_usage_events to authenticated;
grant select on public.moderation_actions to authenticated;
-- profiles: select/insert/update granted in 0005 (admin updates ride on it).
