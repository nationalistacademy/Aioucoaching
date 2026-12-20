# Documents migration RLS evidence (throwaway local database)

_Recorded: 2026-12-20 (Asia/Karachi 2026-12-21)._

## Scope

- Database: throwaway local PostgreSQL 16.2 cluster started and deleted by `cms/supabase/tests/documents_rls.sh`.
- Migrations applied: `20261129120000_foundation.sql`, `20261129130000_identity_and_access.sql`, `20261129140000_academic_structure.sql`, `20261220000000_documents.sql`.
- Supabase stand-ins: `anon`, `authenticated` and `service_role` roles, default `public` table/function grants to `anon` and `authenticated`, and `auth.uid()` reading `request.jwt.claim.sub`.
- No connection to the live CMS project (`rumigitmputjpemgwpza`), no staging database, no production data and no real student records.
- Command: `bash cms/supabase/tests/documents_rls.sh`
- Result: **45 passed, 0 failed** (exit 0).

## Seven-role coverage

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

## Still pending (not claimed by this evidence)

- Live CMS project migration: **not applied**.
- Staging database migration and role tests with real Supabase Auth accounts: **not run**; needs explicit approval for staging access and execution.
- Production: untouched.

## Actual harness output

```text
== PostgreSQL version ==
PostgreSQL 16.2
== Emulate Supabase roles and default grants ==
== Apply 20261129120000_foundation.sql ==
== Apply 20261129130000_identity_and_access.sql ==
== Apply 20261129140000_academic_structure.sql ==
== Apply 20261220000000_documents.sql ==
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

RESULT: 45 passed, 0 failed
```
