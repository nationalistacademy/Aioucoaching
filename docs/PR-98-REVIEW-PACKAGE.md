# PR #98 — Independent review package

_Prepared: 2026-12-21. Code under review: branch `freebuff/6394f48cdc5836a2ade817d8`, code commit `3bf1224`; base `origin/main` at `141ce40`. PR: https://github.com/nationalistacademy/Aioucoaching/pull/98_

## 0. Status and boundary

- PR #98: **open, not merged**.
- Both migrations (`20261220000000_documents.sql`, `20261221000000_audit_before_snapshot_fix.sql`): **prepared, unapplied** to staging or the live `cms` Supabase project (`rumigitmputjpemgwpza`).
- Staging, production, live Supabase, Blogger and Vercel: **unchanged**; no deployment.
- Local-only result: **72/72** documents harness checks pass, plus **8/8** supplementary audit-function review checks. This is local throwaway PostgreSQL evidence, **not** live CMS security verification.
- All local databases are created and deleted by the scripts (`/tmp` throwaway PostgreSQL 16.2 clusters). No real student data is used.

## 1. Files in this review slice

| File | Purpose |
|---|---|
| `cms/supabase/migrations/20261220000000_documents.sql` | New `public.documents` table, constraints, 3 RLS policies, 3 triggers, `private.fn_documents_before_write()`, grants, audit and rollback notes. |
| `cms/supabase/migrations/20261221000000_audit_before_snapshot_fix.sql` | Replaces shared `private.fn_audit_row()` so UPDATE audit rows keep the old row in `before` and the new row in `after`. |
| `cms/supabase/tests/documents_rls.sh` | Throwaway harness: applies migrations, runs seven-role RLS, Publish/Archive audit, re-apply and rollback checks (72 checks). |
| `cms/supabase/tests/documents_rollback.sql` | Drops only documents objects (table cascade + documents trigger function). |
| `cms/supabase/tests/documents_rls_evidence.md` | Earlier evidence record with full output at the time it was written; this package supersedes it with the current 72-check output. |
| `cms/supabase/tests/audit_function_review.sh` | Supplementary throwaway review of the shared audit function across all migrations (8 checks). |
| `cms/DOCUMENTS-RETENTION.md` | DELETE rule, archival workflow, audit notes, storage gap, pending decisions. |

No application code, UI, workflow or other repository structure is changed in this slice.

## 2. Both migration diffs

Both migrations are new files against `origin/main` (`141ce40`). Reproduce with:

```bash
git diff origin/main -- cms/supabase/migrations/20261220000000_documents.sql cms/supabase/migrations/20261221000000_audit_before_snapshot_fix.sql
```

```diff
diff --git a/cms/supabase/migrations/20261220000000_documents.sql b/cms/supabase/migrations/20261220000000_documents.sql
new file mode 100644
index 0000000..891af4c
--- /dev/null
+++ b/cms/supabase/migrations/20261220000000_documents.sql
@@ -0,0 +1,204 @@
+-- ============================================================================
+-- Coaching Management System (CMS) — Part F step 8: documents & resources
+--
+-- Target: the separate Supabase project created for the coaching ERP
+-- ("cms", ref rumigitmputjpemgwpza). NEVER apply this to the AIOU Coaching LMS
+-- project, whose migrations live in /supabase/migrations.
+--
+-- Status: prepared, NOT applied to the live project. Verified on a throwaway
+-- local PostgreSQL 16.2 cluster emulating Supabase roles with
+-- `bash cms/supabase/tests/documents_rls.sh`: 72/72 checks passed (includes
+-- 20261221000000_audit_before_snapshot_fix.sql, which fixes the shared UPDATE
+-- before-snapshot; publish/archive stay action='update' with correct before/after
+-- statuses). Evidence: cms/supabase/tests/documents_rls_evidence.md. Archive vs
+-- delete workflow: cms/DOCUMENTS-RETENTION.md - owner sign-off on permanent
+-- DELETE and retention periods is pending.
+--
+-- Creates public.documents:
+--   - course notes, past papers, syllabi, forms, policies and other resources
+--   - metadata only; file bytes stay in private storage or an HTTPS link
+--   - RLS in the same file: staff read all, students/parents read published
+--     resources with visibility students/public, authors read their uploads;
+--     only admin/principal/coordinator/teacher may insert/update; no DELETE.
+--   - append-only audit via private.fn_audit_row()
+--
+-- Safe to re-run: table uses if not exists, functions create or replace,
+-- indexes if not exists, policies and triggers dropped and recreated.
+-- Nothing here drops or truncates data.
+-- ============================================================================
+
+begin;
+
+create table if not exists public.documents (
+  id             uuid primary key default gen_random_uuid(),
+  title          text not null,
+  description    text,
+  category       text not null default 'notes',
+  course_code    text,
+  programme      text,
+  storage_path   text,
+  external_url   text,
+  visibility     text not null default 'students',
+  status         text not null default 'draft',
+  uploaded_by    uuid references public.people (id) on delete set null,
+  published_at   timestamptz,
+  created_at     timestamptz not null default now(),
+  updated_at     timestamptz not null default now(),
+  constraint documents_title_check check (length(btrim(title)) between 3 and 160),
+  constraint documents_description_check check (
+    description is null or length(description) <= 2000
+  ),
+  constraint documents_category_check check (
+    category in ('notes', 'assignment', 'syllabus', 'past_paper', 'timetable', 'form', 'policy', 'other')
+  ),
+  constraint documents_course_code_check check (
+    course_code is null or length(btrim(course_code)) between 2 and 20
+  ),
+  constraint documents_programme_check check (
+    programme is null or length(btrim(programme)) between 2 and 120
+  ),
+  constraint documents_storage_path_check check (
+    storage_path is null or length(btrim(storage_path)) between 3 and 400
+  ),
+  constraint documents_external_url_check check (
+    external_url is null or (external_url ~ '^https://' and length(external_url) <= 600)
+  ),
+  constraint documents_location_required_check check (
+    storage_path is not null or external_url is not null
+  ),
+  constraint documents_visibility_check check (
+    visibility in ('staff', 'students', 'public')
+  ),
+  constraint documents_status_check check (
+    status in ('draft', 'published', 'archived')
+  )
+);
+
+comment on table public.documents is
+  'Course and coaching resource metadata. File bytes stay in private storage; external_url must be HTTPS.';
+comment on column public.documents.visibility is
+  'staff = staff only; students = signed-in students/parents; public = any signed-in user.';
+comment on column public.documents.storage_path is
+  'Private storage object path such as course-resources/1423/notes.pdf. Never a public URL.';
+
+create index if not exists documents_status_visibility_idx
+  on public.documents (status, visibility);
+create index if not exists documents_category_idx
+  on public.documents (category);
+create index if not exists documents_course_code_idx
+  on public.documents (course_code) where course_code is not null;
+create index if not exists documents_uploaded_by_idx
+  on public.documents (uploaded_by) where uploaded_by is not null;
+
+-- Stamp published_at when a resource first moves to published, and never let
+-- a client forge updated_at.
+create or replace function private.fn_documents_before_write()
+returns trigger
+language plpgsql
+security definer
+set search_path = ''
+as $fn$
+begin
+  if new.status = 'published' and new.published_at is null then
+    new.published_at = now();
+  end if;
+  if tg_op = 'UPDATE' and new.uploaded_by is distinct from old.uploaded_by then
+    raise exception 'uploaded_by cannot be changed'
+      using errcode = '42501';
+  end if;
+  return new;
+end;
+$fn$;
+
+revoke all on function private.fn_documents_before_write() from public, anon, authenticated;
+
+drop trigger if exists documents_set_updated_at on public.documents;
+create trigger documents_set_updated_at
+  before update on public.documents
+  for each row execute function private.set_updated_at();
+
+drop trigger if exists documents_before_write on public.documents;
+create trigger documents_before_write
+  before insert or update on public.documents
+  for each row execute function private.fn_documents_before_write();
+
+drop trigger if exists documents_audit on public.documents;
+create trigger documents_audit
+  after insert or update or delete on public.documents
+  for each row execute function private.fn_audit_row();
+
+alter table public.documents enable row level security;
+
+revoke all on table public.documents from anon, authenticated;
+grant select, insert, update on table public.documents to authenticated;
+
+-- Read: staff see every resource; students/parents see published student or
+-- public resources; an uploader always sees their own row. No anon access.
+drop policy if exists documents_select on public.documents;
+create policy documents_select on public.documents
+  for select to authenticated
+  using (
+    (select private.is_any_role(
+      array['admin', 'principal', 'vice_principal', 'coordinator', 'teacher', 'accountant', 'receptionist']::text[]
+    ))
+    or uploaded_by = (select private.current_person_id())
+    or (
+      status = 'published'
+      and visibility in ('students', 'public')
+      and (select private.has_role('student') or private.has_role('parent'))
+    )
+  );
+
+-- Write: admin/principal/coordinator/teacher only. Drafts are allowed, but a
+-- teacher may not publish a resource directly (publishing requires
+-- admin/principal), mirroring the academic approval rule.
+drop policy if exists documents_insert on public.documents;
+create policy documents_insert on public.documents
+  for insert to authenticated
+  with check (
+    (select private.is_any_role(array['coordinator', 'teacher']::text[]))
+    and status <> 'published'
+    or (select private.is_any_role(array['admin', 'principal']::text[]))
+  );
+
+drop policy if exists documents_update on public.documents;
+create policy documents_update on public.documents
+  for update to authenticated
+  using (
+    (select private.is_any_role(array['admin', 'principal']::text[]))
+    or (
+      (select private.is_any_role(array['coordinator', 'teacher']::text[]))
+      and status <> 'published'
+    )
+  )
+  with check (
+    (select private.is_any_role(array['admin', 'principal']::text[]))
+    or (
+      (select private.is_any_role(array['coordinator', 'teacher']::text[]))
+      and status <> 'published'
+    )
+  );
+
+-- No DELETE grant and no DELETE policy: resources are archived, not deleted.
+
+commit;
+
+-- ---------------------------------------------------------------------------
+-- Negative RLS checks (automated in cms/supabase/tests/documents_rls.sh)
+-- ---------------------------------------------------------------------------
+-- 1. anon SELECT / INSERT / UPDATE on public.documents fails.
+-- 2. student sees published visibility=students|public rows; a draft, an
+--    archived row and a visibility=staff row are invisible.
+-- 3. parent has the same read scope as student.
+-- 4. teacher inserts a draft: allowed; teacher inserts status=published:
+--    refused. Teacher updates a published row: refused.
+-- 5. admin inserts and publishes: allowed; audit_log gets an insert row.
+-- 6. DELETE as admin fails (no grant and no policy).
+-- 7. uploaded_by cannot be changed by an update.
+--
+-- Rollback (only on an approved database, after exporting needed rows):
+--   cms/supabase/tests/documents_rollback.sql
+--   begin;
+--   drop table if exists public.documents cascade;
+--   drop function if exists private.fn_documents_before_write();
+--   commit;
diff --git a/cms/supabase/migrations/20261221000000_audit_before_snapshot_fix.sql b/cms/supabase/migrations/20261221000000_audit_before_snapshot_fix.sql
new file mode 100644
index 0000000..9f82798
--- /dev/null
+++ b/cms/supabase/migrations/20261221000000_audit_before_snapshot_fix.sql
@@ -0,0 +1,86 @@
+-- ============================================================================
+-- Coaching Management System (CMS) — shared audit fix: UPDATE before-snapshot
+--
+-- Target: the separate Supabase project created for the coaching ERP
+-- ("cms", ref rumigitmputjpemgwpza). NEVER apply this to the AIOU Coaching LMS
+-- project, whose migrations live in /supabase/migrations.
+--
+-- Status: prepared, NOT applied to the live project. Verified on a throwaway
+-- local PostgreSQL 16.2 cluster with cms/supabase/tests/documents_rls.sh
+-- (72/72 checks passed). Apply only after owner approval of this specific step.
+--
+-- Defect fixed:
+--   Migration 2's private.fn_audit_row() built one snapshot from the NEW row
+--   and wrote it to both `before` and `after` for UPDATE. The previous values
+--   were lost on every audited table.
+--
+-- Behaviour after this migration:
+--   INSERT -> before = null,             after = new row
+--   UPDATE -> before = old row,          after = new row
+--   DELETE -> before = old row,          after = null
+--   Secret-like keys are removed from both snapshots as before.
+--
+-- Scope: replaces only private.fn_audit_row(). Triggers, grants, audit_log
+-- rows, action labels and the audit_log constraints are unchanged. Publish,
+-- archive and re-publish stay recorded as action = 'update' with the status
+-- change visible in before/after.
+--
+-- Safe to re-run: create or replace keeps the same function identity, so
+-- existing audit triggers keep working and no rows or objects are dropped.
+-- Rollback: re-apply the function definition from
+-- 20261129130000_identity_and_access.sql (restores the previous buggy
+-- behaviour; not recommended). No table data is removed by this migration.
+-- ============================================================================
+
+begin;
+
+create or replace function private.fn_audit_row()
+returns trigger
+language plpgsql
+security definer
+set search_path = ''
+as $fn$
+declare
+  v_secret_keys text[] := array[
+    'password', 'password_hash', 'token', 'secret', 'api_key',
+    'qr_token', 'cnic', 'cnic_image_path', 'refresh_token'
+  ];
+  v_before jsonb;
+  v_after jsonb;
+  v_entity_id uuid;
+begin
+  if tg_op in ('UPDATE', 'DELETE') then
+    v_before := to_jsonb(old) - v_secret_keys;
+  end if;
+  if tg_op in ('INSERT', 'UPDATE') then
+    v_after := to_jsonb(new) - v_secret_keys;
+  end if;
+
+  v_entity_id := nullif(coalesce(v_after, v_before) ->> 'id', '')::uuid;
+
+  insert into public.audit_log (actor_person_id, action, entity_type, entity_id, before, after)
+  values (
+    private.current_person_id(),
+    case tg_op when 'INSERT' then 'insert' when 'UPDATE' then 'update' else 'delete' end,
+    tg_table_name,
+    v_entity_id,
+    v_before,
+    v_after
+  );
+
+  return case when tg_op = 'DELETE' then old else new end;
+end;
+$fn$;
+
+revoke all on function private.fn_audit_row() from public, anon, authenticated;
+
+commit;
+
+-- ---------------------------------------------------------------------------
+-- Verification (automated in cms/supabase/tests/documents_rls.sh):
+--   - publish/archive/re-publish audit rows keep before = previous status
+--   - creation audit rows keep before = null, after = new row
+--   - UPDATE on other audited tables (public.people) records old and new rows
+--   - re-applying this migration is clean and adds no audit rows
+--   - rollback of the documents migration and re-apply still work
+-- ---------------------------------------------------------------------------
```

## 3. Complete 72-test documents harness output

Command: `bash cms/supabase/tests/documents_rls.sh` (exit 0)

- Migrations applied: foundation, identity/access, academic structure, documents, audit before-snapshot fix.
- Result: **72 passed, 0 failed**.

```text
== PostgreSQL version ==
PostgreSQL 16.2
== Emulate Supabase roles and default grants ==
== Apply 20261129120000_foundation.sql ==
== Apply 20261129130000_identity_and_access.sql ==
== Apply 20261129140000_academic_structure.sql ==
== Apply 20261220000000_documents.sql ==
== Apply 20261221000000_audit_before_snapshot_fix.sql ==
== Seed test identities and documents (as superuser) ==
== Negative and role-scope RLS checks ==
PASS  1a anon SELECT documents refused => response: ERROR:  permission denied for table documents
PASS  1b anon INSERT documents refused => response: ERROR:  permission denied for table documents
PASS  1c anon cannot execute private helper => response: ERROR:  permission denied for schema private
PASS  1d anon UPDATE documents refused => response: ERROR:  permission denied for table documents
PASS  1e anon DELETE documents refused => response: ERROR:  permission denied for table documents
PASS  2 student sees only published students/public rows => response: Published for students|Published public
PASS  3 parent sees only published students/public rows => response: Published for students|Published public
PASS  4 staff (teacher) sees all resource rows => response: 6
PASS  4b principal sees all resource rows => response: 6
PASS  4c coordinator sees all resource rows => response: 6
PASS  5a teacher can insert a draft => response: draft
PASS  5b teacher cannot insert a published row => response: ERROR:  new row violates row-level security policy for table "documents"
PASS  5c teacher cannot update a published row (0 rows) => response: 0
PASS  5d teacher can update their own draft => response: 1
PASS  5e teacher cannot publish their draft by update => response: ERROR:  new row violates row-level security policy for table "documents"
PASS  5f another teacher can update the staff-wide draft => response: 1
PASS  5g coordinator can insert a draft => response: draft
PASS  5h coordinator cannot insert a published row => response: ERROR:  new row violates row-level security policy for table "documents"
PASS  5i coordinator cannot update a published row (0 rows) => response: 0
PASS  5j coordinator cannot publish a draft by update => response: ERROR:  new row violates row-level security policy for table "documents"
PASS  5k coordinator can update a draft => response: 1
PASS  6a admin can insert and publish (published_at auto-set) => response: published|true
PASS  6b admin can update any document => response: 1
PASS  6g principal can insert and publish (published_at auto-set) => response: published|true
PASS  6h principal can publish a draft by update => response: 1
PASS  6i principal can update a published document => response: 1
PASS  6j principal DELETE is refused (no grant) => response: ERROR:  permission denied for table documents
PASS  6c DELETE is refused (no grant) => response: ERROR:  permission denied for table documents
PASS  6d uploaded_by cannot be changed => response: ERROR:  uploaded_by cannot be changed
PASS  6e non-HTTPS external_url refused by CHECK => response: ERROR:  new row for relation "documents" violates check constraint "documents_external_url_check"
PASS  6f document without storage_path or external_url refused => response: ERROR:  new row for relation "documents" violates check constraint "documents_location_required_check"
PASS  7 admin document insert writes an audit_log row
PASS  7b student sees no audit rows => response: 0
PASS  8a student cannot update a published row (0 rows) => response: 0
PASS  8b parent cannot update a published row (0 rows) => response: 0
PASS  8c student cannot insert a document => response: ERROR:  new row violates row-level security policy for table "documents"
PASS  8d parent cannot insert a document => response: ERROR:  new row violates row-level security policy for table "documents"
PASS  8e student DELETE is refused (no grant) => response: ERROR:  permission denied for table documents
== Object checks ==
PASS  8 RLS enabled, force-RLS off => response: true|false
PASS  9 no anon grants on documents => response: 0
PASS  10 three RLS policies on documents => response: 3
PASS  11 three triggers on documents (updated_at, before_write, audit) => response: 3
== Idempotent re-apply on throwaway DB ==
PASS  12 documents migration re-applies cleanly
PASS  13 rows preserved after re-apply => response: 6
PASS  14 policy count unchanged after re-apply => response: 3
== Audit trail for create, publish, archive, re-publish and unauthorized attempts ==
PASS  7c1 teacher creates a workflow document => response: id a2916e6c-9050-435b-ab75-341ac869e4e6
PASS  7c2 create writes insert audit entry with actor, doc id, status and timestamp => response: insert|33333333-3333-3333-3333-333333333333|documents|a2916e6c-9050-435b-ab75-341ac869e4e6|draft|true
PASS  7d principal publishes the draft => response: published
PASS  7e publish writes audit entry (operation, actor, doc, draft->published, timestamp) => response: update|22222222-2222-2222-2222-222222222222|draft|published|true|true
PASS  7f principal archives the published document => response: archived
PASS  7g archive writes audit entry (operation, actor, doc, published->archived, timestamp) => response: update|22222222-2222-2222-2222-222222222222|published|archived|true
PASS  7h principal re-publishes the archived document => response: published
PASS  7i re-publish writes audit entry (operation, actor, doc, archived->published, timestamp) => response: update|22222222-2222-2222-2222-222222222222|archived|published|true
PASS  7j re-publish keeps the original published_at => response: 2026-12-21T00:29:07.793739+00:00
PASS  7k unauthorized student update changes 0 rows => response: 0
PASS  7l unauthorized teacher archive changes 0 rows => response: 0
PASS  7m unauthorized coordinator archive changes 0 rows => response: 0
PASS  7n unauthorized attempts add no audit rows => response: 4
PASS  7o unauthorized attempts leave the row unchanged => response: Audit workflow doc|published
== Audit fix migration idempotency and shared-table behaviour ==
PASS  13a audit fix migration re-applies cleanly
PASS  13b audit fix re-apply adds no audit rows => response: 18
PASS  13c admin updates another audited table (parent_student_links) => response: guardian
PASS  13d shared fix records old and new rows on parent_student_links => response: father|guardian|11111111-1111-1111-1111-111111111111
== Rollback on throwaway DB ==
PASS  15 rollback script runs cleanly
PASS  16 rollback drops public.documents => response: none
PASS  17 rollback drops private.fn_documents_before_write => response: 0
PASS  18 rollback removes documents policies => response: 0
PASS  19 earlier CMS table public.people remains after rollback => response: present
PASS  20 existing documents audit rows preserved after rollback => response: 10
PASS  20b workflow audit entries (create, publish, archive, re-publish) remain after rollback => response: 4
PASS  21 migration re-applies cleanly after rollback
PASS  22 policies restored after re-apply => response: 3

RESULT: 72 passed, 0 failed
```

Run-to-run note: the workflow document ID (checks 7c1/7c2) and the `published_at` timestamp (check 7j) are generated fresh on each run. All other lines are deterministic.

## 4. Cross-table regression evidence

### 4.1 All existing audit triggers

The new migration replaces only `private.fn_audit_row()` (same name, signature and security settings), so existing triggers keep pointing at the same function identity.

| # | Audited table | Trigger migration |
|---|---|---|
| 1 | `attendance_class_records` | `20261129150000_attendance.sql` |
| 2 | `documents` | `20261220000000_documents.sql` |
| 3 | `enrollments` | `20261129140000_academic_structure.sql` |
| 4 | `expenses` | `20261129180000_fees.sql` |
| 5 | `fee_structures` | `20261129180000_fees.sql` |
| 6 | `invoice_items` | `20261129180000_fees.sql` |
| 7 | `parent_student_links` | `20261129130000_identity_and_access.sql` |
| 8 | `payment_allocations` | `20261129180000_fees.sql` |
| 9 | `payment_reversals` | `20261129180000_fees.sql` |
| 10 | `payments` | `20261129180000_fees.sql` |
| 11 | `person_roles` | `20261129130000_identity_and_access.sql` |
| 12 | `setting_values` | `20261129170000_policy_settings.sql` |
| 13 | `student_invoices` | `20261129180000_fees.sql` |
| 14 | `student_profiles` | `20261129140000_academic_structure.sql` |

All 14 are AFTER INSERT/UPDATE/DELETE FOR EACH ROW triggers. `public.people` has no audit trigger (it has `updated_at`, self-update guard and DOB guard triggers only).

### 4.2 Supplementary audit-function review (8/8 passed)

Command: `bash cms/supabase/tests/audit_function_review.sh` (exit 0). It applies **all nine** migrations, then checks function properties, all 14 triggers, and INSERT/UPDATE/DELETE snapshots on an audited probe table. Secrets, tokens, password hashes and CNIC values are absent from both snapshots.

```text
== Migrations and audit triggers ==
PASS  A1 14 audit triggers use private.fn_audit_row() => response: 14
      tables: attendance_class_records, documents, enrollments, expenses, fee_structures, invoice_items, parent_student_links, payment_allocations, payment_reversals, payments, person_roles, setting_values, student_invoices, student_profiles
PASS  A2 all 14 audit triggers are AFTER INSERT/UPDATE/DELETE row triggers => response: 14
PASS  A3 function is security definer with fixed search_path => response: true|true
PASS  A4 anon and authenticated cannot execute fn_audit_row directly => response: false|false
== INSERT, UPDATE, DELETE, secret stripping and actor on an audited table ==
PASS  A5 INSERT: before null, after new row, actor admin, secrets stripped => response: insert|11111111-1111-1111-1111-111111111111|null|v1|true|false|false
PASS  A6 UPDATE: before old row, after new row, actor admin, secrets stripped => response: update|11111111-1111-1111-1111-111111111111|v1|v2|false|false|false
PASS  A7 DELETE: before old row, after null, actor admin, secrets stripped => response: delete|11111111-1111-1111-1111-111111111111|v2|null|false|true|false
== Unauthorized audit_log writes still refused ==
PASS  A8 authenticated DELETE on audit_log refused => response: permission denied

RESULT: 8 passed, 0 failed
```

Additional cross-table check in the 72-test harness (`parent_student_links`, real table): an Admin update records `before.relationship = father`, `after.relationship = guardian`, actor = Admin (checks 13c and 13d).

### 4.3 Existing audit consumers

| Location | Use | Impact of this fix |
|---|---|---|
| `cms/cms.js` line ~301 (dashboard activity) | Reads `action, entity_type, reason, created_at` only | None; columns and meaning unchanged. |
| `cms/cms.js` line ~387 (Super Admin audit table) | `select('*')`; shows the first 7 keys of the first row and renders each cell with `esc()`, which calls `String()`; no JSON parsing | None functionally. The stored UPDATE row now holds the old row in `before` instead of a copy of the new row. The table does not read that structure: `before` and `after` objects render as `[object Object]`, as they did before this fix. |
| `cms/web` portal | No `audit_log` query found | None. |

No consumer relies on `before = after`, and no consumer parses the snapshot structure.

## 5. Migration re-application and rollback evidence

| Check | Evidence |
|---|---|
| Documents migration re-apply | `PASS 12 documents migration re-applies cleanly`; `PASS 13 rows preserved after re-apply => 6`; `PASS 14 policy count unchanged after re-apply => 3` |
| Audit fix re-apply | `PASS 13a audit fix migration re-applies cleanly`; `PASS 13b audit fix re-apply adds no audit rows => 18` |
| Documents rollback script | Runs cleanly; drops `public.documents` (with its 3 policies and triggers) and `private.fn_documents_before_write()`; earlier `public.people` remains; existing `audit_log` rows preserved (10 before and after rollback, including the 4 workflow entries) |
| Re-apply after rollback | Documents migration re-applies cleanly and restores 3 policies |
| Audit fix rollback | Not a drop: restore the `private.fn_audit_row()` body from `20261129130000_identity_and_access.sql` (brings back the old buggy `before = new` behaviour; not recommended). No table data is removed by the audit fix. |

## 6. Known limitations and outstanding decisions

1. **Distinct audit action labels — enhancement only, not changed.** Publish, archive and re-publish are recorded as `action = 'update'` with correct `before`/`after` statuses. `audit_log_action_check` allows `publish` but not `archive`; adding distinct labels needs a separate approved change to the constraint and writer.
2. **Storage security — not implemented.** `storage_path` is metadata only. No private Storage bucket and no `storage.objects` policy exist in the repository. Do not upload private documents through `storage_path` until bucket ownership, access policies, authenticated downloads and authorization are designed and approved. HTTPS `external_url` is a separate workflow.
3. **DELETE restriction — owner sign-off pending.** No DELETE grant or policy for any client role (including Admin and Principal). Archiving is the workflow. Confirm this rule before applying.
4. **Retention periods — owner sign-off pending.** No purge job and no file-bytes cleanup exist. Archived metadata stays; retention periods are not set.
5. **Shared function impact.** The audit fix changes UPDATE audit snapshots for all 14 audited tables. Secrets/tokens listed in the function are still removed. No other behaviour (grants, triggers, action values, table data) changes.
6. **Local evidence only.** 72/72 and 8/8 run on throwaway PostgreSQL 16.2 with emulated Supabase roles (`anon`, `authenticated`, `service_role`) and seeded test identities. No live CMS staff accounts, no staging database, no Supabase Auth end-to-end flow, no live RLS verification.
7. **Unapplied.** Applying the audit fix to a database where other migrations are live changes audit behaviour for every audited table. Plan staging verification with real accounts before any production apply.
8. **Pending review actions.** Independent PR diff review, owner DELETE/retention decisions, separate storage security proposal, staging authorization.

## 7. Reviewer checklist

- [ ] Read the two migration diffs in section 2.
- [ ] Confirm the 72-test output and 8 supplementary audit checks match the reviewed commit.
- [ ] Confirm rollback scope (documents only) and audit-fix rollback note.
- [ ] Confirm consumer compatibility (section 4.3).
- [ ] Record owner decisions on DELETE restriction and retention periods.
- [ ] Approve or reject a separate storage security design.
- [ ] Authorize staging execution separately; keep PR #98 open until review and staging verification complete.
