# College Management System — blueprint and ER diagram (planning only)

**Status:** plan adopted 2026-11-29. The isolated `cms` Supabase project now exists and migration 1 (`cms/supabase/migrations/20261129120000_foundation.sql`) is applied to it as of 2026-11-29, after being re-run cleanly on a throwaway local PostgreSQL 16.2 cluster; live RLS/grant checks passed. Migration 2 (`20261129130000_identity_and_access.sql`) is applied on top of it the same day: `people`, `profiles`, `person_roles`, `parent_student_links`, the RLS helpers, `private.fn_audit_row()` with its triggers, and the admin read policy on `audit_log`. Migration 3 (`20261129140000_academic_structure.sql`) is applied the same day: `academic_sessions`, `classes`, `sections`, `subjects`, `class_subjects`, `timetable_slots`, `enrollments`, plus `student_profiles`/`staff_profiles` and the `teaches_subject`/`teaches_student`/`can_view_person` helpers; a teacher now reads the students they teach. Migration 4 (`20261129150000_attendance.sql`) adds attendance: `id_cards`, `attendance_devices`, append-only `attendance_gate_events`, `attendance_daily`, `attendance_class_records` and `private.rebuild_attendance_daily()`. Migration 5 (`20261129160000_attendance_scan_and_summary.sql`) completes attendance: `private.record_gate_scan()` (hashed device token, active card, automatic approval, rate limit, duplicate suppression) with its public scanner wrapper, and the `attendance_class_summary` view. Migration 6 (`20261129170000_policy_settings.sql`) adds typed, effective-dated policy settings (`setting_definitions`, `setting_values`), admin/principal-only `public.set_policy_setting()`, typed policy resolvers, the `Asia/Karachi` `business_timezone()`/`business_date()` helpers and `current_policy_settings`; the gate scan now reads its rate limit and duplicate window from policy. Migration 7 (`20261129180000_fees.sql`) adds the fees increment (`fee_categories`, `fee_structures`, `student_invoices`, `invoice_items`, `payments`, `payment_allocations`, `payment_reversals`, `expense_categories`, `expenses`) with invoice issue/allocation/reversal functions consuming `fees.invoice_due_days`, `fees.default_due_day` and `fees.discount_limit_percent`. Exam tables do not exist yet. No application code, UI or deployment exists for this system.
**Filed:** 2026-11-29, from the owner's "Finalized Planning Blueprint". The ER diagram and gap list below are the source content, unchanged.
**Companion:** `docs/COLLEGE-MANAGEMENT-SYSTEM-SCHEMA-SPEC.md` — recommended answers to gaps 1–4 and a field-by-field schema specification (types, constraints, indexes, foreign keys, RLS). Its migrations live under `cms/supabase/migrations/` and are applied only to the separate `cms` Supabase project.

## Where this sits in the repository

The repository currently holds three distinct things:

1. **AIOU Coaching public product** — Blogger site, `p/` and `post/` sources, free student tools in `tools/`, academic library. This is the current top-level mission (`docs/ADSENSE-READINESS-AUDIT.md`).
2. **AIOU student LMS** — `lms/` pages backed by Supabase Auth + RLS, with migrations in `supabase/migrations/`. Deprioritized, not to be expanded without an explicit request.
3. **College management system (this document)** — an institutional operations product: people and ID cards, gate/QR and per-class attendance, fees, invoices, payments and expenses, and result/exam/academic-change approval workflows.

This blueprint is **not** the AIOU student LMS and must not be implemented inside it. The AIOU LMS stores course enrolment, lessons, quizzes and scores for AIOU learners; this system stores institutional staff/student operations and money. They have different users, different data sensitivity and different retention rules.

**Proposed, pending owner confirmation:** implement this in its own Supabase project (or equivalent) with separate credentials, never by adding tables to the AIOU LMS project referenced by `lms/supabase-config.js`.

## Non-negotiables before any schema work

- No table, migration or RLS policy is added to the existing AIOU LMS Supabase project for this system.
- Gaps 1–4 below change table shapes and must be answered before the field-by-field specification.
- The specification must include exact types, constraints, indexes, foreign keys and RLS policies per table, plus the server-side functions that enforce approval and money rules.
- No real student, staff, guardian, payment or biometric/camera data is committed, seeded into Git, or used in tests. Test fixtures must be synthetic.
- No deployment, provider project creation or production data change without explicit owner authorization. `AGENTS.md` priority 6 still applies: the Blogger/AdSense mission comes first.
- QR/ID-card and any future camera/biometric phase needs a consent record and retention rule before any personal identifier is stored (gap 10).

## Source diagram

Source: the "Finalized Planning Blueprint". No code, no database changes.
Types below are **proposed placeholders** so the diagram renders. They are not the final schema spec.
Tables marked `stub` are referenced by the blueprint but their columns were not provided ("previous database catalogue").

```mermaid
erDiagram
    profiles {
        uuid id PK "stub - auth user profile"
    }
    students {
        uuid id PK "stub"
    }
    classes {
        uuid id PK "stub"
    }
    academic_sessions {
        uuid id PK "stub"
    }

    people {
        uuid id PK
        text person_type
        uuid profile_id FK
        text full_name
        text status
    }
    id_cards {
        uuid id PK
        uuid person_id FK
        text qr_token_hash
        timestamptz issued_at
        timestamptz expires_at
        text status
    }
    attendance_devices {
        uuid id PK
        text device_name
        text device_type
        text location
        text status
    }
    attendance_events {
        uuid id PK
        uuid person_id FK
        timestamptz event_at
        text event_type "check_in, check_out, correction"
        text method "qr, manual"
        uuid device_id FK
        uuid recorded_by FK
        text review_status
    }
    attendance {
        uuid id PK
        uuid person_id FK
        date attendance_date
        timestamptz check_in_at
        timestamptz check_out_at
        text method "qr, manual"
        text status
        uuid source_event_id FK
        uuid marked_by FK
        text remarks
    }

    fee_categories {
        uuid id PK
        text name
        text description
    }
    fee_structures {
        uuid id PK
        uuid class_id FK
        uuid session_id FK
        uuid fee_category_id FK
        numeric amount
        text frequency
    }
    student_invoices {
        uuid id PK
        uuid student_id FK
        text invoice_no
        date issue_date
        date due_date
        numeric total_amount
        text status
    }
    invoice_items {
        uuid id PK
        uuid invoice_id FK
        uuid fee_category_id FK
        text description
        numeric amount
    }
    payments {
        uuid id PK
        uuid invoice_id FK
        text receipt_no
        numeric amount
        text payment_method
        text reference_no
        timestamptz paid_at
        uuid received_by FK
        text status
    }
    payment_allocations {
        uuid id PK
        uuid payment_id FK
        uuid invoice_id FK
        numeric allocated_amount
    }
    expenses {
        uuid id PK
        text category
        text description
        numeric amount
        date expense_date
        uuid approved_by FK
    }

    academic_submissions {
        uuid id PK
        text submission_type "result, exam_paper, academic_change"
        text entity_type
        uuid entity_id
        uuid submitted_by FK
        timestamptz submitted_at
        text status
        text current_stage
    }
    academic_approval_steps {
        uuid id PK
        uuid submission_id FK
        text stage
        text assigned_role
        uuid assigned_user_id FK
        text decision
        uuid decision_by FK
        timestamptz decision_at
        text comments
    }
    academic_change_logs {
        uuid id PK
        uuid submission_id FK
        text field_name
        text old_value
        text new_value
        uuid changed_by FK
        timestamptz changed_at
    }

    profiles ||--o| people : "profile_id"
    people ||--o{ id_cards : "person_id"
    people ||--o{ attendance_events : "person_id"
    attendance_devices ||--o{ attendance_events : "device_id"
    people ||--o{ attendance : "person_id"
    attendance_events ||--o| attendance : "source_event_id"
    profiles ||--o{ attendance_events : "recorded_by"
    profiles ||--o{ attendance : "marked_by"

    classes ||--o{ fee_structures : "class_id"
    academic_sessions ||--o{ fee_structures : "session_id"
    fee_categories ||--o{ fee_structures : "fee_category_id"
    students ||--o{ student_invoices : "student_id"
    student_invoices ||--o{ invoice_items : "invoice_id"
    fee_categories ||--o{ invoice_items : "fee_category_id"
    student_invoices ||--o{ payments : "invoice_id"
    payments ||--o{ payment_allocations : "payment_id"
    student_invoices ||--o{ payment_allocations : "invoice_id"
    profiles ||--o{ payments : "received_by"
    profiles ||--o{ expenses : "approved_by"

    profiles ||--o{ academic_submissions : "submitted_by"
    academic_submissions ||--o{ academic_approval_steps : "submission_id"
    academic_submissions ||--o{ academic_change_logs : "submission_id"
    profiles ||--o{ academic_approval_steps : "decision_by"
    profiles ||--o{ academic_change_logs : "changed_by"
```

## Gaps to resolve before the field-by-field schema spec

The original gap list is preserved below. The gap 1–4 recommendations in `docs/COLLEGE-MANAGEMENT-SYSTEM-SCHEMA-SPEC.md` were adopted by the owner on 2026-11-29, and the separate `cms` Supabase project was created afterwards; its migrations are written under `cms/supabase/migrations/` and never in this repository's LMS `supabase/` folder.

These are things the blueprint implies but does not yet define. Each one will change the schema if left open.

1. **Attendance granularity.** `attendance` has one row per person per date, but manual attendance is per assigned class and date. It needs `class_id` (and `section_id` / `subject_id` / `period` if you track per lesson). Decide: daily gate attendance (QR) and per-class attendance (manual) may need two tables, not one.
2. **Missing core tables.** `students`, `staff`, `classes`, `sections`, `subjects`, `academic_sessions`, `enrollments`, `exams`, `marks` and `assignments` are referenced but not defined. The "previous catalogue" was not part of this document.
3. **Parent links.** There is no `parent_student_links` table (with verification status), yet the Parent portal requires "verified linked children".
4. **Redundant payment link.** `payments.invoice_id` and `payment_allocations` both link a payment to an invoice. Pick one: either a payment belongs to one invoice, or it is allocated across invoices through `payment_allocations` (then drop `payments.invoice_id`).
5. **Reversals.** "Never delete, reverse with a reason" needs either a `payment_reversals` table or reversal rows that reference the original payment, plus a reason and an authorizer.
6. **Approval invalidation.** "Any change after Principal approval invalidates it" needs a content version or hash on the submission, stored on each approval step, so a stale approval can be detected by the database.
7. **Rules enforced in the database, not the UI.** Examples: only `principal_approved` submissions can be published; a teacher cannot approve their own submission; published marks are not directly editable. These belong in RLS policies, constraints and server-side functions.
8. **QR token design.** A static printed QR can be photographed and shared. Decide between a static signed token (hashed in `id_cards`, bound to registered scanners and rate-limited) and a short-lived token generated by a student/staff app.
9. **Uniqueness and money rules.** Unique `invoice_no` and `receipt_no` (from sequences), one `attendance` row per person per date (or per class), `numeric` money columns with checks that payments never exceed what is owed.
10. **Audit log and camera data.** The audit log table is mentioned but not defined. For the later camera phase, biometric data needs a consent table and a retention rule before any face data is stored.

## Gap resolutions (adopted 2026-11-29; planning only)

| Gap | Recommendation | Where |
|---|---|---|
| 1 Attendance granularity | Three tables: `attendance_gate_events` (append-only scans), `attendance_daily` (one row per person per day, derived), `attendance_class_records` (per student per slot per date) | Schema spec Part A |
| 2 Missing core tables | `people` as the identity spine with `student_profiles`, `staff_profiles`, `person_roles`; plus sessions, classes, sections, subjects, `class_subjects`, `timetable_slots`, `enrollments`, exams/papers/marks, assignments/submissions | Schema spec Part A and C |
| 3 Parent links | `parent_student_links` with `verification_status`; only `verified` links grant portal access; staff verifies in phase 1 | Schema spec Part A and C |
| 4 Double payment link | Drop `payments.invoice_id`; `payment_allocations` is the only payment-to-invoice link, with reversal rows instead of deletes | Schema spec Part A and C |

Gaps 5–10 are addressed inside the spec because money and approval tables cannot be specified without them: reversals, approval hash invalidation, DB-enforced rules, hashed QR tokens, uniqueness/money checks, and audit/consent.

## Suggested next step

The field-by-field specification is at `docs/COLLEGE-MANAGEMENT-SYSTEM-SCHEMA-SPEC.md` and the plan is adopted. Implementation now follows Part F one step at a time: migration 1 (`private` schema, helpers, `audit_log`) is drafted, then identity tables, academic structure, attendance, fees and the exam/approval workflow, each with its RLS policies and negative tests.

## Open owner decisions

- [x] Gap 1–4 answers — adopted 2026-11-29 (three attendance tables; `people` identity spine; verified `parent_student_links`; allocations-only payment link).
- [ ] Separate provider project vs. any reuse of existing infrastructure (separate is recommended).
- [ ] Whether this system is staff-only, or also exposes student and parent portals in the first phase.
- [x] Single campus in phase 1 (adopted); multi-campus would need a separate schema review.
- [x] Approval chain teacher → coordinator → principal (vice principal optional) (adopted); reversals requested by accountant, approved by principal/admin.
- [ ] Data retention periods and consent wording still to confirm (proposed values in schema spec Part H; camera/biometric phase deferred indefinitely).
- [x] Parent verification by office documents in phase 1; paid SMS OTP deferred (adopted).
