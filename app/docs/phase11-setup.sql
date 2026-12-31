-- NEXUS AI Phase 11 security hardening (apply in Supabase SQL editor).
-- H1: suspended admins must lose RLS admin rights, not just app-layer access.
create or replace function public.is_admin()
returns boolean language plpgsql stable security definer set search_path = public as $$
begin return exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin' and p.status = 'active'); end;
$$;
