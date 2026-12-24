# Documents migration RLS and audit evidence (throwaway local database)

_Recorded: 2026-12-20 (Asia/Karachi 2026-12-21)._

## Scope

- Database: throwaway local PostgreSQL 16.2 cluster started and deleted by `cms/supabase/tests/documents_rls.sh`.
- Migrations applied: `20261129120000_foundation.sql`, `20261129130000_identity_and_access.sql`, `20261129140000_academic_structure.sql`, `20261220000000_documents.sql`, `20261221000000_audit_before_snapshot_fix.sql`.
- Supabase stand-ins: `anon`, `authenticated` and `service_role` roles, default `public` table/function grants to `anon` and `authenticated`, and `auth.uid()` reading `request.jwt.claim.sub`.
- No connection to the live CMS project (`rumigitmputjpemgwpza`), no staging database, no production data and no real student records.
- Command: `bash cms/supabase/tests/documents_rls.sh`
- Result: **72 passed, 0 failed** (exit 0).

## Seven-role coverage (all passed)

| Role | Expected scope | Result |
|---|---|---|
| Anonymous | No access to the table or `private` helpers | SELECT, INSERT, UPDATE, DELETE and private helper all refused with permission denied |
| Student | Sees only published `students`/`public` rows | Sees 2 of 6 rows; INSERT refused; UPDATE of a published row changes 0 rows; DELETE refused |
| Parent | Sees only published `students`/`public` rows | Sees 2 of 6 rows; INSERT refused; UPDATE of a published row changes 0 rows |
| Teacher | Reads all; inserts/updates drafts only | INSERT draft allowed; INSERT published refused; UPDATE published row changes 0 rows; publish-by-update refused; draft edit allowed |
| Coordinator | Reads all; inserts/updates drafts only | INSERT draft allowed; INSERT published refused; UPDATE published row changes 0 rows; publish-by-update refused; draft edit allowed |
| Principal | Reads all; inserts and publishes; updates any row | INSERT published allowed (`published_at` set); publish draft allowed; UPDATE published row allowed; DELETE refused |
| Admin | Reads all; inserts and publishes; updates any row | INSERT published allowed (`published_at` set); UPDATE any row allowed; DELETE refused; `uploaded_by` change refused; audit row written |

Also verified: non-HTTPS `external_url` and missing location are rejected by CHECK constraints; students cannot read `audit_log`; RLS is enabled with force-RLS off; `anon` has no grants; 3 policies and 3 triggers exist; a second apply succeeds and keeps rows and policy count.

## Publish / Archive / Re-publish audit tests (all passed)

Workflow tested: Teacher creates a draft, then Principal publishes, archives and re-publishes it. Each step runs as the named signed-in role in its own committed transaction; audit rows are then read directly.

| Operation | Expected evidence | Actual result |
|---|---|---|
| Document creation | `insert` audit row; actor = Teacher; document ID; timestamp; `status = draft` | **PASS**: `insert|3333…|documents|<doc id>|draft|true` |
| Publish | Update audit row; actor = Principal; document ID; timestamp; before `draft`, after `published`; `published_at` set | **PASS**: `update|2222…|documents|<doc id>|draft|published|true|true` |
| Archive | Update audit row; actor = Principal; document ID; timestamp; before `published`, after `archived` | **PASS**: `update|2222…|documents|<doc id>|published|archived|true` |
| Re-publish | Update audit row; actor = Principal; document ID; timestamp; before `archived`, after `published`; original `published_at` kept | **PASS**: `update|2222…|documents|<doc id>|archived|published|true`; original `published_at` preserved |
| Unauthorized update | 0 rows changed; no new audit rows; row unchanged | **PASS**: student, teacher and coordinator attempts changed 0 rows; audit count stayed 4; row title/status unchanged |
| Rollback | Existing audit records preserved | **PASS**: 10 existing `documents` audit rows before and after rollback; the 4 workflow entries (create, publish, archive, re-publish) remain |

### Fix applied — UPDATE audit `before` snapshot

- New unapplied migration `cms/supabase/migrations/20261221000000_audit_before_snapshot_fix.sql` replaces `private.fn_audit_row()` so INSERT records `before = null`, UPDATE records `before = old row` and `after = new row`, and DELETE records `before = old row`, `after = null`. Secret-like keys are still removed from both snapshots.
- Verified across tables: a `parent_student_links` update records before `father`, after `guardian`, with the Admin as actor.
- Re-applying the fix migration is clean and adds no audit rows. Rollback of the documents migration and re-apply still work.
- Status: **prepared, not applied** to staging or live. Applying it changes audit behaviour for every audited table, so it needs its own approval step.

### Remaining note — operation labels

- `private.fn_audit_row()` still writes only `insert`, `update` or `delete`. Publish, archive and re-publish are recorded as `action = 'update'` with the correct old and new status in `before`/`after`.
- `audit_log_action_check` allows `publish` but does not include `archive`. Distinct operation labels are not part of this fix; they need a separate approved change to the constraint and writer.

## Rollback verification (throwaway database)

`cms/supabase/tests/documents_rollback.sql` runs after the audit workflow and removes only the documents objects:

- `public.documents` dropped, its 3 policies removed, `private.fn_documents_before_write()` dropped.
- Earlier CMS table `public.people` and existing `audit_log` rows remain.
- The migration re-applies cleanly after rollback and restores 3 policies.
- Rollback removes document metadata; export any rows needed before using it on an approved database.
- Rollback of the audit fix means restoring the function definition from `20261129130000_identity_and_access.sql` (restores the previous buggy behaviour; not recommended).

## DELETE and retention review

- Permanent DELETE is refused for every client role, including Admin and Principal, by design (no DELETE grant and no DELETE policy). See `cms/DOCUMENTS-RETENTION.md`.
- Archival workflow: draft → published → archived (Admin/Principal publish and archive; Teacher/Coordinator draft edits and draft archive). Archived rows stay in the table and audit trail.
- **Owner sign-off still needed** on the permanent DELETE rule and on retention periods. No purge job exists and no file-bytes cleanup exists.

## Storage access (not implemented)

- The migration stores and checks `storage_path` metadata only. No private Storage bucket and no `storage.objects` policy exist in the repository, so file download authorization is not designed or verified. Do not upload private documents through `storage_path` until a separate storage security design is approved.

## Still pending (not claimed by this evidence)

- Live CMS project migration: **not applied** (documents nor audit fix).
- Staging database migration and role tests with real Supabase Auth accounts: **not run**; needs explicit approval for staging access and execution.
- Production: untouched.
- PR #98: open, not merged.

## Actual harness output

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
PASS  7c1 teacher creates a workflow document => response: id bcd76642-4ec3-4fa3-bbbf-e86ed675a9e7
PASS  7c2 create writes insert audit entry with actor, doc id, status and timestamp => response: insert|33333333-3333-3333-3333-333333333333|documents|bcd76642-4ec3-4fa3-bbbf-e86ed675a9e7|draft|true
PASS  7d principal publishes the draft => response: published
PASS  7e publish writes audit entry (operation, actor, doc, draft->published, timestamp) => response: update|22222222-2222-2222-2222-222222222222|draft|published|true|true
PASS  7f principal archives the published document => response: archived
PASS  7g archive writes audit entry (operation, actor, doc, published->archived, timestamp) => response: update|22222222-2222-2222-2222-222222222222|published|archived|true
PASS  7h principal re-publishes the archived document => response: published
PASS  7i re-publish writes audit entry (operation, actor, doc, archived->published, timestamp) => response: update|22222222-2222-2222-2222-222222222222|archived|published|true
PASS  7j re-publish keeps the original published_at => response: 2026-12-21T00:14:45.222248+00:00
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
