# Phase 1 — Security and Test Plan

**Status:** isolated local CI harness added; hosted staging and real-account tests remain pending.

## 1. Research findings from the connected LMS project

Read-only inspection of the connected LMS Supabase project found these pre-existing items:

1. Existing `public.courses` and `public.tutor_directory` have broader-than-needed grants for `anon` and `authenticated`, including `TRUNCATE`, `TRIGGER` and `REFERENCES`. RLS does not govern `TRUNCATE`. The ordinary PostgREST browser API does not expose arbitrary SQL/DDL, so this metadata finding does not establish a direct remote truncate exploit. Do not change these grants as part of the academy schema migration. First inventory existing admin/CMS writes and policies, then prepare a separate least-privilege migration with regression tests.

2. Supabase Security Advisor reports:
   - A signed-in-callable `SECURITY DEFINER` function: `public.admin_update_student_details(p_student_id uuid, p_updates jsonb)`.
   - Three functions in the `college` schema with mutable search paths: `deny_audit_mutation`, `lock_published_marks`, and `touch_updated_at`.
   - Leaked-password protection disabled.

4. Supabase Performance Advisor reports pre-existing findings across the LMS project: 20 tables/actions with multiple permissive SELECT/UPDATE policies, 36 unindexed foreign keys and 23 unused indexes. These are broad project-wide observations, not all confirmed defects. The academy draft adds indexes for its foreign-key columns; do not mass-drop existing indexes or merge policies without query-plan and access-regression review.
   
   These are pre-existing project findings, not introduced by this academy work. Review each function's intended caller and exact EXECUTE grants before changing anything. References:
   - https://supabase.com/docs/guides/database/database-linter?lint=0029_authenticated_security_definer_function_executable
   - https://supabase.com/docs/guides/database/database-linter?lint=0011_function_search_path_mutable
   - https://supabase.com/docs/guides/auth/password-security

3. The connected LMS project currently has only its default branch listed, with branch status `MIGRATIONS_FAILED`. Creating a hosted development branch requires explicit cost confirmation. No branch was created and no branch cost was incurred.

## 2. Isolated local database CI

The new GitHub Actions workflow `.github/workflows/lms-academy-db-tests.yml`:
- Creates a temporary Supabase project under the GitHub runner's temporary directory.
- Uses `supabase migration new` to generate a disposable migration filename.
- Copies only the academy schema proposal into that temporary migration.
- Starts a local Supabase stack and runs pgTAP tests.
- Stops the temporary stack after the job.
- Does not link to or connect to the hosted LMS or CMS projects.

This is a local ephemeral database test, not a hosted staging test. The workflow's first run must pass before claiming the SQL has been validated.

## 3. Database allow/deny coverage

The pgTAP suite checks:

| Identity | Operation | Expected |
|---|---|---|
| Anonymous | Read published offering | Allowed |
| Anonymous | Read draft/archived offering | No rows |
| Anonymous | Insert offering | Denied by grants |
| Student A | Read published offering | Allowed |
| Student A | Read draft offering | No rows |
| Student A | Submit own pending request for open offering | Allowed |
| Student A | Submit request using Student B's ID | Denied |
| Student A | Submit request with accepted status | Denied |
| Student A | Duplicate request for same offering | Unique constraint rejects |
| Student A | Read Student B's request | No rows |
| Student A | Approve own request | No rows |
| Student B | Read Student A's request | No rows |
| Admin | Create draft/published offering | Allowed |
| Admin | Read all offerings and requests | Allowed |
| Admin | Accept a request | Allowed |
| Student | Delete request | Denied |

The suite also checks table existence, RLS activation and minimum grants.

## 4. Browser tests still required

- Catalogue loads published offerings only.
- Search/filter by category, institution, programme and delivery mode.
- Draft and archived records never appear to signed-out or student accounts.
- Sign-in is required before request submission.
- Duplicate request retries are handled clearly.
- Student sees only their own request history.
- Admin-only controls reject a normal student even if the URL is entered directly.
- Form validates title/message lengths and schedule display; no untrusted HTML is injected.
- Empty, loading, error, success and duplicate-request states are tested.
- Mobile 390px and desktop 1365px; keyboard-only flow; visible focus; reduced motion.
- Urdu/English mixed text, RTL/LTR layout and Asia/Karachi time display are tested.

## 5. Hosted staging and real-account E2E

After a staging target is explicitly provisioned:
- Use three non-production accounts: Student A, Student B and Admin.
- Assign admin only through trusted `app_metadata`, never user-editable `user_metadata`.
- Verify the project's Data API exposure settings separately from grants/RLS.
- Run the schema migration, pgTAP, security/performance advisors and client-level E2E.
- Never use production student accounts for test fixtures.

## 6. Supabase release checks

- Verify Data API exposure settings; do not assume new public tables are auto-exposed.
- Verify grants and RLS separately.
- Run `supabase test db`.
- Run Supabase security and performance advisors.
- Review indexes for all columns used in RLS predicates and list filters.
- Confirm no service-role key or secret is shipped to browser code.

## 7. Rollback

Before production approval, prepare a separate down/rollback script. Do not drop student requests or course records as a rollback shortcut. Prefer disabling publication and reverting UI first. Any production schema rollback requires explicit owner approval and a backup/restore plan.

## 8. Not performed

- No hosted staging branch created; cost confirmation was not obtained.
- No migration applied to LMS or CMS hosted databases.
- No new Data API exposure setting.
- No payment or course-content entitlement integration.
- No live student/tutor account tested.
- No production privilege, Auth, Worker, Blogger or Vercel changes.
