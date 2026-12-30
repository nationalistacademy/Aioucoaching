-- profiles owner-update RLS: let a normal student save their own editable profile
-- fields (inline edits in the LMS dashboard), while admins retain full access.
-- Uses public.is_admin() (private.is_admin() does not exist) and does NOT
-- reference profiles.role (role lives in the JWT app_metadata, not this table).
--
-- The editable set is limited to columns that exist on public.profiles:
--   id, full_name, avatar_url, created_at, updated_at, theme,
--   notify_email, notify_sms, notify_app, student_id, programme
-- There is no phone/postal/guardian/NIC column on this table.

begin;

-- Table-level privileges for the editable columns (additive, idempotent).
grant select on table public.profiles to authenticated;

-- Replace the earlier blanket table-level UPDATE grant with column-scoped
-- grants, so a student cannot write id/created_at (or anything added later
-- without an explicit grant).
revoke update on table public.profiles from authenticated;
grant update (
  full_name, avatar_url, theme, notify_email, notify_sms, notify_app,
  student_id, programme, updated_at
) on table public.profiles to authenticated;

-- Replace any prior update policy with an owner-or-admin one.
drop policy if exists profiles_update_self_or_admin on public.profiles;
drop policy if exists profiles_update_own on public.profiles;
drop policy if exists profiles_update_own_or_admin on public.profiles;
create policy profiles_update_own_or_admin on public.profiles
  for update to authenticated
  using (id = (select auth.uid()) or public.is_admin())
  with check (id = (select auth.uid()) or public.is_admin());

-- updated_at trigger (function created by the universities migration; recreate
-- defensively so this migration is self-contained).
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $function$
begin
  new.updated_at = now();
  return new;
end;
$function$;

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

commit;
