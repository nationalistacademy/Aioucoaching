# Coaching Management System — Proposed ER Diagram

This is a conceptual diagram derived from the supplied design package. It is not a schema contract and is not guaranteed to match the current `cms/` database.

```mermaid
erDiagram
    profiles ||--o| people : profile
    people ||--o{ id_cards : owns
    people ||--o{ attendance_events : records
    attendance_devices ||--o{ attendance_events : scans
    people ||--o{ attendance : has
    attendance_events ||--o| attendance : reconciles

    academic_sessions ||--o{ classes : contains
    classes ||--o{ sections : contains
    classes ||--o{ fee_structures : priced_by
    academic_sessions ||--o{ fee_structures : applies_to
    students ||--o{ enrollments : enrolls
    sections ||--o{ enrollments : includes
    subjects ||--o{ class_subjects : assigned
    staff ||--o{ class_subjects : teaches

    students ||--o{ student_invoices : billed
    student_invoices ||--o{ invoice_items : contains
    payments ||--o{ payment_allocations : allocated
    student_invoices ||--o{ payment_allocations : settled_by
    payments ||--o| payment_reversals : reversed

    academic_submissions ||--o{ academic_approval_steps : reviewed
    academic_submissions ||--o{ academic_change_logs : tracks
    people ||--o{ parent_student_links : parent
    students ||--o{ parent_student_links : child
    profiles ||--o{ audit_log : performs
```

## Proposed entity groups

- **Identity:** profiles, people, students, staff, user roles, parent/student links.
- **Academics:** academic sessions, classes, sections, subjects, teacher assignments, enrollments, exams, result sheets, marks, grading, assignments.
- **Attendance:** ID cards, scanner devices, immutable attendance events, daily attendance, class attendance sheets and entries.
- **Finance:** fee categories/structures, invoices, line items, payments, allocations, reversals and expenses.
- **Governance:** academic submissions, approval steps, change logs and append-only audit log.

## Important gaps

1. Decide whether attendance is per day, per lesson/period, or both.
2. Confirm whether one payment may cover several invoices.
3. Define published-mark correction and report-card workflows.
4. Define file-storage buckets and per-role access policies.
5. Define parent self-registration and verification.
6. Confirm QR token lifetime and scanner registration rules.
7. Set biometric consent and retention requirements before any camera/face data is collected.

The supplied SQL drafts were intentionally not copied into the repository as executable migrations: they need reconciliation with the current CMS schema first.
