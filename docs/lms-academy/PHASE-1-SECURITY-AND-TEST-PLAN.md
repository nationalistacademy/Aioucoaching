# Phase 1 — Security and Test Plan

**Status:** test design only. No tests have been run against a staging database yet.

## 1. Security finding from read-only LMS inspection

The live LMS grants inspection showed `anon` and `authenticated` with broad table privileges on the existing `public.courses` and `public.tutor_directory`, including `TRUNCATE`, `TRIGGER` and `REFERENCES`. Existing RLS policies limit ordinary row operations, but PostgreSQL RLS does not govern `TRUNCATE`. The standard PostgREST browser API does not expose arbitrary SQL/DDL, so this inspection alone does not prove a remotely exploitable truncate path; the grants are nevertheless unnecessary for public-read/admin-write catalogue tables and should be removed as a least-privilege correction before relying on the LMS catalogue.

Proposed correction is included at the top of `PHASE-1-SCHEMA-DRAFT.sql`. It is not applied.

## 2. Required database tests

Run on isolated staging only, using Supabase pgTAP (`supabase test db`) and separate identities. The tests must assert both allowed and denied outcomes.

| Test identity | Operation | Expected result |
|---|---|---|
| `anon` | Read published offering | Allowed |
| `anon` | Read draft/archived offering | No rows |
| `anon` | Insert/update/delete offering | Denied by grants |
| Student A | Read published offerings | Allowed |
| Student A | Read draft offering | No rows |
| Student A | Create own pending request for open offering | Allowed |
| Student A | Create request using Student B's user ID | Denied |
| Student A | Create request with status `accepted` | Denied |
| Student A | Create request for draft/closed offering | Denied |
| Student A | Read Student B's request | No rows |
| Student A | Update reviewer/status fields | Denied by grants/RLS |
| Student A | Duplicate request for same offering | Unique constraint rejects |
| Admin | Create/edit/publish offering | Allowed |
| Admin | Read all requests and review one | Allowed |
| Student A | Read admin-only review data for another student | No rows |

Also assert that `anon` and `authenticated` do not retain `TRUNCATE`, `TRIGGER`, `REFERENCES` or `DELETE` on the public catalogue tables after the least-privilege correction.

## 3. Browser tests

- Catalogue loads published offerings only.
- Search/filter by category, institution, programme and delivery mode.
- Draft and archived records never appear to signed-out or student accounts.
- Student sign-in is required before request submission.
- Double-click/retry does not create duplicate requests; unique constraint error is handled clearly.
- Student sees only their own request history.
- Admin-only page rejects a normal student even if the page URL is typed directly.
- Form validates title/message lengths and schedule display; no untrusted HTML is injected.
- Empty, loading, network error, successful submission and duplicate-request states are tested.
- Mobile 390px and desktop 1365px; keyboard-only flow; visible focus; reduced motion.
- Urdu/English mixed text, RTL/LTR layout and Asia/Karachi time display are tested.

## 4. Real-account E2E

Use a non-production staging project and three dedicated accounts: Student A, Student B and Admin. Do not use real student accounts or production credentials. Confirm the admin role is assigned through trusted `app_metadata`, not user-editable `user_metadata`.

## 5. Supabase release checks

- Verify the project exposes the new public tables through the Data API; do not assume new tables are auto-exposed.
- Verify grants and RLS separately.
- Run `supabase test db`.
- Run Supabase security and performance advisors.
- Review indexes for all columns used in RLS predicates and list filters.
- Confirm no service-role key or secret is shipped to browser code.

## 6. Rollback

Before production approval, prepare a separate down/rollback script. Do not drop student requests or course records as a rollback shortcut. Prefer disabling publication and reverting UI first. Any production schema rollback requires explicit owner approval and a backup/restore plan.

## 7. Not performed

- No migration generated or applied.
- No production database writes.
- No new Data API exposure setting.
- No UI or payment integration deployed.
- No live student/tutor account tested.
- No payment provider account or merchant credentials configured.