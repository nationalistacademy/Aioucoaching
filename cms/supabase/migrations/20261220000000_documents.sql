-- ============================================================================
-- Coaching Management System (CMS) — Part F step 8: documents & resources
--
-- Target: the separate Supabase project created for the coaching ERP
-- ("cms", ref rumigitmputjpemgwpza). NEVER apply this to the AIOU Coaching LMS
-- project, whose migrations live in /supabase/migrations.
--
-- Status: prepared, NOT applied to the live project. Verified on a throwaway
-- local PostgreSQL 16.2 cluster emulating Supabase roles with
-- `bash cms/supabase/tests/documents_rls.sh`: 65 of 68 checks passed; 3 audit
-- checks fail on the shared private.fn_audit_row() UPDATE before-snapshot and on
-- missing publish/archive action labels (see evidence). Evidence:
-- cms/supabase/tests/documents_rls_evidence.md. Archive vs delete workflow:
-- cms/DOCUMENTS-RETENTION.md - owner sign-off on permanent DELETE is pending.
-- Do not apply until the audit blockers are resolved and approved.
--
-- Creates public.documents:
--   - course notes, past papers, syllabi, forms, policies and other resources
--   - metadata only; file bytes stay in private storage or an HTTPS link
--   - RLS in the same file: staff read all, students/parents read published
--     resources with visibility students/public, authors read their uploads;
--     only admin/principal/coordinator/teacher may insert/update; no DELETE.
--   - append-only audit via private.fn_audit_row()
--
-- Safe to re-run: table uses if not exists, functions create or replace,
-- indexes if not exists, policies and triggers dropped and recreated.
-- Nothing here drops or truncates data.
-- ============================================================================

begin;

create table if not exists public.documents (
  id             uuid primary key default gen_random_uuid(),
  title          text not null,
  description    text,
  category       text not null default 'notes',
  course_code    text,
  programme      text,
  storage_path   text,
  external_url   text,
  visibility     text not null default 'students',
  status         text not null default 'draft',
  uploaded_by    uuid references public.people (id) on delete set null,
  published_at   timestamptz,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  constraint documents_title_check check (length(btrim(title)) between 3 and 160),
  constraint documents_description_check check (
    description is null or length(description) <= 2000
  ),
  constraint documents_category_check check (
    category in ('notes', 'assignment', 'syllabus', 'past_paper', 'timetable', 'form', 'policy', 'other')
  ),
  constraint documents_course_code_check check (
    course_code is null or length(btrim(course_code)) between 2 and 20
  ),
  constraint documents_programme_check check (
    programme is null or length(btrim(programme)) between 2 and 120
  ),
  constraint documents_storage_path_check check (
    storage_path is null or length(btrim(storage_path)) between 3 and 400
  ),
  constraint documents_external_url_check check (
    external_url is null or (external_url ~ '^https://' and length(external_url) <= 600)
  ),
  constraint documents_location_required_check check (
    storage_path is not null or external_url is not null
  ),
  constraint documents_visibility_check check (
    visibility in ('staff', 'students', 'public')
  ),
  constraint documents_status_check check (
    status in ('draft', 'published', 'archived')
  )
);

comment on table public.documents is
  'Course and coaching resource metadata. File bytes stay in private storage; external_url must be HTTPS.';
comment on column public.documents.visibility is
  'staff = staff only; students = signed-in students/parents; public = any signed-in user.';
comment on column public.documents.storage_path is
  'Private storage object path such as course-resources/1423/notes.pdf. Never a public URL.';

create index if not exists documents_status_visibility_idx
  on public.documents (status, visibility);
create index if not exists documents_category_idx
  on public.documents (category);
create index if not exists documents_course_code_idx
  on public.documents (course_code) where course_code is not null;
create index if not exists documents_uploaded_by_idx
  on public.documents (uploaded_by) where uploaded_by is not null;

-- Stamp published_at when a resource first moves to published, and never let
-- a client forge updated_at.
create or replace function private.fn_documents_before_write()
returns trigger
language plpgsql
security definer
set search_path = ''
as $fn$
begin
  if new.status = 'published' and new.published_at is null then
    new.published_at = now();
  end if;
  if tg_op = 'UPDATE' and new.uploaded_by is distinct from old.uploaded_by then
    raise exception 'uploaded_by cannot be changed'
      using errcode = '42501';
  end if;
  return new;
end;
$fn$;

revoke all on function private.fn_documents_before_write() from public, anon, authenticated;

drop trigger if exists documents_set_updated_at on public.documents;
create trigger documents_set_updated_at
  before update on public.documents
  for each row execute function private.set_updated_at();

drop trigger if exists documents_before_write on public.documents;
create trigger documents_before_write
  before insert or update on public.documents
  for each row execute function private.fn_documents_before_write();

drop trigger if exists documents_audit on public.documents;
create trigger documents_audit
  after insert or update or delete on public.documents
  for each row execute function private.fn_audit_row();

alter table public.documents enable row level security;

revoke all on table public.documents from anon, authenticated;
grant select, insert, update on table public.documents to authenticated;

-- Read: staff see every resource; students/parents see published student or
-- public resources; an uploader always sees their own row. No anon access.
drop policy if exists documents_select on public.documents;
create policy documents_select on public.documents
  for select to authenticated
  using (
    (select private.is_any_role(
      array['admin', 'principal', 'vice_principal', 'coordinator', 'teacher', 'accountant', 'receptionist']::text[]
    ))
    or uploaded_by = (select private.current_person_id())
    or (
      status = 'published'
      and visibility in ('students', 'public')
      and (select private.has_role('student') or private.has_role('parent'))
    )
  );

-- Write: admin/principal/coordinator/teacher only. Drafts are allowed, but a
-- teacher may not publish a resource directly (publishing requires
-- admin/principal), mirroring the academic approval rule.
drop policy if exists documents_insert on public.documents;
create policy documents_insert on public.documents
  for insert to authenticated
  with check (
    (select private.is_any_role(array['coordinator', 'teacher']::text[]))
    and status <> 'published'
    or (select private.is_any_role(array['admin', 'principal']::text[]))
  );

drop policy if exists documents_update on public.documents;
create policy documents_update on public.documents
  for update to authenticated
  using (
    (select private.is_any_role(array['admin', 'principal']::text[]))
    or (
      (select private.is_any_role(array['coordinator', 'teacher']::text[]))
      and status <> 'published'
    )
  )
  with check (
    (select private.is_any_role(array['admin', 'principal']::text[]))
    or (
      (select private.is_any_role(array['coordinator', 'teacher']::text[]))
      and status <> 'published'
    )
  );

-- No DELETE grant and no DELETE policy: resources are archived, not deleted.

commit;

-- ---------------------------------------------------------------------------
-- Negative RLS checks (automated in cms/supabase/tests/documents_rls.sh)
-- ---------------------------------------------------------------------------
-- 1. anon SELECT / INSERT / UPDATE on public.documents fails.
-- 2. student sees published visibility=students|public rows; a draft, an
--    archived row and a visibility=staff row are invisible.
-- 3. parent has the same read scope as student.
-- 4. teacher inserts a draft: allowed; teacher inserts status=published:
--    refused. Teacher updates a published row: refused.
-- 5. admin inserts and publishes: allowed; audit_log gets an insert row.
-- 6. DELETE as admin fails (no grant and no policy).
-- 7. uploaded_by cannot be changed by an update.
--
-- Rollback (only on an approved database, after exporting needed rows):
--   cms/supabase/tests/documents_rollback.sql
--   begin;
--   drop table if exists public.documents cascade;
--   drop function if exists private.fn_documents_before_write();
--   commit;
