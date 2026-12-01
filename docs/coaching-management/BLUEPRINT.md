# AIOU Coaching Management System — Product Blueprint

This document captures the supplied coaching-management workflow proposal. It is a design reference; current implementation status is documented in [`cms/README.md`](../../cms/README.md).

## 1. Product scope

- Single coaching academy / organization.
- Responsive web application.
- Supabase + PostgreSQL as the proposed data platform.
- QR and manual attendance.
- Manual cash/bank fee recording; no payment gateway in the initial scope.
- AI/camera attendance only as a later, separately approved phase.
- Teacher → Principal → Coaching Admin academic approval.

## 2. Attendance

### QR attendance
1. Student or staff member presents an ID card.
2. An authorized scanner reads the QR token.
3. The server validates the token and registered scanner.
4. Invalid and duplicate scans are rejected or flagged.
5. The event is recorded and reconciled into daily attendance.
6. Exceptions are reviewed by authorized staff.

The design proposes random 256-bit QR tokens stored only as SHA-256 hashes. Static printed QR codes can be photographed and shared; short-lived app-generated tokens are a stronger future option.

### Manual attendance
1. Teacher opens an assigned class and date.
2. The roster is loaded from current enrollments.
3. Teacher marks Present, Absent or Late.
4. The sheet is submitted with actor and timestamp.
5. Corrections require a reason and audit history.

QR events and class sheets must not silently overwrite one another. Mismatches should be surfaced for review.

## 3. Fees

Online payment gateway integration is out of scope for the initial design.

- Fee categories and fee structures.
- Student invoices and invoice line items.
- Manual cash, bank transfer, cheque or other approved payment records.
- Receipts, partial payments, outstanding balances and expenses.
- Payment allocations to invoices.
- Reversals with a reason and an authorizing person; financial rows are not physically deleted.

The proposal treats payments as student-level records and allocates them to invoices through a separate allocation table. Confirm this accounting model before schema work.

## 4. Academic approval workflow

Recommended state flow:

`draft → submitted → principal_approved → published`

1. **Teacher:** prepares and submits marks or another academic item.
2. **Principal:** approves or returns it with comments.
3. **Coaching Admin:** publishes only after Principal approval.

A teacher cannot approve their own submission. A content change after Principal approval must invalidate the old approval and require a fresh review. Published marks require a separate correction workflow and audit trail.

## 5. Roles and responsibilities

| Role | Main responsibility |
|---|---|
| Super Admin | System oversight |
| Coaching Admin | People, permissions, review and final publication |
| Principal | Academic review and approval |
| Teacher | Assigned-class attendance, marks and academic submissions |
| HR | Staff attendance and HR coordination |
| Accountant | Manual payments, receipts and financial reporting |
| Parent | View verified linked child's attendance, fees and published results |
| Student | View own permitted academic and account information |

A user may hold multiple roles if the authorization model explicitly allows it. Parents must only see children linked through a verified relationship.

## 6. Main application areas

- **Teacher:** assigned classes, attendance, assignments, marks entry, academic submissions and returned work.
- **Principal:** academic overview, attendance/performance reports, pending approvals and approval history.
- **Coaching Admin:** people and staff, scanner devices, attendance review, publication queue, permissions and audit logs.
- **Accountant:** fee structures, invoices, payment entry, receipts, outstanding dues, expenses and reports.
- **Parent:** linked children, attendance, invoices, payment history, published results and notices.

## 7. Roadmap proposed in the supplied blueprint

1. Identity, roles, permissions, RLS and audit logging.
2. Student/staff records, parent links, classes, subjects and sessions.
3. ID cards and QR attendance.
4. Teacher manual attendance and QR/manual conflict review.
5. Academic work, exams, marks and the three-stage approval process.
6. Manual fees, invoices, receipts, reversals and reports.
7. HR, communications and timetable.
8. Parent portal.
9. Explainable AI assistance with human review.
10. Optional camera attendance only after consent, privacy, accuracy and fallback requirements are approved.

## 8. Acceptance criteria

- Role-based access prevents access to another person's restricted records.
- Invalid/duplicate QR scans are rejected or flagged.
- Only assigned teachers can submit class attendance.
- Attendance corrections have reasons and audit history.
- Payments, allocations and invoice balances reconcile.
- Each confirmed payment has a unique receipt reference.
- Results cannot be published before both required approvals.
- Parents see only verified linked children.
- AI insights explain their evidence and allow human review.
- RLS and private file access are tested for every role.

**Implementation note:** this blueprint is not a migration instruction. Reconcile it with the existing `cms/` application and its actual database before changing production structures.
