# College Management System — Finalized Planning Blueprint

Decisions confirmed · Single college · Web application · **Planning only — no code.**

Source: owner-supplied blueprint. Stored here unchanged in substance. The companion file `ER-DIAGRAM.md` turns it into a diagram and lists open gaps.

The four operational decisions are incorporated into the architecture. The system will support both QR and manual attendance, manual fee collection, camera attendance in a later phase, and a three-stage academic approval workflow.

## 1. Confirmed decisions

| Area                 | Final decision                                                 |
| -------------------- | -------------------------------------------------------------- |
| Attendance           | QR scanning + teacher/manual attendance                        |
| Fee collection       | Manual cash/bank payment entry                                 |
| AI camera attendance | Later phase, after QR attendance is stable                     |
| Academic approvals   | Teacher submits → Principal approves → College Admin publishes |
| College scope        | Single college                                                 |
| Platform             | Responsive web application                                     |
| Backend              | Supabase + PostgreSQL recommended                              |

## 2. Updated database structure

The previous database catalogue remains the foundation. The following changes make it consistent with the confirmed workflows.

### A. Attendance — QR and manual

| Table                | Important fields                                                                                                                   | Purpose                                |
| -------------------- | ---------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------- |
| `people`             | `id`, `person_type`, `profile_id`, `full_name`, `status`                                                                           | Common identity for students and staff |
| `id_cards`           | `id`, `person_id`, `qr_token_hash`, `issued_at`, `expires_at`, `status`                                                            | ID card and QR identity                |
| `attendance_devices` | `id`, `device_name`, `device_type`, `location`, `status`                                                                           | Registered QR scanners                 |
| `attendance_events`  | `id`, `person_id`, `event_at`, `event_type`, `method`, `device_id`, `recorded_by`, `review_status`                                 | Original scan/manual events            |
| `attendance`         | `id`, `person_id`, `attendance_date`, `check_in_at`, `check_out_at`, `method`, `status`, `source_event_id`, `marked_by`, `remarks` | Final daily attendance                 |

`method` supports `qr` and `manual`. `event_type` supports `check_in`, `check_out` and `correction`.

**QR workflow**

1. Student or staff member presents their ID card.
2. Authorized scanner reads the QR code.
3. Server validates the token and scanner device.
4. Duplicate and invalid scans are checked.
5. The attendance event is saved.
6. The final attendance record is created or updated.
7. Exceptions can be reviewed by authorized staff.

**Manual workflow**

1. Teacher opens an assigned class and date.
2. System displays the enrolled students.
3. Teacher marks Present, Absent or Late.
4. Teacher submits the attendance sheet.
5. The system records who submitted it and when.
6. Corrections require a reason and are recorded in the audit log.

A manual attendance entry should not silently overwrite an existing QR event. Conflicts should be flagged for review.

### B. Fee management — manual payments

Online payment gateway integration is excluded from the initial scope.

| Table                 | Important fields                                                                                                 | Purpose                                  |
| --------------------- | ---------------------------------------------------------------------------------------------------------------- | ---------------------------------------- |
| `fee_categories`      | `id`, `name`, `description`                                                                                      | Tuition, admission, exam, transport etc. |
| `fee_structures`      | `id`, `class_id`, `session_id`, `fee_category_id`, `amount`, `frequency`                                         | Approved fee rules                       |
| `student_invoices`    | `id`, `student_id`, `invoice_no`, `issue_date`, `due_date`, `total_amount`, `status`                             | Student fee bills                        |
| `invoice_items`       | `id`, `invoice_id`, `fee_category_id`, `description`, `amount`                                                   | Individual charges                       |
| `payments`            | `id`, `invoice_id`, `receipt_no`, `amount`, `payment_method`, `reference_no`, `paid_at`, `received_by`, `status` | Manual payment records                   |
| `payment_allocations` | `id`, `payment_id`, `invoice_id`, `allocated_amount`                                                             | Payment allocation                       |
| `expenses`            | `id`, `category`, `description`, `amount`, `expense_date`, `approved_by`                                         | College expenses                         |

Supported manual payment methods: cash, bank transfer, cheque, other approved method.

**Fee workflow**

1. Accountant creates or generates the invoice.
2. Student or parent receives the fee details.
3. Accountant records the payment after verifying the cash/bank transaction.
4. System generates a receipt.
5. Outstanding balance is recalculated.
6. Accountant can view paid, partially paid and overdue invoices.
7. Corrections and cancellations are audited.

Payment records should not be physically deleted. Incorrect payments should be reversed with a reason and an authorized record of the correction.

### C. Academic approvals — three-stage process

A teacher's submission will not immediately become an official result.

| Table                     | Important fields                                                                                                          | Purpose                                  |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------- |
| `academic_submissions`    | `id`, `submission_type`, `entity_type`, `entity_id`, `submitted_by`, `submitted_at`, `status`, `current_stage`            | Tracks academic items requiring approval |
| `academic_approval_steps` | `id`, `submission_id`, `stage`, `assigned_role`, `assigned_user_id`, `decision`, `decision_by`, `decision_at`, `comments` | Approval history                         |
| `academic_change_logs`    | `id`, `submission_id`, `field_name`, `old_value`, `new_value`, `changed_by`, `changed_at`                                 | Tracks changes during review             |

`submission_type` may include `result`, `exam_paper` and `academic_change`.

**Approval stages**

1. **Stage 1 — Teacher submits.** Teacher enters marks or prepares the academic item and submits it for review. (Submitted)
2. **Stage 2 — Principal reviews and approves.** Principal checks marks, completeness, class/subject allocation and supporting details. Can approve or return for correction. (Principal approval)
3. **Stage 3 — College Admin publishes.** College Admin performs the publication action. The result becomes visible to authorized parents and students only after publication. (Published)

Recommended statuses: `draft → submitted → principal_approved → published`.

Alternative outcomes: `returned_for_correction`, `rejected`, `withdrawn`.

A returned submission goes back to the teacher with comments. Any change after Principal approval should invalidate that approval and require a fresh review.

**Important:** the final result publication and the underlying marks should be protected from direct edits. Any post-publication correction must use a separate correction workflow with a full audit trail.

## 3. Updated role responsibilities

| Role          | Attendance                                      | Fees                               | Academic approvals             |
| ------------- | ----------------------------------------------- | ---------------------------------- | ------------------------------ |
| Super Admin   | System oversight                                | System oversight                   | System oversight               |
| College Admin | Manage and review                               | Manage permissions and reports     | Final publication              |
| Principal     | Monitor and review                              | View reports                       | Approve or return              |
| Teacher       | Mark assigned classes manually; view QR records | —                                  | Submit marks and academic work |
| HR            | Staff attendance                                | Payroll coordination               | —                              |
| Accountant    | —                                               | Record payments and issue receipts | —                              |
| Parent        | View linked child's attendance                  | View linked child's fee status     | View published results         |

The Accountant cannot publish academic results. Teachers cannot publish their own submissions. Parents cannot modify attendance, fee or result records.

## 4. Updated page structure

- **Teacher dashboard:** My Classes, QR Attendance Overview, Manual Attendance, Attendance History, Assignments, Marks Entry, Academic Submissions, Returned Submissions.
- **Principal dashboard:** College Academic Overview, Attendance Reports, Student Performance, Pending Academic Approvals, Submission Review, Return for Correction, Approval History.
- **College Admin dashboard:** College Overview, Students and Staff, QR Device Management, Attendance Review, Academic Publication Queue, Published Results, User and Permission Management, Audit Logs.
- **Accountant dashboard:** Fee Overview, Fee Structures, Student Invoices, Manual Payment Entry, Payment Receipts, Partial Payments, Outstanding Dues, Expenses, Financial Reports.
- **Parent dashboard:** Linked Children, Daily Attendance, Attendance History, Fee Invoices, Payment History, Receipts, Published Results, Notices.

## 5. Updated development roadmap

1. **Foundation and security:** authentication, profiles, roles, permissions, PostgreSQL schema, RLS and audit logging.
2. **College and people management:** student/staff records, parent relationships, classes, subjects, academic sessions, common `people` identity records.
3. **ID cards and QR attendance:** QR token issuance, scanner registration, validation, attendance events, duplicate prevention and review.
4. **Manual attendance:** teacher class sheets, bulk marking, late/absent statuses, corrections and QR/manual conflict review.
5. **Academic management and approval:** assignments, marks, exams, paper patterns, Teacher → Principal → College Admin workflow and publication.
6. **Manual fee management:** fee structures, invoices, cash/bank entries, receipts, partial payments, reversals and reports.
7. **HR and communication:** staff attendance, leave, payroll, notices, notifications and timetable.
8. **Parent portal:** child linking, attendance, fees, assignments, notices and published results.
9. **AI services:** AI assistant, explainable student-monitoring insights and exam-paper generation.
10. **Camera attendance:** optional face-verification integration after consent, privacy, accuracy and manual fallback testing.

## 6. Final acceptance criteria

| Module                 | Must pass                                                      |
| ---------------------- | -------------------------------------------------------------- |
| Login and roles        | Users cannot access another role's restricted pages or records |
| QR attendance          | Invalid tokens and duplicate scans are rejected or flagged     |
| Manual attendance      | Only assigned teachers can submit attendance for their classes |
| Attendance corrections | Every correction has a reason and audit history                |
| Fee management         | Invoice totals, payments and outstanding balances reconcile    |
| Receipts               | Each confirmed payment has a unique receipt reference          |
| Academic approvals     | Results cannot be published before both approvals              |
| Parent portal          | Parent only sees verified linked children                      |
| AI monitoring          | Insights explain the evidence and allow human review           |
| Data security          | RLS and private file access are tested with different roles    |

## 7. Project status

| Item                | Status                                                  |
| ------------------- | ------------------------------------------------------- |
| Scope and platform  | Finalized — single college, web application             |
| Attendance          | Finalized — QR + manual; camera later                   |
| Fees                | Finalized — manual cash/bank recording                  |
| Academic approval   | Finalized — Teacher → Principal → College Admin         |
| Backend             | Recommended — Supabase + PostgreSQL                     |
| Implementation      | Not started — planning document only; no code or database changes |

Recommended next planning deliverable: a detailed ER diagram and a field-by-field schema specification (data types, constraints, indexes, foreign keys and RLS policies). See `ER-DIAGRAM.md`.
