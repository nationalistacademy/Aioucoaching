# Unifiedtransform as a Feature Reference

The supplied package reviewed the public feature list and migration/table catalogue of Unifiedtransform. Its source code was not copied.

## What it provides

Unifiedtransform is an open-source school-management application built with Laravel 8 and MySQL, licensed GPL-3.0. Its feature catalogue includes users/roles, sessions, semesters, classes, sections, courses, attendance, parent information, exams, marks, grading, notices, events, syllabi, routines, assignments and promotions.

## Gaps relative to the CoMS proposal

The supplied comparison identified areas requiring additional design beyond that feature list:

- QR ID cards and scanner validation.
- Manual fee ledger, invoices, receipts, allocations and reversals.
- Three-stage Teacher → Principal → Coaching Admin approval.
- Verified parent-child relationships.
- Audit logging and database-enforced publication controls.

## Architecture considerations

The supplied review notes that Unifiedtransform's Laravel 8 / PHP 7.4 baseline is end-of-life and that deploying it would require a supported-stack upgrade and ongoing PHP hosting. It also notes that copying GPL-3.0 code into a combined distributed product carries licence obligations; the code was not copied into this repository.

The recommended direction in the supplied comparison was to use its feature list as a checklist and implement original functionality in the existing CoMS stack, rather than importing the Laravel codebase.

## Feature mapping proposed by the supplied package

| Unifiedtransform concept | Proposed CoMS concept |
|---|---|
| School sessions / semesters | Academic sessions / terms |
| Classes / sections / courses | Classes / sections / subjects and teacher assignments |
| Users and permissions | Supabase Auth, people, roles and RLS |
| Parent information | Verified parent-student links |
| Attendance | QR events, daily attendance and class sheets |
| Exams / marks / grading | Exams, result sheets, marks and grading rules |
| Notices / events | Notices and events |
| Syllabi / routines / assignments | Syllabi, routines and assignments |
| Promotions | Enrollment/promotion workflow |
| No equivalent in catalogue | ID cards, QR scanning, fee ledger, reversals, audit and three-stage approvals |

This is a design comparison, not a security or compatibility certification of Unifiedtransform or the current CoMS.
