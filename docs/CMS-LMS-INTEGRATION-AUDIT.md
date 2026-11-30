# AIOU Coaching CMS + LMS Integration Audit

**Audit date:** 2026-11-30  
**Repository:** `nationalistacademy/Aioucoaching`  
**Working branch:** `feat/cms-lms-integration-phase0`  
**Purpose:** Complete the existing AIOU Coaching CMS/LMS work in this repository. This is an integration and completion effort, not a new product.

## Owner direction and non-goals

- Continue in the existing `Aioucoaching` repository.
- Complete the existing CMS/LMS functionality before adding unrelated features.
- The existing integrated Digital Academy direction is to use the AIOU Coaching LMS and its existing Supabase project as the long-term academy platform.
- Do not create a new standalone KPI application, parallel CMS/LMS product, or new Supabase project.
- Preserve existing student accounts, AIOU catalogue records, academic records, submissions, authentication, RLS, and role boundaries.
- Do not switch production client configuration, run production migrations, alter Auth settings, migrate/delete records, merge, or deploy without separate explicit approval.
- Keep the current CMS source as the reference for already-built academy operations until its required functionality has been safely reconciled with the integrated LMS.

## 1. Existing applications and Supabase projects

| Repository area | Current purpose | Supabase project |
|---|---|---|
| `lms/` | Student learning portal: sign-in, dashboard, course/lesson pages, quizzes, results and admin authoring; Vercel project `aiou-coaching`, root `lms/`, intended domain `https://aiou-coaching.vercel.app` | `tjfqkawhojobdartjoki` (AIOU Coaching) |
| `cms/` | Staff/admin academy operations: people, academic setup, learning/assessment, attendance, finance, transcript import, student portal and notifications; Vercel project `aioucoaching`, root `cms/` | `rumigitmputjpemgwpza` (CMS) |

Both projects were observed as `ACTIVE_HEALTHY` during this read-only audit. They are currently separate databases and do not share a Supabase Auth user store. This is an integration boundary, not a reason to create another project.

## 2. AIOU Coaching LMS project inventory

The `tjfqkawhojobdartjoki` project contains existing public data that must be preserved:

- `profiles`, `students`, `semesters`, `academic_records`
- `courses` (153 catalogue rows), `aiou_programmes` (169 rows), `aiou_programme_courses` (225 rows)
- `aiou_official_sources` (42 rows), grading schemes/rules and academic calendar
- `study_plans`, `attendance_logs`, `assignment_submissions`, `question_bank`, `fees`
- `cms_import_jobs`, `academic_sync_audit`
- Private `student_registration_codes`

The full schema inventory also found a populated schema definition (currently zero application rows) named `college`, with existing structures for academic sessions, programmes, class sections, subjects, people, students, staff, guardians, class enrollments, ID cards, gate/class attendance, fee structures, invoices, payments, exams, marks, academic submissions, approval steps, change logs and audit logs. This schema was not visible in the earlier public-only inventory and must be included in all future design work.

### Important course-catalogue contract

The existing `public.courses` table is the AIOU catalogue. Its primary key is `bigint`; its fields include `course_code`, `course_title`, `programme`, `level`, `credit_hours`, `assessment_rules`, `source_url`, `verified_at` and `is_published`.

Do not rename, drop, or repurpose this table. Do not assume it has the legacy LMS fields `title`, `description`, or `published`, or UUID IDs.

## 3. Current LMS frontend/database mismatch

The existing `lms/*.html` pages still expect a legacy learning-delivery contract:

| Page | Current database dependencies in code |
|---|---|
| `dashboard.html` | `courses`, `enrollments`, `lessons`, `lesson_progress`, `course_announcements` |
| `course.html` | `courses`, `enrollments`, `lessons`, `quizzes` |
| `lesson.html` | `lessons`, `lesson_progress` |
| `admin.html` | `profiles`, `courses`, `quizzes`, `quiz_questions`; RPC `set_quiz_question_key` |
| `quiz.html` | `quizzes`, `quiz_questions`; RPC `submit_quiz_attempt` |
| `quiz-result.html` | `quiz_attempts` |

The required public learning-delivery tables above were not present in the AIOU project's public table inventory. The `college` schema supplies useful administration structures, but it does not by itself satisfy the current lesson/progress/quiz page contract.

**Implementation rule:** first reconcile each page with the actual canonical schema. Prefer additive, clearly named learning-delivery tables and secure RPCs. Keep AIOU catalogue records separate from academy-authored course content. Never blindly switch the LMS URL/key or create duplicate `courses` tables.

## 4. Existing CMS functionality to preserve and reconcile

The current `cms/` application already has staff sign-in and role-aware sections for:

- People, staff, students and student portal
- Academic sessions, classes/sections, subjects and timetable
- Course syllabi, assignments, exams, submissions, grading, marks approval/locking and result summaries
- Attendance and tutor workspace
- Fees, invoices, payments and finance operations
- AIOU transcript import, review and approval-based academic-record synchronization
- Private Notifications Center

The CMS Supabase project has corresponding public tables, including `people`, `profiles`, `person_roles`, `enrollments`, `course_enrollments`, `course_assignments`, `course_exams`, `course_assessment_marks`, `assignment_submissions`, `grading_scales`, `course_marks_audit`, finance tables and `notifications`.

The recent database-trigger notification automation is part of the existing CMS backend. Preserve it; do not replace it with a frontend-only button workflow or duplicate notification system. Its event coverage and Notifications Center must be validated together during integration.

## 5. Security observations from the connected projects

These are existing advisor findings, not claims that every finding is exploitable. They require review and re-checking before a production release.

### AIOU Coaching LMS project

- Leaked-password protection is disabled.
- `public.admin_update_student_details(uuid,jsonb)` is reported as an authenticated-executable SECURITY DEFINER function.
- Three functions in `college` have mutable search paths.
- Multiple permissive RLS policy warnings exist across the `college` and public catalogue/student tables.

### CMS project

- Leaked-password protection is disabled.
- Public/anon execution warnings exist for `record_gate_scan` and `rls_auto_enable`.
- Authenticated execution warnings exist for several SECURITY DEFINER workflows, including payment allocation/reversal, access context, invoice issue/void, gate scan and policy setting.
- Multiple permissive policy warnings exist for course assessment, assignments, exams, syllabi and grading scales.

Do not “fix” these by broadly revoking all function access or changing SECURITY DEFINER to INVOKER without reviewing each function body, caller, grant and RLS contract. Preserve intended trusted workflows and narrow only unnecessary access.

## 6. Delivery order

### Phase 0 — compatibility and source-of-truth audit
1. Map every LMS and CMS page to its tables, views, RPCs, storage buckets and RLS policies.
2. Identify canonical identity, student, programme, course catalogue, class/enrollment, academic-record, finance and notification entities.
3. Reconcile the CMS project's existing operations model with the LMS project's existing public and `college` schemas.
4. Review Auth roles, function grants, SECURITY DEFINER routines, storage policies and advisor findings.
5. Prepare additive migrations and a rollback/data-preservation plan. Test away from production before any cutover.

### Phase 1 — integrated academy foundation
- One coherent sign-in/profile/role experience.
- Student profile and verified AIOU identity linking.
- Staff/tutor/admin access based on trusted authorization, not UI visibility.
- AIOU programme/course catalogue connected to academy course offerings and enrollments.
- Student and staff dashboards using real records.

### Phase 2 — learning delivery
- Course content, lessons, progress and announcements.
- Quiz authoring, private answer keys, server-side grading and student-only result history.
- Assignment publication, submissions, review and feedback.
- Notifications generated from database events and displayed in the existing Notifications Center.

### Phase 3 — academic coaching
- CMS PDF import, field-level review and approval-based profile/academic sync.
- Semester history, grading-scheme-aware GPA/CGPA and study planner.
- Capstone and internship report milestones, supervisor review and version history.
- Basic similarity feedback with clear limits; no Turnitin-equivalence claims and no contract cheating.

### Phase 4 — release readiness
- Two-student isolation tests, staff-role tests and forbidden-write tests.
- Browser/E2E checks for every core workflow.
- Urdu/English, RTL/LTR, mobile, accessibility and low-bandwidth checks.
- Re-run Supabase advisors and verify notifications from real events.
- Separate approval before production migration, configuration cutover, merge or deployment.

## 7. Explicit exclusions

- No standalone KPI product or parallel dashboard system.
- No new Supabase project or paid service.
- No destructive table rename/drop or blind data copy.
- No production schema/auth/data changes, merge, or deployment as part of this audit.
- No claim that browser/E2E or live-event testing has passed until observed.

## Immediate next implementation task

Complete the detailed page-to-schema/RPC/storage/RLS dependency map for both existing applications, then implement the first additive compatibility migration and adapt the LMS pages to the existing AIOU catalogue without changing production configuration.


## 8. Additional frontend, grants and identity findings

A second read-only pass checked table grants, RLS policies, storage buckets and the active Edge Functions.

### Identity and student linking

- `public.handle_new_user()` creates a `profiles` row from Auth user metadata. The database role defaults to `student`; the role constraint allows only `student` and `admin`.
- The active `student-registration` Edge Function (version 5) already supports one-time code validation, admin issuance and linking a verified Auth account to an existing `students` row. The private code table and helper functions are not directly exposed to browser roles.
- Before this branch, the LMS sign-up/login flow did not route an unlinked student through that existing registration workflow.
- This branch now adds `lms/link-student.html` and `lms/student-access.html`, routes unlinked student profiles from the dashboard to the link page, routes admin profiles to the admin workspace, and adds an admin-only role check to the existing admin page. The admin access page issues codes through the existing Edge Function; it does not create a second registration database or store plaintext codes.
- The Edge Function has an explicit CORS allow-list including `https://aiou-coaching.vercel.app`, `https://aioun-coaching.vercel.app` and Blogger. The intended LMS Vercel domain is included; GitHub Pages is not.
- The current sign-up flow still permits account creation before a student record is linked. The dashboard gate now prevents an unlinked student from entering the student dashboard until the one-time code is redeemed.

### Grants and RLS alignment

RLS policies alone do not grant table privileges. The active LMS project has several policy/grant combinations that need deliberate reconciliation:

- `public.profiles` has authenticated SELECT but no direct UPDATE grant; profile edits must use a trusted server-side flow.
- `public.students` has authenticated SELECT/DELETE but no INSERT/UPDATE grant. An existing public-submit RLS policy therefore does not by itself enable anonymous inserts. Keep this closed unless a reviewed registration workflow explicitly needs it.
- `public.question_bank` has a published-row SELECT policy but no authenticated table SELECT grant, so the current browser cannot read it. Do not grant broad SELECT on the existing table until answer-key exposure is addressed; use a public question projection that omits `correct_answer` and a protected grading path.
- `public.fees` is currently admin-only through its grants and policies; student self-view is not implemented in the current public schema.
- The `profile-photos` and `student-submissions` storage buckets are private. Their observed limits are 2 MiB for profile photos and 10 MiB for student submissions, with explicit MIME allow-lists.

### Existing test harness alignment

The original `tests/lms-security.spec.js` targeted legacy public `enrollments`, `quiz_attempts` and `quiz_answers` tables that are absent from the active AIOU public schema. This branch retargets the real-account checks to current `profiles`, `students`, `academic_records`, `study_plans`, `assignment_submissions`, `attendance_logs`, `cms_import_jobs`, `fees` and `question_bank` access boundaries. Quiz-attempt and score-tampering tests remain deferred until the learning-delivery schema exists. A real-account run still requires dedicated non-production student/admin accounts and GitHub Actions secrets.

## 9. Phase 1 linked identity implementation (source-only follow-up)

The owner selected **one linked student experience while preserving both existing CMS/LMS projects**. A follow-up feature branch adds the first cross-project identity bridge:
- CMS staff can issue a one-time code for an existing active CMS student record from `cms/student-linking.html`.
- The verified LMS student redeems the code from `lms/link-cms-student.html` after their existing LMS student record is linked.
- The CMS private schema stores only a SHA-256 code hash and a unique CMS-person ↔ LMS-user ↔ LMS-student mapping.
- The server validates the LMS token with the LMS Auth endpoint and checks matching verified email plus latest active roll number before the mapping is created.
- CMS staff issuance is gated to Super Admin/receptionist access; private tables/RPCs are service-role-only.
- The workflow is exposed from the existing CMS navigation and LMS dashboard; no new application or KPI system is introduced.

See [CMS–LMS linked identity design](CMS-LMS-LINKED-IDENTITY.md) for the exact flow, environment contract, security model, test coverage and release gates.

**Important boundary:** this first slice links identity records; it does not yet expose CMS academic/timetable/finance/notification data inside the LMS dashboard. A narrowly scoped, read-only CMS student-data endpoint is the next integration step. The CMS migration and Edge Function are source files only and have not been applied/deployed.

## 10. Phase 1 work added on the first integration branch

- `lms/link-student.html`: signed-in, email-verified students can redeem an admin-issued one-time registration code using the existing `student-registration` Edge Function.
- `lms/student-access.html`: only an account whose own `profiles.role` is `admin` can list unlinked student records and issue one-time codes. Code issuance remains server-validated by the Edge Function.
- `lms/dashboard.html`: unlinked student accounts are redirected to the linking flow; admin accounts are routed to the existing admin workspace. The dashboard now reads the actual student-owned academic records, semester, study-plan, assignment-submission, attendance and CMS-import tables, plus the published AIOU catalogue.
- `lms/admin.html`: the admin workspace checks the database-backed admin role, reads the real AIOU catalogue without writing to it, links to student access management, and pauses the old quiz/course authoring controls until their schema is reconciled.
- `lms/README.md`: documents the registration-code flow and redirect requirement.

These are repository changes only. The active Edge Functions and production Supabase configuration were not modified. Browser/E2E verification of the new pages is still pending.


## 10. CI validation update

The first PR workflow attempt could not install Chromium because `ubuntu-latest` had moved to Ubuntu 26.04, which Playwright 1.56.1 does not support. The Browser QA and Node.js CI workflows are now pinned to `ubuntu-24.04`; Chromium installation succeeded on the subsequent run.

The subsequent Playwright run reached the test suite but failed three existing site-wide tests unrelated to the LMS registration changes:
- Repository-local links point to missing Academic Library targets.
- The homepage test cannot find the expected “Report Engine kholein” link.
- The PWA test cannot find `#pwa-install-card`.

Seven existing tests passed. Mocked Playwright suites now cover student code redemption/email verification/admin issuance/non-admin denial (`tests/lms-registration.spec.js`), the dashboard's current academic-table contract (`tests/lms-dashboard.spec.js`), and admin catalogue/role gating (`tests/lms-admin.spec.js`). A focused `npm run test:lms` script and `LMS QA` workflow were added so these checks can run independently of existing unrelated site-wide failures. The latest focused LMS QA run completed successfully with **7 passed and 3 skipped**; the skipped cases are the real-account RLS checks because dedicated non-production credentials are not configured. Do not describe the overall suite as green until the existing site failures are addressed or explicitly triaged.
