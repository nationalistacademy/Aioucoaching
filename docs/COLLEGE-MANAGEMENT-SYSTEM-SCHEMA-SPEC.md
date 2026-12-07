# College Management System — schema specification

**Status:** plan adopted 2026-11-29. The isolated `cms` Supabase project now exists and implementation has started: `cms/supabase/migrations/20261129120000_foundation.sql` was verified by running it twice on a throwaway local PostgreSQL 16.2 cluster and then **applied to the live `cms` project on 2026-11-29** with `supabase db push`; the remote migration history matches. Live checks confirmed `audit_log` with RLS enabled, zero policies, no `anon`/`authenticated` privilege, and refused `anon` access. Migration 2 (`20261129130000_identity_and_access.sql`) is applied on top of it: `people`, `profiles`, `person_roles`, `parent_student_links`, the seven RLS helpers, `private.fn_audit_row()`, the `audit_log.actor_person_id` foreign key and the admin read policy. Migration 3 (`20261129140000_academic_structure.sql`) is applied on top: `academic_sessions`, `classes`, `sections`, `subjects`, `class_subjects`, `timetable_slots`, `enrollments`, plus the deferred `student_profiles`/`staff_profiles` and the `teaches_subject`, `teaches_student` and `can_view_person` helpers. `people` SELECT now routes through `can_view_person`, so a teacher reads the students they teach. Migration 4 (`20261129150000_attendance.sql`) adds attendance: `id_cards` (only a SHA-256 token hash is stored), `attendance_devices`, append-only `attendance_gate_events`, `attendance_daily` (one row per person per calendar day) and `attendance_class_records`, plus `private.rebuild_attendance_daily(uuid, date)`. Migration 5 (`20261129160000_attendance_scan_and_summary.sql`) completes the attendance increment: `private.record_gate_scan()` with its public scanner wrapper, the automatic-approval constraint, and the `attendance_class_summary` view. Migration 6 (`20261129170000_policy_settings.sql`) adds the typed, effective-dated policy registry — `setting_definitions` and `setting_values` with validated types and ranges, one-version-in-force overlap refusal, admin/principal-only `public.set_policy_setting()`, the `Asia/Karachi` `business_timezone()`/`business_date()` helpers and `public.current_policy_settings` — and the gate scan now reads its rate limit and duplicate window from policy instead of a database-only GUC. Migration 7 (`20261129180000_fees.sql`) adds the fees increment: `fee_categories`, `fee_structures`, `student_invoices`, `invoice_items`, `payments`, `payment_allocations`, `payment_reversals`, `expense_categories` and `expenses`, consuming `fees.invoice_due_days`, `fees.default_due_day` and `fees.discount_limit_percent`. Exam and workflow tables do not exist yet.
**Date:** 2026-11-29.
**Depends on:** `docs/COLLEGE-MANAGEMENT-SYSTEM-ERP-BLUEPRINT.md` (source ER diagram and gap list).

This document answers gaps 1–4 with a recommended design, then specifies every table field by field: type, nullability, default, constraints, foreign keys, indexes and RLS. It also describes the server-side functions and invariants that gaps 5–10 need, because money and approval tables cannot be specified without them. All SQL-like text here is specification prose for review; the executable files live in `cms/supabase/migrations/` and follow this document.

**Decision status (2026-11-29):** the owner accepted the gap 1–4 recommendations and the Part H defaults recorded in the adoption record below, completed the table-by-table review of Part C, then created the separate `cms` Supabase project and asked for implementation to start. Implementation is step-by-step: one migration per Part F step, RLS in the same file as its table, negative tests before the next step. The college ERP stays a separate system from the AIOU LMS (never the same project or migration folder), and the Blogger/AdSense mission stays first.

---

## Part A — Recommended answers to gaps 1–4

### Gap 1 — Attendance granularity → three tables, not one

**Recommendation:** separate gate attendance, the derived daily summary, and per-period class attendance.

| Concern | Table | Grain |
|---|---|---|
| Raw scans/entries | `attendance_gate_events` | one row per scan or manual gate action, append-only |
| Daily presence | `attendance_daily` | one row per person per calendar date (unique) |
| Classroom register | `attendance_class_records` | one row per student per timetable slot per date |

Why this split and not one table:

- Gate attendance is a **timestamped event stream** from devices (QR) plus manual corrections. It is append-only and needs device, method and review fields. A student can scan twice, scan the wrong gate, or be corrected later.
- The daily row is a **derived summary**. It is what fee/fine rules, "present today" counters and parent notifications read. Recomputing it is cheap and idempotent; mixing it with events would force every reader to aggregate.
- Classroom attendance is **per assigned class and period**, marked by a teacher, with statuses like absent/leave/excused that gate attendance cannot express. Storing it in the same table as gate attendance would make the date column ambiguous and break "one row per person per day" uniqueness.

Derivation rule: a nightly/on-demand `private.rebuild_attendance_daily(person, date)` sets `first_in_at`, `last_out_at`, `worked_minutes` and `status` from approved gate events. Manual gate entries are stored as events with `method = 'manual'` and `review_status = 'approved'` by an authorising role, never as direct daily-row edits. Class records never change the daily row; they are separate facts reported separately.

Consequences accepted: two screens (gate monitor, class register), one extra table, and a rebuild function. In exchange, no table has an ambiguous grain and no reader has to guess which kind of attendance it is looking at.

### Gap 2 — Missing core tables → identity spine plus role profiles

**Recommendation:** keep `people` as the single identity spine for students, staff, parents and guardians, and attach role profiles 1:1.

- `people` — one row per human in the institution, whatever their role. ID cards, gate events, class attendance and money all point here. This is why `id_cards.person_id` and `attendance_events.person_id` already make sense in the source diagram.
- `student_profiles` (PK/FK `people.id`) — admission number, admission session, current class/section, status. Roll number is per session and therefore lives on `enrollments`, not here.
- `staff_profiles` (PK/FK `people.id`) — employee number, designation, department, employment type, joining date.
- `person_roles` — many-to-many role grants (`admin`, `principal`, `teacher`, `accountant`, `receptionist`, `security`, `parent`, `student`), optionally scoped to a class/section/subject. A person can be a teacher and a parent; one `person_type` column cannot express that reliably.
- `profiles` — the auth link only: one row per Supabase Auth user, pointing at a person.

Supporting academic structure: `academic_sessions`, `classes`, `sections`, `subjects`, `class_subjects` (which subject is taught to which section in which session by which teacher), `timetable_slots`, `enrollments`, `exams`, `exam_papers`, `marks`, `assignments`, `assignment_submissions`.

Why `class_subjects` matters: it is the natural scope for teacher permissions. Without it, RLS has to infer "which classes does this teacher own" from free text, which is neither safe nor indexable.

Why `timetable_slots` matters: per-period attendance needs a stable slot identity for uniqueness (`slot + date + student`), and marks/assignments can be scoped to the same slot's subject.

### Gap 3 — Parent links → verified link table, staff-verified first

**Recommendation:** `parent_student_links` with `verification_status`, and a mandatory staff verification step in phase 1.

- Columns: `parent_person_id`, `student_person_id`, `relationship`, `is_primary`, `verification_status` (`pending` / `verified` / `rejected` / `revoked`), `verification_method`, `verified_by`, `verified_at`, `revoked_reason`.
- Unique on `(parent_person_id, student_person_id)`; check that parent and student are different people and that the parent holds the `parent` role.
- Parent portal RLS reads **only** `verification_status = 'verified'` links. Pending links grant nothing.
- Verification method in phase 1 is `counter` or `staff` (office verifies documents). `otp_sms` is listed but blocked on the cost policy: an SMS provider is a paid recurring service and needs owner approval before use.
- A link is revoked, never deleted, so historical access decisions remain auditable.

This also closes the diagram's missing relationship: the Parent portal's "verified linked children" becomes a database fact, not a UI claim.

### Gap 4 — Double payment link → allocations are the only link

**Recommendation:** drop `payments.invoice_id`. A payment is a receipt for money received; `payment_allocations` decides which invoices it settles.

- `payments` — who paid, how much, receipt number, method, reference, when, received by. No invoice column.
- `payment_allocations` — `payment_id`, `invoice_id`, `allocated_amount`, optional `reversal_id`. One payment can settle several invoices (a parent paying two months at once); one invoice can be settled by several payments (instalments). That is the real-world case and the reason the blueprint already had the allocations table.
- Invariants enforced by trigger: sum of allocations for a payment never exceeds `payments.amount`; net allocated to an invoice never exceeds its `total_amount`; every allocation belongs to a non-void payment and a non-void invoice.
- Reversals (gap 5) are their own rows in `payment_reversals` plus a **negative** allocation carrying `reversal_id`, so invoice balances correct themselves without deleting history. Allocation amounts therefore allow negatives but never zero.
- Invoice status is derived, not typed by hand: `issued` → `partially_paid` → `paid` when net allocated reaches `total_amount`, recalculated by trigger on allocation change.

**Net effect on the diagram:** `payments.invoice_id` and its relationship are removed; `payments.student_person_id`, `payment_reversals`, `expense_categories` and the identity/academic tables above are added; `attendance` is renamed `attendance_daily` and joined by `attendance_gate_events` and `attendance_class_records`.

---

## Part B — Conventions used by every table

- **Schema:** `public` for tables (RLS always on), `private` for helper functions and security-definer routines. `anon` gets no access to any table in this system.
- **Keys:** `uuid primary key default gen_random_uuid()`. Human-readable numbers (`admission_no`, `invoice_no`, `receipt_no`, `voucher_no`) are separate unique text columns fed by sequences, never the primary key.
- **Money:** `numeric(14,2)`, PKR, `check (amount >= 0)` or `> 0` as appropriate. Never `float`. No currency column in phase 1; if multi-currency is ever required, add `currency char(3) not null default 'PKR'` before the first invoice exists.
- **Time:** `timestamptz` for instants, `date` for calendar dates, `time` for timetable slots. Server defaults use `now()`.
- **Status columns:** `text` + named `check` constraint, not PostgreSQL enums, so adding a status is a constraint change rather than a type migration.
- **Audit columns:** `created_at timestamptz not null default now()`, `created_by uuid references people(id)`, `updated_at timestamptz not null default now()` with a shared `private.set_updated_at()` trigger.
- **Deletion:** money, marks, attendance, links and submissions are never hard-deleted. `status`/`void` fields carry the reason and the authoriser. Only draft reference data may be deleted, and only by `admin`.
- **RLS helper functions** (all `security definer`, `stable`, `set search_path = ''`, execute granted to `authenticated` only):

| Function | Returns | Meaning |
|---|---|---|
| `private.current_person_id()` | uuid | `people.id` for `auth.uid()`, null if unlinked |
| `private.has_role(text)` | boolean | active institution-wide role grant |
| `private.is_any_role(text[])` | boolean | any of the listed roles |
| `private.is_staff()` | boolean | admin, principal, vice_principal, coordinator, accountant, teacher, receptionist or security |
| `private.is_admin_or_principal()` | boolean | admin, principal or vice_principal |
| `private.teaches_subject(uuid)` | boolean | current person teaches this `class_subject_id` |
| `private.teaches_student(uuid)` | boolean | student is enrolled in a section the teacher teaches |
| `private.parent_of(uuid)` | boolean | **verified** link from current person to this student |
| `private.can_view_person(uuid)` | boolean | self; verified parent; teachers only for students they teach (`teaches_student`); admin/principal/accountant/receptionist broadly |
| `private.invoice_balance(uuid)` | numeric | `total_amount` minus net allocations, security definer |
| `private.rebuild_attendance_daily(uuid, date)` | void | recompute one daily row from approved events |

Frontends never call `private` functions directly for reads. Policy expressions wrap them in `(select private.fn())` so PostgreSQL evaluates them once per statement, matching the pattern already used in the LMS migrations.

**Implemented so far:** migration 2 ships `current_person_id`, `has_role`, `is_any_role`, `is_staff`, `is_admin_or_principal`, `parent_of` and `grant_role` (renamed from the earlier `has_any_role` at the owner's request), plus the trigger-only `fn_audit_row`, `fn_guard_people_self_update`, `fn_check_people_dob` and `fn_check_parent_link_roles`. Migration 3 adds `teaches_subject`, `teaches_student` and `can_view_person`, and `people` SELECT now uses `can_view_person`, so a teacher reads exactly the students they teach. `rebuild_attendance_daily` landed with the attendance tables in step 4; `invoice_balance` arrives with the fee tables.

---

## Part C — Field-by-field specification

### C1. Identity and access

#### `profiles` — auth user to person

| Column | Type | Null | Default | Constraints |
|---|---|---|---|---|
| id | uuid | no | — | PK, references `auth.users(id)` on delete cascade |
| email | text | no | — | `check (position('@' in email) > 1)` |
| person_id | uuid | yes | — | FK `people(id)` on delete set null, unique |
| status | text | no | `'active'` | check in (`active`,`disabled`) |
| last_seen_at | timestamptz | yes | — | |
| created_at | timestamptz | no | `now()` | |

- Indexes: unique `person_id`; `lower(email)`.
- RLS: SELECT self (`id = auth.uid()`) or `is_admin_or_principal()`. INSERT/UPDATE only through a staff-invite function; no direct client writes. DELETE none (disable via `status`).

#### `people` — identity spine

| Column | Type | Null | Default | Constraints |
|---|---|---|---|---|
| id | uuid | no | `gen_random_uuid()` | PK |
| person_type | text | no | — | check in (`student`,`staff`,`parent`,`guardian`,`other`) — primary type only |
| profile_id | uuid | yes | — | FK `profiles(id)` on delete set null, unique |
| full_name | text | no | — | `check (length(btrim(full_name)) between 2 and 120)` |
| father_name | text | yes | — | length at most 120 |
| gender | text | yes | — | check in (`male`,`female`,`other`) |
| date_of_birth | date | yes | — | no CHECK (see note); trigger rejects future dates and implausible ages |
| phone | text | yes | — | `check (phone ~ '^\+?[0-9 -]{7,20}$')` |
| email | text | yes | — | `check (email is null or position('@' in email) > 1)` |
| postal_address | text | yes | — | length at most 500 |
| photo_path | text | yes | — | storage object path only, no URL with credentials |
| status | text | no | `'active'` | check in (`active`,`inactive`,`suspended`,`left`,`graduated`,`deceased`) |
| created_at / updated_at | timestamptz | no | `now()` | |

- **Note on `date_of_birth`:** date sanity is enforced by a BEFORE INSERT/UPDATE trigger, not a CHECK constraint, because `current_date` is not immutable and PostgreSQL CHECK constraints must stay row-deterministic.
- **Deliberately excluded:** CNIC or national ID images, biometrics, medical notes and free-text case notes. If CNIC is genuinely required for admission, store an application-encrypted value in a separate `person_private` table readable only by `admin`, never in `people`, and never in this repository.
- Indexes: `(status)`; `lower(full_name)` with `gin_trgm_ops` for search (enable `pg_trgm` at implementation); `(person_type, status)`; `phone`.
- Referenced by: `id_cards`, all attendance tables, `student_profiles`, `staff_profiles`, `person_roles`, `parent_student_links`, invoices, payments, marks, submissions, `audit_log`.
- RLS: SELECT `can_view_person(id)`. INSERT `admin`, `receptionist`. UPDATE `admin`, `receptionist`, or self with a restricted column grant (phone, email, postal_address, photo_path only). DELETE none.

#### `student_profiles`

| Column | Type | Null | Default | Constraints |
|---|---|---|---|---|
| person_id | uuid | no | — | PK, FK `people(id)` on delete restrict |
| admission_no | text | no | — | unique, `check (admission_no ~ '^[A-Z0-9/-]{4,30}$')` |
| admitted_session_id | uuid | no | — | FK `academic_sessions(id)` |
| current_class_id | uuid | yes | — | FK `classes(id)` |
| current_section_id | uuid | yes | — | FK `sections(id)`; trigger checks section belongs to class |
| blood_group | text | yes | — | check in (`A+`,`A-`,`B+`,`B-`,`AB+`,`AB-`,`O+`,`O-`) |
| emergency_contact | text | yes | — | same phone regex as `people.phone` |
| status | text | no | `'active'` | check in (`active`,`left`,`graduated`,`suspended`) |
| created_at / updated_at | timestamptz | no | `now()` | |

- Indexes: `(current_section_id)`; `(status)`.
- Roll numbers are session-scoped and live on `enrollments`; keeping them here would block a new session reusing roll `01` in the same class.
- `current_class_id`/`current_section_id` mirror the active enrollment for quick reads. The enrollment trigger is the writer of record and keeps them in sync, so they can never drift from the session rows.
- RLS: SELECT self, verified parent, teacher for students they teach, `is_admin_or_principal()`. Accountants read billing scope through a restricted view rather than this table. INSERT/UPDATE `admin`, `receptionist`.

#### `staff_profiles`

| Column | Type | Null | Default | Constraints |
|---|---|---|---|---|
| person_id | uuid | no | — | PK, FK `people(id)` |
| employee_no | text | no | — | unique |
| designation | text | no | — | length at most 60 |
| department | text | yes | — | |
| employment_type | text | no | `'permanent'` | check in (`permanent`,`contract`,`visiting`,`part_time`) |
| joined_on | date | no | — | |
| qualification | text | yes | — | |
| status | text | no | `'active'` | check in (`active`,`on_leave`,`resigned`,`terminated`) |

- RLS: SELECT self or `is_admin_or_principal()`; other staff see designation and department through a public staff-directory view. Writes `admin` only.

#### `person_roles`

| Column | Type | Null | Default | Constraints |
|---|---|---|---|---|
| id | uuid | no | `gen_random_uuid()` | PK |
| person_id | uuid | no | — | FK `people(id)` on delete cascade |
| role | text | no | — | check in (`admin`,`principal`,`vice_principal`,`coordinator`,`teacher`,`accountant`,`receptionist`,`security`,`parent`,`student`) |
| scope_type | text | yes | — | check in (`institution`,`class`,`section`,`subject`) |
| scope_id | uuid | yes | — | null for institution |
| granted_by | uuid | no | — | FK `people(id)` |
| granted_at | timestamptz | no | `now()` | |
| revoked_at | timestamptz | yes | — | |
| revoke_reason | text | yes | — | |

- Constraints: `check (scope_type <> 'institution' or scope_id is null)`; unique `(person_id, role, scope_type, scope_id)` where `revoked_at is null` (`nulls not distinct`).
- Indexes: `(person_id, role)` where `revoked_at is null`; `(role, scope_type, scope_id)`.
- RLS: SELECT self or `is_admin_or_principal()`. Writes `admin` only, through `private.grant_role()`; a person cannot grant themselves a role (`granted_by <> person_id`).

#### `parent_student_links`

| Column | Type | Null | Default | Constraints |
|---|---|---|---|---|
| id | uuid | no | `gen_random_uuid()` | PK |
| parent_person_id | uuid | no | — | FK `people(id)` |
| student_person_id | uuid | no | — | FK `people(id)` |
| relationship | text | no | — | check in (`father`,`mother`,`guardian`,`sibling`,`other`) |
| is_primary | boolean | no | `false` | only one primary per student, partial unique |
| verification_status | text | no | `'pending'` | check in (`pending`,`verified`,`rejected`,`revoked`) |
| verification_method | text | yes | — | check in (`counter`,`staff`,`document`,`otp_sms`) |
| verified_by | uuid | yes | — | FK `people(id)`; required when verified |
| verified_at | timestamptz | yes | — | required when verified |
| revoked_reason | text | yes | — | required when revoked |
| created_at | timestamptz | no | `now()` | |

- Constraints: `check (parent_person_id <> student_person_id)`; `check (verification_status <> 'verified' or (verified_by is not null and verified_at is not null))`; unique `(parent_person_id, student_person_id)`.
- Indexes: `(student_person_id, verification_status)`; unique `(student_person_id)` where `is_primary and verification_status = 'verified'`.
- RLS: SELECT parent sees own links, student sees links where they are the student, staff with `admin`/`principal`/`receptionist` see all. INSERT `admin`, `receptionist`. UPDATE verification columns `admin`, `receptionist`, `principal`. DELETE none.

### C2. Academic structure

#### `academic_sessions`

| Column | Type | Null | Default | Constraints |
|---|---|---|---|---|
| id | uuid | no | `gen_random_uuid()` | PK |
| name | text | no | — | unique, e.g. `2026-2027` |
| starts_on / ends_on | date | no | — | `check (ends_on > starts_on)` |
| status | text | no | `'planned'` | check in (`planned`,`active`,`closed`) |

- Constraint: at most one active session (partial unique index on `status` where `status = 'active'`).
- RLS: SELECT any authenticated active person; writes `admin`, `principal`.

#### `classes`

| Column | Type | Null | Default | Constraints |
|---|---|---|---|---|
| id | uuid | no | `gen_random_uuid()` | PK |
| name | text | no | — | unique, e.g. `FSc Pre-Medical Part 1` |
| level | text | no | — | check in (`matric`,`intermediate`,`adp`,`bs`,`other`) |
| programme_code | text | yes | — | |
| sort_order | smallint | no | `0` | |
| is_active | boolean | no | `true` | |

- RLS: SELECT authenticated; writes `admin`, `principal`.

#### `sections`

| Column | Type | Null | Default | Constraints |
|---|---|---|---|---|
| id | uuid | no | `gen_random_uuid()` | PK |
| class_id | uuid | no | — | FK `classes(id)` on delete restrict |
| name | text | no | — | e.g. `A`; unique `(class_id, name)` |
| capacity | smallint | yes | — | `check (capacity between 1 and 200)` |
| class_teacher_person_id | uuid | yes | — | FK `people(id)` |
| is_active | boolean | no | `true` | |

- Indexes: `(class_id)`.
- RLS: SELECT authenticated; writes `admin`, `principal`.

#### `subjects`

| Column | Type | Null | Default | Constraints |
|---|---|---|---|---|
| id | uuid | no | `gen_random_uuid()` | PK |
| code | text | no | — | unique, uppercase |
| name | text | no | — | unique |
| is_active | boolean | no | `true` | |

- RLS: SELECT authenticated; writes `admin`, `principal`.

#### `class_subjects`

| Column | Type | Null | Default | Constraints |
|---|---|---|---|---|
| id | uuid | no | `gen_random_uuid()` | PK |
| session_id | uuid | no | — | FK `academic_sessions(id)` |
| class_id | uuid | no | — | FK `classes(id)` |
| section_id | uuid | no | — | FK `sections(id)` |
| subject_id | uuid | no | — | FK `subjects(id)` |
| teacher_person_id | uuid | yes | — | FK `people(id)`; must hold `teacher` role (trigger) |
| weekly_periods | smallint | no | `0` | `check (weekly_periods between 0 and 40)` |
| is_active | boolean | no | `true` | |

- Constraints: unique `(session_id, class_id, section_id, subject_id)`; trigger checks `sections.class_id = class_id`.
- Indexes: `(teacher_person_id, session_id)`; `(section_id, session_id)`.
- RLS: SELECT authenticated (students and parents reach their own timetable through `timetable_slots`, not this table's full row set). Writes `admin`, `principal`.

#### `timetable_slots`

| Column | Type | Null | Default | Constraints |
|---|---|---|---|---|
| id | uuid | no | `gen_random_uuid()` | PK |
| class_subject_id | uuid | no | — | FK `class_subjects(id)` on delete cascade |
| day_of_week | smallint | no | — | check between 1 and 7 (1 = Monday) |
| period_no | smallint | no | — | check between 1 and 12 |
| starts_at / ends_at | time | no | — | `check (ends_at > starts_at)` |
| room | text | yes | — | |
| is_active | boolean | no | `true` | |

- Constraints: unique `(class_subject_id, day_of_week, period_no)`; unique `(class_subject_id, day_of_week, starts_at)`.
- Indexes: `(class_subject_id, day_of_week)`.
- RLS: SELECT student/parent sees slots of their own section, teacher sees own `class_subjects`, `is_admin_or_principal()` sees all. Writes `admin`, `principal`.

#### `enrollments`

| Column | Type | Null | Default | Constraints |
|---|---|---|---|---|
| id | uuid | no | `gen_random_uuid()` | PK |
| student_person_id | uuid | no | — | FK `people(id)` |
| session_id | uuid | no | — | FK `academic_sessions(id)` |
| class_id | uuid | no | — | FK `classes(id)` |
| section_id | uuid | no | — | FK `sections(id)` |
| roll_no | text | yes | — | roll for this session/class/section; partial unique index |
| enrolled_on | date | no | `current_date` | |
| status | text | no | `'active'` | check in (`active`,`promoted`,`repeated`,`left`,`graduated`) |
| ended_on | date | yes | — | required when status is not active |
| created_by | uuid | no | — | FK `people(id)` |

- Constraints: unique `(student_person_id, session_id)`; unique `(session_id, class_id, section_id, roll_no)` where `roll_no is not null`; trigger checks section belongs to class; `check (ended_on is null or ended_on >= enrolled_on)`.
- Indexes: `(session_id, class_id, section_id, status)`; `(student_person_id, status)`; unique `(session_id, class_id, section_id, roll_no)` where `roll_no is not null`.
- RLS: SELECT self, verified parent, teacher of that student, `is_admin_or_principal()`; accountant reads a billing view. INSERT/UPDATE `admin`, `receptionist`; `promoted`/`graduated` also `principal`.

#### `exams`

| Column | Type | Null | Default | Constraints |
|---|---|---|---|---|
| id | uuid | no | `gen_random_uuid()` | PK |
| session_id | uuid | no | — | FK `academic_sessions(id)` |
| class_id | uuid | no | — | FK `classes(id)` |
| term | text | no | — | check in (`first_term`,`mid_term`,`final`,`annual`,`supplementary`) |
| title | text | no | — | |
| starts_on / ends_on | date | no | — | `check (ends_on >= starts_on)` |
| status | text | no | `'planned'` | check in (`planned`,`ongoing`,`grading`,`approved`,`published`,`archived`) |
| approved_by | uuid | yes | — | FK `people(id)`; required from approved onwards |
| published_at | timestamptz | yes | — | |
| created_by | uuid | no | — | FK `people(id)` |

- Constraints: unique `(session_id, class_id, term)`; `check (status not in ('approved','published') or approved_by is not null)`.
- Indexes: `(session_id, class_id, status)`.
- RLS: SELECT authenticated (students and parents see marks only after publish, through the `marks` policy); writes `admin`, `principal`; transitions only through `private.publish_exam()`.

#### `exam_papers`

| Column | Type | Null | Default | Constraints |
|---|---|---|---|---|
| id | uuid | no | `gen_random_uuid()` | PK |
| exam_id | uuid | no | — | FK `exams(id)` on delete cascade |
| class_subject_id | uuid | no | — | FK `class_subjects(id)` |
| max_marks | numeric(6,2) | no | — | `check (max_marks > 0)` |
| pass_marks | numeric(6,2) | no | — | `check (pass_marks > 0 and pass_marks <= max_marks)` |
| exam_date | date | yes | — | |
| paper_no | smallint | no | `1` | check between 1 and 5 |

- Constraints: unique `(exam_id, class_subject_id, paper_no)`.
- Indexes: `(class_subject_id)`.
- RLS: SELECT authenticated (answer keys never live here); writes `admin`, `principal`.

#### `marks`

| Column | Type | Null | Default | Constraints |
|---|---|---|---|---|
| id | uuid | no | `gen_random_uuid()` | PK |
| exam_paper_id | uuid | no | — | FK `exam_papers(id)` |
| student_person_id | uuid | no | — | FK `people(id)` |
| obtained_marks | numeric(6,2) | no | — | `check (obtained_marks >= 0)`; trigger caps at `max_marks` |
| status | text | no | `'draft'` | check in (`draft`,`submitted`,`approved`,`published`,`withheld`) |
| entered_by | uuid | no | — | FK `people(id)` |
| submitted_at | timestamptz | yes | — | |
| approved_by | uuid | yes | — | FK `people(id)`; required from approved onwards |
| approved_at | timestamptz | yes | — | |
| version | integer | no | `1` | incremented by trigger on any change |
| remarks | text | yes | — | visible to student only after publish |
| created_at / updated_at | timestamptz | no | `now()` | |

- Constraints: unique `(exam_paper_id, student_person_id)`; `check (approved_by is not null or status in ('draft','submitted'))`; trigger blocks UPDATE when `status = 'published'` unless the caller is `admin` and the change is written to `audit_log`.
- Indexes: `(student_person_id, status)`; `(exam_paper_id, status)`.
- RLS: student SELECT own rows with `status = 'published'` and only when the exam is published; verified parent same for the child; teacher sees rows of papers they teach; `is_admin_or_principal()` all. INSERT/UPDATE teacher for own `class_subject_id` while status in (`draft`,`submitted`); approve `is_admin_or_principal()`; publish only via `private.publish_exam()`. DELETE none.
- **Policy dependency:** `marks` does not store `class_subject_id`, so the teacher policy is an `exists` subquery through `exam_papers` to `class_subjects` (`teacher_person_id = current_person_id()`). Index `exam_papers(class_subject_id)` keeps that lookup cheap.

#### `assignments`

`id` PK; `class_subject_id` FK; `title` text at most 200; `instructions` text; `assigned_on` date default `current_date`; `due_on` date with `check (due_on >= assigned_on)`; `max_marks numeric(6,2) > 0`; `created_by` FK people; `status` check in (`draft`,`open`,`closed`); timestamps.

RLS: SELECT student/parent for own section, teacher for own subject, `is_admin_or_principal()` all. Writes teacher for own `class_subject_id`, `admin`/`principal` any.

#### `assignment_submissions`

`id` PK; `assignment_id` FK cascade; `student_person_id` FK people; `submitted_at` timestamptz; `file_path` storage path only; `student_note` text at most 2000; `status` check in (`submitted`,`late`,`graded`,`returned`); `marks_obtained numeric(6,2)` nullable; `feedback` text at most 4000; `graded_by` FK people; `graded_at`; unique `(assignment_id, student_person_id)`; trigger enforces `marks_obtained <= assignments.max_marks`.

- RLS: student INSERT/SELECT own submission only while the assignment is `open` and within `due_on + 1 day`; verified parent read-only after grading; teacher SELECT/UPDATE marks and feedback for own `class_subject_id`; admin all. A student can never update `marks_obtained`, `graded_by` or `feedback` (column-level grants, not only RLS).

### C3. Attendance

#### `id_cards`

| Column | Type | Null | Default | Constraints |
|---|---|---|---|---|
| id | uuid | no | `gen_random_uuid()` | PK |
| person_id | uuid | no | — | FK `people(id)` |
| card_no | text | no | — | unique |
| qr_token_hash | text | no | — | unique, `check (length(qr_token_hash) = 64)` (SHA-256 hex) |
| issued_at | timestamptz | no | `now()` | |
| expires_at | timestamptz | no | — | `check (expires_at > issued_at)` |
| status | text | no | `'active'` | check in (`active`,`lost`,`revoked`,`expired`) |
| revoked_reason | text | yes | — | |

- The plaintext QR token is generated once, shown once and never stored; only the hash is kept (gap 8).
- Indexes: `(person_id, status)`; unique `(qr_token_hash)`.
- RLS: SELECT self, verified parent, `is_admin_or_principal()`, `security`; INSERT `admin`, `receptionist`; UPDATE status `admin`, `security`; DELETE none.

#### `attendance_devices`

| Column | Type | Null | Default | Constraints |
|---|---|---|---|---|
| id | uuid | no | `gen_random_uuid()` | PK |
| device_name | text | no | — | unique |
| device_type | text | no | — | check in (`qr_scanner`,`manual_terminal`,`mobile`) |
| location | text | no | — | |
| api_key_hash | text | yes | — | 64-char hex; required for `qr_scanner` |
| status | text | no | `'active'` | check in (`active`,`maintenance`,`retired`) |
| last_seen_at | timestamptz | yes | — | |

- RLS: SELECT/INSERT/UPDATE `admin`, `security`; no student or parent access; scanner writes go through a rate-limited function, never direct table access.

#### `attendance_gate_events` — append-only

| Column | Type | Null | Default | Constraints |
|---|---|---|---|---|
| id | uuid | no | `gen_random_uuid()` | PK |
| person_id | uuid | no | — | FK `people(id)` |
| device_id | uuid | yes | — | FK `attendance_devices(id)`; required for `qr` |
| event_at | timestamptz | no | `now()` | |
| event_type | text | no | — | check in (`check_in`,`check_out`,`correction`) |
| method | text | no | — | check in (`qr`,`manual`) |
| recorded_by | uuid | yes | — | FK `people(id)`; required for `manual` |
| corrects_event_id | uuid | yes | — | self FK; required for `correction` |
| review_status | text | no | `'pending_review'` | check in (`pending_review`,`approved`,`rejected`) |
| reviewed_by | uuid | yes | — | FK `people(id)` |
| reviewed_at | timestamptz | yes | — | |
| device_meta | jsonb | yes | — | device/battery/firmware keys only; no biometric payload |

- Constraints: `check (method <> 'qr' or device_id is not null)`; `check (method <> 'manual' or recorded_by is not null)`; `check (event_type <> 'correction' or corrects_event_id is not null)`; `check (review_status <> 'approved' or reviewed_by is not null or (method = 'qr' and reviewed_at is not null))` — since migration 5 an automatic scan records `reviewed_at` without a human reviewer, while a manual approval still needs `reviewed_by`.
- Indexes: `(person_id, event_at desc)`; `(event_at)`; `(review_status)` where `pending_review`.
- RLS: scanner INSERT via `private.record_gate_scan()` only; manual INSERT `security`, `receptionist`, `admin`. SELECT `admin`, `security`, `principal`, self, verified parent. UPDATE only review columns by `security`/`admin`. DELETE none — corrections are new rows.
- **Review default:** the column default is `pending_review`, but `record_gate_scan()` inserts `approved` when the device token is valid, the card is active and unexpired, and the person is active. Only manual entries stay pending, so daily attendance is not silently empty. Implemented in migration 5: the automatic row carries `reviewed_at` and a null `reviewed_by`, which the adjusted approval CHECK permits for `method = 'qr'` only.

#### `attendance_daily` — one row per person per day

| Column | Type | Null | Default | Constraints |
|---|---|---|---|---|
| id | uuid | no | `gen_random_uuid()` | PK |
| person_id | uuid | no | — | FK `people(id)` |
| attendance_date | date | no | `current_date` | no CHECK on `now()` (see note); trigger allows today and yesterday only |
| first_in_at | timestamptz | yes | — | |
| last_out_at | timestamptz | yes | — | |
| worked_minutes | integer | yes | — | `check (worked_minutes >= 0)` |
| status | text | no | `'absent'` | check in (`present`,`late`,`half_day`,`absent`,`leave`,`holiday`) |
| source | text | no | `'derived'` | check in (`derived`,`manual`) |
| confirmed_by | uuid | yes | — | FK `people(id)`; required for `manual` |
| remarks | text | yes | — | |
| created_at / updated_at | timestamptz | no | `now()` | |

- Constraints: unique `(person_id, attendance_date)` (gap 9); `check (last_out_at is null or first_in_at is null or last_out_at >= first_in_at)`; a BEFORE trigger enforces the date window, because `current_date` is not immutable.
- Indexes: unique `(person_id, attendance_date)`; `(attendance_date, status)`.
- RLS: SELECT self, verified parent, `is_staff()` (teachers only for enrolled students); INSERT/UPDATE `admin`, `security`, `principal`, `receptionist`; DELETE none. Normal writes go through `private.rebuild_attendance_daily()`.

#### `attendance_class_records` — per student, per slot, per date

| Column | Type | Null | Default | Constraints |
|---|---|---|---|---|
| id | uuid | no | `gen_random_uuid()` | PK |
| class_subject_id | uuid | no | — | FK `class_subjects(id)` |
| timetable_slot_id | uuid | yes | — | FK `timetable_slots(id)`; required for scheduled periods |
| session_date | date | no | `current_date` | no CHECK on `now()` (see note); trigger rejects future dates |
| period_no | smallint | yes | — | copied from the slot by trigger |
| student_person_id | uuid | no | — | FK `people(id)` |
| status | text | no | — | check in (`present`,`absent`,`late`,`leave`,`excused`) |
| marked_by | uuid | no | — | FK `people(id)` |
| marked_at | timestamptz | no | `now()` | |
| remarks | text | yes | — | |
| created_at / updated_at | timestamptz | no | `now()` | |

- Constraints: unique `(class_subject_id, session_date, period_no, student_person_id)` with `nulls not distinct`, so ad-hoc periods cannot duplicate; trigger checks the student is enrolled in that section for the session; trigger checks the marker is the assigned teacher or `is_admin_or_principal()`; trigger rejects a future `session_date`.
- Indexes: `(student_person_id, session_date)`; `(class_subject_id, session_date)`; `(marked_by, marked_at)`.
- RLS: SELECT student own, verified parent, teacher for own `class_subject_id`, `is_admin_or_principal()`; INSERT/UPDATE teacher for own subject within 7 days of `session_date`, `is_admin_or_principal()` any time; DELETE none. Every UPDATE writes `audit_log` through the trigger.
- Reporting uses a derived view `public.attendance_class_summary` (subject, section, month) declared `security_invoker = true`; its columns and aggregation rule are in the C3 implementation notes below.

#### C3 implementation notes — scan path and summary view

Migration 5, `cms/supabase/migrations/20261129160000_attendance_scan_and_summary.sql`, implements the two pieces step 4 deferred. It was re-run twice on the throwaway local PostgreSQL cluster (31/31 checks) and applied to the live `cms` project on 2026-11-29 (9/9 read-only checks, no rows written).

- `private.record_gate_scan(p_device_token text, p_card_token text, p_event_type text default 'check_in', p_device_meta jsonb default null)` returns `(event_id, person_id, event_type, event_at, review_status, duplicate)`. It is `security definer` with `search_path = ''`, hashes both presented tokens with SHA-256 and compares only the digests. It requires a device whose `status = 'active'` and `api_key_hash` matches, a card with `status = 'active'` and `expires_at > now()` whose person is active, `p_event_type` in (`check_in`,`check_out`), and a per-device limit of 120 scans in a rolling minute (a database-only setting, `cms.gate_scan_rate_limit`, may lower or raise it). A repeat of the same person/device/event_type within 60 seconds returns the earlier row with `duplicate = true`; otherwise the event is inserted `approved` with `reviewed_at` set and `reviewed_by` null, `last_seen_at` is refreshed, and `private.rebuild_attendance_daily()` rebuilds that `Asia/Karachi` day. A `correction` can never come from a scanner.
- `public.record_gate_scan(...)` is a pass-through wrapper because PostgREST exposes `public` only. It is executable by `anon` and `authenticated` (a gate scanner has no user account); the private function is executable by neither. Direct table writes remain impossible: no policy grants a `method = 'qr'` insert.
- Automatic approval needs no human reviewer, so the approval CHECK now reads `review_status <> 'approved' or reviewed_by is not null or (method = 'qr' and reviewed_at is not null)`. Every manual approval still needs `reviewed_by`.
- `public.attendance_class_summary` (`security_invoker = true`) aggregates `attendance_class_records` per `class_subject` and month: `session_id`, `class_id`, `section_id`, `class_subject_id`, `class_name`, `section_name`, `subject_code`, `subject_name`, `summary_month`, `records_total`, `student_count`, `present_count`, `absent_count`, `late_count`, `leave_count`, `excused_count` and `attendance_percent` (`present + late` over all rows). Because the invoker's RLS applies, a teacher aggregates only their own `class_subject`, a student or verified parent only that student's rows, and `security` gets nothing.
- Not in this step: a holiday calendar, camera/biometric capture, a scheduled job, and enforcement of the late/grace rule in the class register (the rule value exists since migration 6, but the register does not read it yet). Biometrics stay deferred (Part H item 9).

#### Policy settings — typed, versioned rules

Migration 6, `cms/supabase/migrations/20261129170000_policy_settings.sql`, adds the settings layer every later step needs. It was applied twice to the throwaway local cluster (56/56 checks) and to the live `cms` project on 2026-11-29 (18/18 read-only checks).

`setting_definitions` is the typed registry: `setting_key` (dotted lowercase), `value_type` (`integer`, `numeric`, `boolean`, `text`, `json`), optional `unit`, `min_value`/`max_value`, optional `allowed_values`, `is_public` and a description. A composite unique key `(setting_key, value_type)` lets the value table carry a foreign key, so a value cannot claim a type its definition does not declare.

`setting_values` holds one row per policy version: `setting_key` + `value_type`, exactly one typed value column (`value_int`, `value_numeric`, `value_boolean`, `value_text`, `value_json`), `effective_from` (inclusive), `effective_to` (exclusive, null = in force), a required `change_reason`, `created_by` and `created_at`. Two triggers protect it:

- `setting_values_validate` checks the declared range, allowed text values, the pinned timezone and, for `academic.grading_scale`, that the JSON is an array of 2–30 contiguous bands covering 0–100 with `min`, `max`, `grade` and `gpa`. It also refuses any overlap with another version of the same key, under a per-key advisory lock so two concurrent admin writes cannot both pass.
- `setting_values_guard` refuses DELETE and any change to the key, type, start date, author or creation time; only the value, reason and end date may change. Every write is audited by `private.fn_audit_row()`.

Reads: `private.setting_value(key, as_of)` returns the typed value in force on a Karachi business date (default today) or null, and `private.setting_int`, `setting_numeric`, `setting_boolean`, `setting_text` refuse a value whose JSON type does not match — a mis-seeded key fails loudly instead of being silently ignored. `public.current_policy_settings` (`security_invoker = true`) joins the registry to today's version for the app.

Writes: `private.set_policy_setting(key, value, effective_from, reason)` and its public wrapper are the only client path. It requires an active `admin` or `principal`, rejects an unknown key, a wrong JSON type, a fractional integer and a start date in the past, closes the previous open version at the new start date, and corrects the current version in place when the new version starts today. Accounting may read the discount ceiling but not raise it.

Time: `private.business_timezone()` pins `Asia/Karachi` and `private.business_date(timestamptz)` is the only timestamptz-to-business-date conversion; `record_gate_scan()` now rebuilds through it.

RLS: `anon` has no privilege on either table. `authenticated` may SELECT; `setting_values` shows a non-staff caller only keys whose definition is `is_public` (grading scale, due dates, late grace, timezone), and the internal limits (scan rate, duplicate window, discount ceiling) stay staff-only. There is no client INSERT/UPDATE/DELETE grant at all.

Seeded on 2026-11-29: `institution.business_timezone` = `Asia/Karachi`; `attendance.gate_scan_rate_limit` = 120/min/device; `attendance.duplicate_scan_window_seconds` = 60; `attendance.late_grace_minutes` = 15; `academic.grading_scale` = A+ 90–100 down to F 0–40; `fees.invoice_due_days` = 14; `fees.default_due_day` = 10; `fees.discount_limit_percent` = 10.00.

Trade-offs and limits of this step:

- The late-grace value is still seeded but not yet consumed by the class register (step 6). The due-date values are now consumed by migration 7: `fees.invoice_due_days` fills `student_invoices.due_date` and `fees.default_due_day` fills a monthly `fee_structures.due_day`. `record_gate_scan()` consumes the rate limit and duplicate window, replacing the old `cms.gate_scan_rate_limit` GUC so there is one source of truth.
- Policy is institution-wide in phase 1. A per-class or per-department override needs its own scope columns and review, not a JSON bag.
- No scheduler: forward-dating a version is explicit, and "today" is always resolved in Karachi, never the database server's UTC date.

### C4. Fees, invoices, payments, expenses

#### `fee_categories`

`id` PK; `code` text unique uppercase; `name` text unique; `description` text; `is_active` boolean default true; timestamps.

RLS: SELECT authenticated; writes `admin`, `accountant`, `principal`.

#### `fee_structures`

| Column | Type | Null | Default | Constraints |
|---|---|---|---|---|
| id | uuid | no | `gen_random_uuid()` | PK |
| session_id | uuid | no | — | FK `academic_sessions(id)` |
| class_id | uuid | no | — | FK `classes(id)` |
| fee_category_id | uuid | no | — | FK `fee_categories(id)` |
| amount | numeric(14,2) | no | — | `check (amount > 0)` |
| frequency | text | no | — | check in (`one_time`,`monthly`,`per_term`,`annual`) |
| due_day | smallint | yes | — | `check (due_day is null or due_day between 1 and 28)`; `check (frequency <> 'monthly' or due_day is not null)` |
| effective_from | date | no | `current_date` | |
| effective_to | date | yes | — | `check (effective_to is null or effective_to > effective_from)` |
| is_active | boolean | no | `true` | |

- Constraints: unique `(session_id, class_id, fee_category_id, effective_from)`.
- RLS: SELECT authenticated (students and parents read only their own class through a view); writes `admin`, `accountant`, `principal`.

#### `student_invoices`

| Column | Type | Null | Default | Constraints |
|---|---|---|---|---|
| id | uuid | no | `gen_random_uuid()` | PK |
| student_person_id | uuid | no | — | FK `people(id)` |
| session_id | uuid | no | — | FK `academic_sessions(id)` |
| invoice_no | text | no | sequence-based | unique, `check (invoice_no ~ '^INV-[0-9]{4}-[0-9]{6}$')` |
| issue_date | date | no | `current_date` | |
| due_date | date | no | — | `check (due_date >= issue_date)` |
| subtotal | numeric(14,2) | no | — | `check (subtotal >= 0)` |
| discount_amount | numeric(14,2) | no | `0` | `check (discount_amount >= 0 and discount_amount <= subtotal)` |
| fine_amount | numeric(14,2) | no | `0` | `check (fine_amount >= 0)` |
| total_amount | numeric(14,2) | no | generated stored | `subtotal - discount_amount + fine_amount`, `check (total_amount >= 0)` |
| status | text | no | `'draft'` | check in (`draft`,`issued`,`partially_paid`,`paid`,`void`) |
| generation_key | text | yes | — | unique; prevents duplicate monthly invoices |
| void_reason | text | yes | — | required when void |
| voided_by | uuid | yes | — | FK `people(id)` |
| created_by | uuid | no | — | FK `people(id)` |
| created_at / updated_at | timestamptz | no | `now()` | |

- Constraints: unique `invoice_no`; unique `generation_key` where not null; `check (status <> 'void' or (void_reason is not null and voided_by is not null))`; `status` is recomputed by trigger from allocations, so direct client writes to `status`, `subtotal` and `total_amount` are revoked. Invoices start as `draft`, and `private.issue_invoice()` is the only path from `draft` to `issued`: it verifies that `sum(invoice_items.amount) = subtotal` and that the student holds the `student` role.
- Indexes: `(student_person_id, status)`; `(session_id, status)`; `(due_date)` where `status <> 'paid'`.
- RLS: SELECT student own, verified parent, `admin`, `accountant`, `principal`; INSERT `admin`, `accountant` or `private.generate_invoices(session, class, category)`; UPDATE only void through `private.void_invoice()` with a reason; DELETE none. Teachers and security get no access.

#### `invoice_items`

`id` PK; `invoice_id` FK cascade; `fee_category_id` FK nullable; `fee_structure_id` FK nullable; `description` text at most 200; `amount numeric(14,2) > 0`; unique `(invoice_id, fee_category_id, description)`.

- RLS: mirrors `student_invoices` (own/child/admin/accountant). Items are editable only while the invoice is `draft`; after issue they are locked, and the issue function compares `sum(amount)` with `subtotal` so the printed total always matches its lines.

#### `payments`

| Column | Type | Null | Default | Constraints |
|---|---|---|---|---|
| id | uuid | no | `gen_random_uuid()` | PK |
| student_person_id | uuid | no | — | FK `people(id)` — whose fee this settles |
| paid_by_person_id | uuid | yes | — | FK `people(id)` — payer (parent/guardian) when different |
| receipt_no | text | no | sequence-based | unique, `check (receipt_no ~ '^RCP-[0-9]{4}-[0-9]{6}$')` |
| amount | numeric(14,2) | no | — | `check (amount > 0)` |
| payment_method | text | no | — | check in (`cash`,`bank_transfer`,`card`,`cheque`,`online`,`other`) |
| reference_no | text | yes | — | required for non-cash methods (trigger) |
| paid_at | timestamptz | no | `now()` | no CHECK on `now()` (see note); trigger rejects future timestamps beyond one day |
| received_by | uuid | no | — | FK `people(id)` |
| status | text | no | `'received'` | check in (`received`,`cleared`,`bounced`,`reversed`,`void`) |
| notes | text | yes | — | |
| created_at / updated_at | timestamptz | no | `now()` | |

- **No `invoice_id`** — this is the gap 4 answer.
- **Time sanity:** `now()` is not immutable, so the future-timestamp guard lives in a BEFORE trigger rather than a CHECK constraint.
- Constraints: unique `receipt_no`; `check (payment_method in ('cash','cheque') or reference_no is not null)`; `check (paid_by_person_id is null or paid_by_person_id <> student_person_id)` — a student paying their own fee leaves `paid_by_person_id` null.
- Indexes: `(student_person_id, paid_at desc)`; `(status, paid_at)`; `(received_by, paid_at)`.
- RLS: SELECT student own, verified parent, `admin`, `accountant`, `principal`; INSERT `admin`, `accountant`; UPDATE only status transitions to `bounced`, `void` or `reversed` through functions. Amount, receipt number and student are never updatable (column-level revoke). DELETE none.

#### `payment_allocations`

| Column | Type | Null | Default | Constraints |
|---|---|---|---|---|
| id | uuid | no | `gen_random_uuid()` | PK |
| payment_id | uuid | no | — | FK `payments(id)` |
| invoice_id | uuid | no | — | FK `student_invoices(id)` |
| allocated_amount | numeric(14,2) | no | — | `check (allocated_amount <> 0)`; negative means reversal |
| reversal_id | uuid | yes | — | FK `payment_reversals(id)`; required when negative |
| allocated_by | uuid | no | — | FK `people(id)` |
| allocated_at | timestamptz | no | `now()` | |

- Constraints: unique `(payment_id, invoice_id, reversal_id)` with `nulls not distinct`; `check (allocated_amount > 0 or reversal_id is not null)`; trigger invariants: net allocations for a payment stay between `0` and `payments.amount`; net allocation for an invoice stays between `0` and `invoice.total_amount`; every allocation's `invoice.student_person_id` equals `payments.student_person_id` (a parent paying for a child still records the child as the student); void payments and void invoices accept no new positive allocation.
- Who may allocate is an RLS question, not a data question: the accountant or admin inserts through `private.allocate_payment()`, and a verified parent can pay (and therefore allocate to) only their child's invoices.
- Indexes: `(payment_id)`; `(invoice_id)`.
- RLS: SELECT same visibility as `payments`; INSERT `admin`, `accountant` through `private.allocate_payment()`; no UPDATE or DELETE (a reversal is a new negative row). Clients cannot insert allocations directly: insert is revoked and granted only to the function owner.

#### `payment_reversals`

| Column | Type | Null | Default | Constraints |
|---|---|---|---|---|
| id | uuid | no | `gen_random_uuid()` | PK |
| payment_id | uuid | no | — | FK `payments(id)` |
| amount | numeric(14,2) | no | — | `check (amount > 0)`; trigger caps at the payment amount minus amounts already reversed |
| reason | text | no | — | `check (length(btrim(reason)) >= 10)` |
| status | text | no | `'pending'` | check in (`pending`,`approved`,`rejected`) |
| requested_by | uuid | no | — | FK `people(id)` |
| approved_by | uuid | yes | — | FK `people(id)`; `check (approved_by <> requested_by)` |
| approved_at | timestamptz | yes | — | required when approved |
| created_at | timestamptz | no | `now()` | |

- Constraints beyond the table: `sum(amount)` of approved reversals for one payment never exceeds `payments.amount`; the resulting negative allocation never pushes the invoice's net allocation below zero (a part-reversal must target an invoice that still holds enough allocated money).
- Indexes: `(payment_id)`; `(status)` where `pending`.
- RLS: SELECT `admin`, `accountant`, `principal`; INSERT `accountant`, `admin`; approve `is_admin_or_principal()` through `private.approve_reversal()`, which writes the negative allocation and sets the payment status to `reversed`. DELETE none.

#### `expense_categories`

`id` PK; `name` text unique; `is_active` boolean. RLS: SELECT `admin`, `accountant`, `principal`; writes `admin`, `principal`. Replaces the blueprint's free-text `expenses.category` so reports group correctly.

#### `expenses`

| Column | Type | Null | Default | Constraints |
|---|---|---|---|---|
| id | uuid | no | `gen_random_uuid()` | PK |
| voucher_no | text | no | sequence-based | unique |
| expense_category_id | uuid | no | — | FK `expense_categories(id)` |
| description | text | no | — | length at most 500 |
| amount | numeric(14,2) | no | — | `check (amount > 0)` |
| expense_date | date | no | `current_date` | no CHECK on `now()` (see note); trigger rejects future dates |
| paid_to | text | yes | — | payee name |
| payment_method | text | no | — | same check as `payments` |
| reference_no | text | yes | — | |
| status | text | no | `'draft'` | check in (`draft`,`pending_approval`,`approved`,`paid`,`void`) |
| created_by | uuid | no | — | FK `people(id)` |
| approved_by | uuid | yes | — | FK `people(id)`; `check (approved_by is null or approved_by <> created_by)` |
| approved_at | timestamptz | yes | — | |
| void_reason | text | yes | — | |

- Constraints: `check (status not in ('approved','paid') or approved_by is not null)`; trigger blocks edits once `status = 'paid'`; a BEFORE trigger rejects future `expense_date`.
- Indexes: `(expense_date desc)`; `(status)`; `(expense_category_id, expense_date)`.
- RLS: SELECT/INSERT `admin`, `accountant`; approve `is_admin_or_principal()`; DELETE none. Teachers and parents have no access.

### C5. Academic approval workflow

#### `academic_submissions`

| Column | Type | Null | Default | Constraints |
|---|---|---|---|---|
| id | uuid | no | `gen_random_uuid()` | PK |
| submission_type | text | no | — | check in (`result`,`exam_paper`,`academic_change`) |
| entity_type | text | no | — | check in (`exam`,`exam_paper`,`marks`,`student_profile`,`enrollment`) |
| entity_id | uuid | no | — | no FK (polymorphic); validated by trigger per `entity_type` |
| title | text | no | — | at most 200 |
| submitted_by | uuid | no | — | FK `people(id)` |
| submitted_at | timestamptz | no | `now()` | |
| status | text | no | `'pending'` | check in (`pending`,`approved`,`rejected`,`returned`,`published`,`cancelled`) |
| current_stage | text | no | — | check in (`teacher`,`coordinator`,`vice_principal`,`principal`) |
| content_hash | text | no | — | 64-char hex, recomputed by trigger from the entity snapshot |
| version | integer | no | `1` | |
| published_at | timestamptz | yes | — | |
| created_at / updated_at | timestamptz | no | `now()` | |

- The hash is what makes gap 6 enforceable: any edit to the underlying result or marks changes `content_hash`, so every stored approval becomes detectably stale.
- Indexes: `(status, current_stage)`; `(submitted_by, submitted_at)`; `(entity_type, entity_id)`.
- RLS: SELECT submitter, approvers assigned at the current or a prior stage, `is_admin_or_principal()`; INSERT by role for each `submission_type`; UPDATE only through `private.submit_decision()` and `private.publish_submission()`; DELETE none.

#### `academic_approval_steps`

| Column | Type | Null | Default | Constraints |
|---|---|---|---|---|
| id | uuid | no | `gen_random_uuid()` | PK |
| submission_id | uuid | no | — | FK `academic_submissions(id)` on delete cascade |
| stage | text | no | — | same check as `current_stage` |
| assigned_role | text | no | — | check in (`teacher`,`coordinator`,`vice_principal`,`principal`) |
| assigned_person_id | uuid | yes | — | FK `people(id)`; null means any holder of the role |
| decision | text | no | `'pending'` | check in (`pending`,`approved`,`rejected`,`returned`) |
| decision_by | uuid | yes | — | FK `people(id)` |
| decision_at | timestamptz | yes | — | |
| comments | text | yes | — | required when not approved (trigger) |
| content_hash_at_decision | text | yes | — | required when decision is not pending |
| created_at | timestamptz | no | `now()` | |

- Constraints: unique `(submission_id, stage)`; `check (decision = 'pending' or (decision_by is not null and decision_at is not null and content_hash_at_decision is not null))`; `check (decision <> 'rejected' or comments is not null)`; `check (decision_by is null or decision_by <> (select submitted_by from academic_submissions where id = submission_id))` — a teacher cannot approve their own submission (gap 7).
- Indexes: `(submission_id)`; `(assigned_person_id, decision)` where `decision = 'pending'`; `(assigned_role, decision)`.
- RLS: SELECT submission participants and `is_admin_or_principal()`; INSERT by `private.create_approval_chain()`; UPDATE only by the assigned approver through `private.submit_decision()`; DELETE none.

#### `academic_change_logs`

`id` PK; `submission_id` FK cascade; `field_name` text at most 100; `old_value` text; `new_value` text; `changed_by` FK people; `changed_at` timestamptz default `now()`.

RLS: SELECT submission participants and `is_admin_or_principal()`; INSERT via trigger only (no client insert); UPDATE and DELETE none.

### C6. Cross-cutting

#### `audit_log`

| Column | Type | Null | Default | Constraints |
|---|---|---|---|---|
| id | uuid | no | `gen_random_uuid()` | PK |
| actor_person_id | uuid | yes | — | FK `people(id)` (null for system jobs) |
| action | text | no | — | `insert`,`update`,`delete`,`login`,`export`,`publish`,`reverse` |
| entity_type | text | no | — | table or domain name |
| entity_id | uuid | yes | — | |
| reason | text | yes | — | |
| before | jsonb | yes | — | column whitelist only, never passwords or tokens |
| after | jsonb | yes | — | same whitelist |
| created_at | timestamptz | no | `now()` | |

- Append-only. A trigger (`private.fn_audit_row()`) is attached to `marks`, `student_invoices`, `payments`, `payment_allocations`, `expenses`, `attendance_class_records`, `person_roles`, `parent_student_links` and `academic_submissions`.
- Indexes: `(entity_type, entity_id, created_at desc)`; `(actor_person_id, created_at desc)`; `(created_at)`.
- RLS: SELECT `is_admin_or_principal()` only; INSERT/UPDATE/DELETE denied to every client role. The trigger writes as a restricted owner with `search_path = ''`.

#### Sequence and number generation

Sequences `invoice_no_seq`, `receipt_no_seq`, `voucher_no_seq`, `admission_no_seq`; formats `INV-YYYY-NNNNNN`, `RCP-YYYY-NNNNNN`, `EXP-YYYY-NNNNNN`. Gaps in a sequence are acceptable (drafts, rollbacks); duplicates are not, hence the unique constraints. Never derive a number from `count(*)`.

---

## Part D — RLS policy matrix (summary)

| Table | Read | Write | Notes |
|---|---|---|---|
| `profiles` | self, admin/principal | invite function only | no client insert |
| `people` | `can_view_person` | admin, receptionist; self limited columns | contacts restricted |
| `student_profiles` | self, verified parent, teacher of that student, admin/principal | admin, receptionist | accountant via view |
| `staff_profiles` | self, admin/principal | admin | directory view for others |
| `person_roles` | self, admin/principal | admin via function | no self-grant |
| `parent_student_links` | parent, student, admin/receptionist/principal | admin, receptionist; verify by staff | verified only for portal |
| structure tables | authenticated | admin/principal | timetable scoped by section |
| `attendance_gate_events` | staff subset, self, parent | scanner function; manual security/receptionist | append-only |
| `attendance_daily` | self, parent, staff | admin/security/receptionist/principal or rebuild function | one row per day |
| `attendance_class_records` | self, parent, own teacher, admin/principal | own teacher within 7 days, admin/principal | audited updates |
| `fee_structures` | authenticated (own class via view) | admin/accountant/principal | |
| `student_invoices` | self, parent, admin/accountant/principal | admin/accountant; issue/void via function | status derived |
| `invoice_items` | same as invoice | admin/accountant while draft | locked after issue |
| `payments` | self, parent, admin/accountant/principal | admin/accountant; status via function | no invoice_id |
| `payment_allocations` | same as payments | function only | invariants by trigger |
| `payment_reversals` | admin/accountant/principal | request accountant; approve admin/principal | separation of duties |
| `expenses` | admin/accountant/principal | admin/accountant; approve admin/principal | |
| `marks` | student/parent published only; teacher own subject; admin/principal | draft/submit teacher; approve admin/principal; publish function | versioned |
| `assignments` / submissions | enrolled student, own teacher, admin/principal | student own; teacher grades own subject | column grants |
| `academic_submissions` / steps / logs | participants, admin/principal | decisions through functions | hash invalidation |
| `audit_log` | admin/principal | none (trigger only) | append-only |

Every policy targets `authenticated`; no policy targets `anon`. Tables holding personal or money data are additionally revoked from `anon` at table level, so a missing policy fails closed.

---

## Part E — Invariants enforced in the database (gap 7)

| # | Invariant | Mechanism |
|---|---|---|
| 1 | Only principal-approved submissions publish | `private.publish_submission()` checks the latest approved step and hash match before writing `published_at` |
| 2 | A teacher cannot approve their own submission | check constraint on `decision_by` against `academic_submissions.submitted_by` |
| 3 | Published marks are not directly editable | trigger plus column grants; changes only through an admin function that writes `audit_log` |
| 4 | Approvals are invalidated by later edits | `content_hash` versus `content_hash_at_decision` |
| 5 | A payment never exceeds what is owed | allocation trigger caps invoice net allocation at `total_amount` |
| 6 | Allocations never exceed the payment | allocation trigger caps the payment sum at `payments.amount` |
| 7 | Money rows are reversed, never deleted | no DELETE policies; `payment_reversals` plus a negative allocation |
| 8 | One attendance row per person per day | unique `(person_id, attendance_date)` |
| 9 | One active session and one active enrollment per session | partial unique indexes |
| 10 | Invoice and receipt numbers are unique | unique constraints fed by sequences |
| 11 | Parents see only verified children | `private.parent_of()` requires `verification_status = 'verified'` |
| 12 | Staff roles cannot be self-assigned | `granted_by <> person_id` in the grant function and RLS |
| 13 | A teacher is not booked twice in the same day/period | trigger on `timetable_slots` compares the teacher's other slots for that session, day and period |
| 14 | Reversals never exceed the payment | trigger sums approved reversals per payment and caps the negative allocation at the invoice's net balance |
| 15 | Roll numbers are unique per session/class/section | unique index on `enrollments(session_id, class_id, section_id, roll_no)` where `roll_no is not null` |
| 16 | An invoice cannot be issued with mismatched lines | `private.issue_invoice()` compares `sum(invoice_items.amount)` to `subtotal` and only then sets `issued` |
| 17 | At most one policy version is in force per key on any business date | overlap trigger on `setting_values` comparing `daterange(effective_from, effective_to)` under a per-key advisory lock |
| 18 | Policy cutoffs and attendance days use one business calendar | `private.business_timezone()` pins `Asia/Karachi`; `private.business_date()` is the only date conversion |

---

## Part F — Implementation order (steps 1–4c applied to the `cms` project)

1. `private` schema, helper functions, `set_updated_at`, `audit_log` and its trigger.
2. `people`, `profiles`, `person_roles`, `parent_student_links`, `student_profiles`, `staff_profiles`. Applied except `student_profiles`/`staff_profiles`, which needed `academic_sessions`, `classes` and `sections` and therefore landed with step 3.
3. Academic structure: sessions, classes, sections, subjects, `class_subjects`, `timetable_slots`, `enrollments`, plus `student_profiles`/`staff_profiles` and the `teaches_subject`/`teaches_student`/`can_view_person` helpers. Applied 2026-11-29.
4. Attendance: devices, ID cards, gate events, daily, class records, rebuild function. Applied 2026-11-29, completed the same day by step 4b (`20261129160000_attendance_scan_and_summary.sql`): `private.record_gate_scan()` with its public wrapper, the automatic-approval constraint and the `attendance_class_summary` view. Step 4c (`20261129170000_policy_settings.sql`) adds the typed, effective-dated policy registry, the Karachi business-date helpers and `public.set_policy_setting()`, and moves the gate scan's rate limit and duplicate window into policy. The attendance increment is complete; fees (step 5) are applied by migration 7 (`20261129180000_fees.sql`), which consumes the policy settings seeded in step 4c.
5. Fees: categories, structures, invoices, items, payments, allocations, reversals, expenses.
6. Academic workflow: exams, papers, marks, assignments, submissions, approval steps, change logs.
7. RLS policies per table, then negative tests with seeded accounts.
8. Only then invoice and marks UI.

Each step is its own migration, its own review, and is tested on the **separate** `cms` Supabase project. Nothing is applied to the AIOU LMS project. The owner created that project on 2026-11-29 and connected it to Vercel. Steps 1–4 (`20261129120000_foundation.sql`, `20261129130000_identity_and_access.sql`, `20261129140000_academic_structure.sql`, `20261129150000_attendance.sql`) are applied to the live project as of 2026-11-29, each after being re-run cleanly on a throwaway local PostgreSQL 16.2 cluster and then checked read-only on the live project. ERP migration files never live in `/supabase/migrations`, which belongs to the LMS.

## Part G — Test plan for RLS (to run at implementation time)

- Two students, two parents (one verified, one pending), two teachers (different subjects), one accountant, one principal, one security user and one admin.
- For every table: owner can read; an unrelated student gets zero rows; a teacher gets only own `class_subject` rows; the accountant gets money tables but not marks; security gets attendance but not money; a parent with a `pending` link gets nothing.
- Negative writes: student inserts own marks; teacher publishes marks; teacher approves own submission; accountant edits a payment amount; admin deletes an invoice; parent allocates a payment. Each must fail.
- Invariant tests: over-allocation, over-payment, duplicate invoice for the same `generation_key`, duplicate daily attendance, edit after publish, stale approval hash.
- Concurrency: two simultaneous allocations against one invoice must not exceed `total_amount` (test with two sessions).

## Part H — Adoption record (2026-11-29)

The owner accepted the recommended defaults below and asked for the Part C review. These are **plan decisions**; they authorise no schema or code.

| # | Question | Adopted default |
|---|---|---|
| 1 | Scope | **Single campus in phase 1.** No `campus_id`; if a second campus is added later, it is a separate schema review, not a config flag. |
| 2 | Roles | `coordinator` is a real role. Default chain: teacher → coordinator → principal, with `vice_principal` available as an optional substitute step. Role and stage lists include `coordinator`. |
| 3 | Fines and discounts | Invoice-level amounts (as specified), never category lines. Accountant may apply a discount up to an institution-set limit; anything above needs `principal` approval. The limit is a settings value (`fees.discount_limit_percent`, seeded at 10% in migration 6), not hardcoded. |
| 4 | Parent verification | Office documents/counter verification only in phase 1. `otp_sms` stays disabled until a paid SMS provider is approved and funded. |
| 5 | Attendance edit window | Teachers may edit class attendance for 7 days after `session_date`; after that only `admin`/`principal`. Gate-event corrections stay with `security`/`admin`. |
| 6 | Marks publishing | Per exam: all papers of an exam publish together; students see nothing until the exam is published. `withheld` marks stay hidden even after publish. |
| 7 | Fee generation | Batch by session + class + category, run manually by the accountant in phase 1 (no scheduler). `generation_key` blocks duplicates; each run is reviewable before issue. |
| 8 | Data retention | Proposed: money and audit rows 7 years after the last transaction; attendance 3 years after the student leaves; drafts and rejected links deleted on review. Must be confirmed against the institution's own records policy and applicable Pakistani law before launch. |
| 9 | Camera/biometric phase | Deferred indefinitely. Any future use needs a consent table, a retention rule and a documented impact assessment before the first face template is stored. |

### Results of the Part C table-by-table review

Fixed in this revision:

1. **Roll number moved** from `student_profiles` to `enrollments`, because a roll number is per session and the old placement blocked reuse of roll `01` in a new session.
2. **Invoice status default** changed from `issued` to `draft`, which the line-item lock already assumed; issuing is now an explicit, validated function.
3. **Gate-scan review default clarified** so valid device scans are approved automatically and daily attendance is not empty by construction.
4. **Non-immutable CHECK constraints removed** (`now()`/`current_date` comparisons on birth date, paid time, attendance date, session date, expense date); those checks move to BEFORE triggers.
5. **Coordinator role added** to the role and stage lists so gap 2's adopted approval chain is expressible.
6. **Payment-allocation invariant corrected**: the same-student rule needs no parent exception, because the payment already records the child as `student_person_id`; parent rights are an RLS concern.
7. **Reversal caps added**: total reversals per payment and the negative allocation per invoice are both bounded.
8. **`fee_structures` monthly rule** now enforced by a CHECK rather than prose (`frequency <> 'monthly' or due_day is not null`).
9. **Marks RLS dependency documented**: the teacher policy needs an `exists` join through `exam_papers` to `class_subjects`.
10. **Two invariants added** (teacher timetable conflict, invoice line/subtotal match), plus roll and reversal invariants in Part E.

Resolved since: the discount limit is now the seeded policy `fees.discount_limit_percent` (10%), changeable by an admin/principal through `set_policy_setting()` without a migration. Still open: the retention periods (item 8), and the seeded late-grace and due-date values are defaults the institution must confirm before the fee and register code enforces them.

**Implementation update (2026-11-29):** the owner created the isolated Supabase project (`cms`) and connected it to Vercel. Migration 1 — `cms/supabase/migrations/20261129120000_foundation.sql` (extensions, `private` schema, `set_updated_at`, append-only `audit_log`) — was applied to the live project, and migration 2 (`20261129130000_identity_and_access.sql`) followed it after the same two-run local check plus an 81-check local suite and 22 live checks. It was instead applied twice to a throwaway local PostgreSQL 16.2 cluster dressed as Supabase (`anon`, `authenticated`, `service_role`, plus Supabase's default `GRANT ALL` on new public tables): the re-run changed nothing, and `anon`/`authenticated` were refused on every privilege, with RLS alone still returning zero rows even while a `SELECT` grant existed for the test. Its publishable key is client-safe by design; the service-role key and database password must never enter the repository, this chat, or a Vercel client-side environment variable.
