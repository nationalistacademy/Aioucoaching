# College management SaaS — schema decisions

Companion to `supabase/migrations/20261128120000_college_management_core.sql`.
It answers the ten gaps left open by the planning ER diagram, and lists what each table is for.

Schema name: **`college`**. Keeping it out of `public` means the LMS tables (`courses`,
`enrollments`, `lessons`, quizzes) are untouched and the two systems can live in one project.

## Decisions (the ten gaps)

| # | Gap | Decision |
| --- | --- | --- |
| 1 | Attendance granularity | Two tables. `attendance_events` = raw gate scans (QR/manual/correction) from a device; `class_attendance` = one row per student, class section, date and period, with `source_event_id` when a scan produced it. A daily gate log and per-lesson registers are different facts and must not share a row. |
| 2 | Missing core tables | Added: `academic_sessions`, `programmes`, `class_sections`, `subjects`, `people`, `students`, `staff`, `guardians`, `class_enrollments`, `exams`, `marks`. Tables the blueprint never defined columns or flows for (`class_subjects`, `assignments`, `assignment_submissions`) were **not** added — see "Deliberately left out" below. |
| 3 | Parent links | `parent_student_links` with `relation`, `verification_status` (`pending`/`verified`/`rejected`), `verified_by`, `verified_at`. Guardian RLS policies require a `verified` link. |
| 4 | Redundant payment link | `payments` has **no** `invoice_id`. Money reaches an invoice only through `payment_allocations`, so one receipt can cover several invoices and a part payment is normal. |
| 5 | Reversals | `payment_reversals` (payment_id, amount, reason, authorised_by, reversed_at). The payment flips to `reversed`; nothing is deleted. A trigger refuses a reversal larger than the payment. |
| 6 | Approval invalidation | `academic_submissions.content_hash` + `version`; every `academic_approval_steps` row stores `content_hash_at_decision`. Publishing is refused unless a `principal` step approved the current hash. |
| 7 | Rules in the database | Triggers, not UI: self-approval blocked, publish needs principal approval, published marks immutable, allocations may not exceed the invoice total, one attendance row per student/class/date/period. |
| 8 | QR design | `id_cards.qr_token_hash` (hashed), `expires_at`, `status`. Scans land in `attendance_events` with `device_id`; devices are registered in `attendance_devices` (`status = 'active'` required by policy). Short-lived tokens are the phase-2 upgrade; the hash column already supports them. |
| 9 | Uniqueness and money | Unique `invoices.invoice_no`, `payments.receipt_no`, `class_attendance (student, class_section, date, period)`, `id_cards.qr_token_hash`; money is `numeric(12,2)` with `> 0` checks. |
| 10 | Audit log, camera data | `audit_log` records actor, table, row, action, before/after JSON for money and marks tables. Biometrics are **not** in this migration: no face data may be stored before a `biometric_consents` table and a retention rule exist. |

## Domains

**Academic structure** — `academic_sessions`, `programmes`, `class_sections`, `subjects`,
`class_enrollments`.

**People** — `people` (one row per human, linked to `auth.users`), `students`, `staff`,
`guardians`, `parent_student_links`, `id_cards`.

**Attendance** — `attendance_devices`, `attendance_events`, `class_attendance`.

**Fees** — `fee_categories`, `fee_structures`, `invoices`, `invoice_items`, `payments`,
`payment_allocations`, `payment_reversals`, `expenses`.

**Results and approvals** — `exams`, `marks`, `academic_submissions`, `academic_approval_steps`,
`academic_change_logs`.

**System** — `audit_log`.

## Roles

`admin`, `principal`, `coordinator`, `teacher`, `accounts`, `student`, `guardian`.
The role lives in the JWT at `app_metadata.role`; `college.is_staff()` accepts the first five.

## Exposing the schema to the API

PostgREST only serves schemas it is told about. After applying the migration, either

```sql
alter role authenticator set pgrst.db_schemas = 'public, storage, graphql_public, college';
notify pgrst, 'reload config';
```

or add `college` under **Project Settings → API → Exposed schemas**. Server code (Edge
Functions, `worker/`) can always query it directly.

## Applying

```bash
supabase db push          # or paste the file into the SQL editor
```

The migration is additive: `create table if not exists`, `drop policy if exists` before every
`create policy`, so re-running it is safe.

## RLS coverage

Every table gets a staff policy from a loop (`staff_full_access`), so adding a table cannot leave it
open. On top of that:

| Table | Student / submitter | Guardian | Notes |
| --- | --- | --- | --- |
| `students`, `class_enrollments`, `id_cards` | own rows | — | keyed on `college.my_person_id()` |
| `class_attendance` | own rows | verified children | |
| `attendance_events` | own gate scans | — | added so a student can see the scan behind their attendance |
| `invoices`, `payments` | own rows | verified children (invoices) | read only |
| `marks` | own, published only | verified children, published only | published rows are immutable |
| `academic_submissions` | submissions they filed | — | |
| `academic_approval_steps` | steps of their own submission | — | added for the "where is my result" view |
| `audit_log` | — | — | staff may read only. **No** insert, update or delete policy: rows come from `write_audit()` (SECURITY DEFINER) alone, plus `revoke update, delete` and a trigger that raises on either |

The audit log is the exception to "staff can do everything": its only policies are a staff
`select`, so even an admin cannot add a row that looks like system history — the definer
trigger writes those.

Nothing but the staff policies allows a write, so a student update matches zero rows (RLS filters
instead of raising) and an insert raises. That is why the tests assert row counts and stored values
rather than only expecting an exception.

## Deliberately left out

`class_subjects`, `assignments` and `assignment_submissions` were in an earlier draft of this
migration and were removed: the blueprint mentions "assignments" in a passing list but defines no
columns, no submission flow and no grading rule for it, and a section-subject-teacher join table was
invented rather than specified. Adding them now would be guessing at a schema the owner has not
confirmed. Exams carry `class_section_id` + `subject_id` directly, which covers results without the
join table.

## Tested on a real PostgreSQL

`tests/schema/college-schema.test.mjs` applies **every migration in `supabase/migrations/`, in
filename order,** to a real PostgreSQL server
(PGlite → PostgreSQL 19 compiled to WASM) with a small Supabase shim (`auth.users`, `auth.uid()`,
`auth.jwt()`, `anon`/`authenticated` roles) and then exercises it:

```bash
cd tests/schema && npm install && node college-schema.test.mjs
```

CI runs the same script on every pull request that touches `supabase/migrations/**` or
`tests/schema/**` (`.github/workflows/schema-tests.yml`); a failing check fails the job and the PR.

`tests/schema/live-baseline.sql` stands in for the tables the two older LMS migrations alter
(`profiles`, `semesters`, `academic_records`, `study_plans`, `attendance_logs`,
`assignment_submissions`, `question_bank`, `courses`, `enrollments`, `quiz_attempts`,
`quiz_answers`, plus the `private` schema), so **all three migrations apply** and their policies
and revokes are asserted — 10 policies, no direct quiz writes from `authenticated`, unreadable
answer keys, and a locked `profiles.role` column. The stand-in is a minimal shape, not a copy of
production: it proves the migrations run and act, not that production matches this sketch.

The `NEEDS_LIVE_SCHEMA` escape hatch is now empty and still enforced: a listed file must exist
(no stale exemptions), a college migration may never be listed, and any file that is not listed
must apply or the run fails.

It checks that the migration applies and re-applies, the table inventory, the unique/check/FK
constraints, the money rules (over-allocation, over-reversal, double reversal), the approval rules
(self-approval, publish without principal, hash change → superseded), marks (immutable when
published, range against the paper total), attendance uniqueness, the audit trail, and RLS
(student own rows only — invoices, marks, attendance and gate scans, no writes, cross-student
isolation, verified vs unverified guardian, staff read-all). Three cases exist specifically to
pin the policies below: a student sees their own `attendance_events`, a submitter sees the
approval steps of their own submission, and the audit log refuses update and delete.

Two caveats: PGlite reports itself as PostgreSQL 19 while Supabase currently runs 17, and the
Supabase shim is a stand-in for the real auth schema. Re-run the same script against a Supabase
branch database before production use.

## What a module needs on top of this

1. **Admissions** — insert `people` + `students` + `class_enrollments`; no schema change.
2. **Attendance scanner** — POST to a function that verifies the card hash, inserts
   `attendance_events`, then upserts `class_attendance`.
3. **Fees desk** — invoice generate from `fee_structures`, receipt from `payments` +
   `payment_allocations`, reversal flow already constrained.
4. **Results entry** — `academic_submissions` → approvals → publish marks.
5. **Parent portal** — read-only views over `class_attendance`, `marks`, `invoices` for
   verified `parent_student_links`.
