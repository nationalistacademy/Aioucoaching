# Decisions and Open Gaps

This file separates the supplied design proposals from decisions that still need owner confirmation. Nothing here authorizes a production database change.

## Proposed resolutions

| Area | Proposed approach | Owner confirmation |
|---|---|---|
| Attendance granularity | Daily gate attendance for QR, plus separate per-class teacher sheets. Compare mismatches; never overwrite silently. | Confirm whether lesson/period-level tracking is required. |
| Parent links | Store pending, verified and revoked links; parents see data only through verified links. | Confirm admin verification workflow. |
| Payments | Payment belongs to a student; allocations apply it to one or more invoices. Unallocated funds remain visible as advance. | Confirm multi-invoice allocation. |
| Reversals | Separate reversal record with reason, reversing user and distinct authorizer. Never delete original payment. | Confirm authorization policy. |
| Approval invalidation | Store content version/hash with each approval. Changes after Principal approval return the submission for fresh review. | Confirm workflow states and exception handling. |
| Database enforcement | Use RLS, constraints and server-side functions. No client-side direct edits to sensitive payment, attendance or approval state. | Review against current CMS policies/helpers. |
| QR tokens | Random 256-bit token; store only SHA-256 hash; validate server-side against an active scanner. | Confirm static card risk is acceptable for phase one. |
| Audit | Append-only audit events for sensitive changes. | Confirm retention and access policy. |
| Camera attendance | Do not store biometric/face data until consent, retention, legal review and manual fallback are defined. | Explicit separate approval required. |

## Assumptions in the supplied draft

- PostgreSQL 15+.
- Attendance date timezone: `Asia/Karachi`.
- Proposed roles: `super_admin`, `coaching_admin`, `principal`, `teacher`, `hr`, `accountant`, `parent`, `student`.
- Supabase Auth supplies user identity.

These role names and the proposed `coaching` schema are **not confirmed to match the current CoMS database**. The existing app's `cms/README.md` documents a different current role model (including the database role `admin`). Do not introduce a parallel role/schema system without a reviewed migration plan.

## Still open in the supplied design

- Write functions and correction workflow for published marks.
- Report cards and paper patterns.
- HR leave/payroll and staff attendance rules.
- Timetable write paths.
- Notices/notifications write paths.
- Parent self-registration and verification.
- Storage buckets and private access policies.
- Role-specific SQL tests.

## Verification status

The uploaded `0001_core_draft.sql` and `0002_academics_draft.sql` were inspected as unexecuted drafts. They were **not added as migrations** because their schema and role assumptions are not reconciled with the current CoMS app/database. PostgreSQL execution, live-schema comparison and RLS tests remain unperformed.
