# AIOU Coaching Digital Academy — integrated LMS blueprint

**Status:** Owner-approved direction; architecture discovery in progress  
**Decision date:** 2026-11-29  
**Scope:** Extend the existing AIOU Coaching LMS. No separate College Management application and no new Supabase project.

## 1. Product direction

The complete digital coaching academy will live inside the current `lms/` application and use the existing AIOU Coaching Supabase project (`tjfqkawhojobdartjoki`) as its intended shared backend. Existing student accounts, profiles, course catalogue, academic data, quiz workflows and learning progress must be preserved.

Audience and product decisions:
- Audience: AIOU learners.
- Access model: mixed (public learning resources plus authenticated student/staff areas).
- Originality/plagiarism support: basic similarity and writing feedback, not a definitive misconduct verdict.
- Student authorship remains mandatory for assessed work.
- No paid APIs or new recurring services without explicit approval.

## 2. Existing repository LMS surfaces

The current browser app includes:
- `lms/signin-signup.html`: email/password sign-in, sign-up, password reset and OAuth entry points.
- `lms/dashboard.html`: enrolled courses, lesson progress and announcements.
- `lms/course.html`, `lms/lesson.html`: course and lesson navigation.
- `lms/quiz.html`, `lms/quiz-result.html`: quiz attempts and result display.
- `lms/admin.html`: staff course and quiz authoring.
- `lms/reset-password.html`: password recovery.
- `tests/lms-security.spec.js`: real-account isolation and score-tampering test harness.
- Existing SQL migration `supabase/migrations/20261028000000_harden_lms_enrollment_and_quiz_writes.sql` expects `enrollments`, `quiz_attempts`, `quiz_answers`, and private quiz-key storage.

## 3. Active Supabase project: read-only discovery

The connected active project is named **AIOU Coaching**, region `ap-northeast-1`, status `ACTIVE_HEALTHY`. Its API URL is `https://tjfqkawhojobdartjoki.supabase.co`. No schema writes or migrations were performed for this blueprint.

Observed public tables include:
- Identity and student administration: `profiles`, `students`, `fees`, `job_applicants`.
- AIOU catalogue: `courses`, `aiou_programmes`, `aiou_programme_courses`, `aiou_official_sources`, `aiou_academic_calendar`, `aiou_grading_schemes`, `aiou_grading_rules`, `tutor_directory`.
- Student academic and coaching data: `semesters`, `academic_records`, `study_plans`, `attendance_logs`, `assignment_submissions`, `question_bank`.
- CMS import pipeline: `cms_import_jobs`.
- Private registration support: `private.student_registration_codes`.

Read-only counts observed during discovery: 3 profile rows, 153 `courses` rows, 169 programme rows, and 42 official-source rows. No student personal information is reproduced here.

### Critical schema compatibility gate

Do **not** change `lms/supabase-config.js` to the active project yet. Current LMS pages expect `courses.title`, `courses.description`, `courses.published`, UUID course IDs, and the tables `enrollments`, `lessons`, `lesson_progress`, `course_announcements`, `quizzes`, `quiz_questions`, `quiz_attempts`, and `quiz_answers`. The inspected active project instead has a `courses` catalogue with bigint IDs and `course_code`, `course_title`, `programme`, `level`, `credit_hours`, `assessment_rules`, `source_url`, `verified_at`, and `is_published`; the required LMS learning tables were not present in the public/private table inventory.

Blindly switching the URL/key would therefore break existing course, lesson, enrollment and quiz pages. First design and test a backward-compatible schema/API reconciliation. Do not rename or destructively repurpose the existing `courses` table.

## 4. Integrated module map

### A. Identity, access and student profile
- Reuse Supabase Auth and `profiles`.
- Link AIOU student identity/roll number through the existing `students` and registration-code flow.
- Separate student, tutor/teacher and admin capabilities. Current `profiles.role` constraint only permits `student` and `admin`; staff authorization must be based on trusted server-controlled `app_metadata` or a reviewed server-side role mapping, never user-editable `user_metadata`.
- Enforce every data boundary with RLS and server-side checks, not UI visibility alone.

### B. AIOU catalogue and learning delivery
- Treat `aiou_programmes`, `aiou_programme_courses`, `courses`, `aiou_official_sources`, calendar and grading tables as the canonical verified AIOU catalogue.
- Add/restore the LMS learning-delivery entities (course content, lessons, enrollment, progress, announcements) through additive migrations or compatibility views/RPCs after a detailed schema review.
- Preserve the existing 153 course catalogue records and their source/verification metadata.

### C. Academic PDF import and auto-profile fill
- Reuse `cms_import_jobs` as the import audit/state record and `students`/`profiles` as linked identity records.
- Upload files to a private storage bucket; validate MIME type, size, ownership and malware-risk controls. Never expose raw student PDFs publicly.
- Extract candidate identity, programme, roll number, semester/course and result fields. Treat OCR/parser output as untrusted suggestions.
- Show a review screen with field-level source/confidence and warnings. Require student confirmation for personal profile changes and staff review for official academic-record changes.
- Store hashes/parser version/status; preserve the original file under a defined retention policy.
- Apply accepted academic rows through a transactional, audited server-side operation. Never let a client directly overwrite verified academic records.

### D. Academic records, GPA/CGPA and study planner
- Extend `semesters` and `academic_records` without changing existing rows or grading rules.
- Calculate GPA/CGPA using the applicable verified `aiou_grading_schemes` and `aiou_grading_rules`; disclose missing/incomplete data and scheme/session assumptions.
- Use `study_plans` for deadlines, revision tasks and study goals.
- Keep imported official marks distinguishable from manually entered or estimated values.

### E. Assignments, capstone and internship reports
- Reuse `assignment_submissions` as the submission/review anchor; add versioned drafts, feedback events, rubric/milestone and supervisor review entities only after schema design.
- Provide question breakdown, outline planning, research/source tracking, APA 7 formatting, language/clarity feedback, report templates and milestone tracking.
- Basic originality checking compares user-provided text against the student's own drafts and approved internal corpus; show matched passages and limitations. No unsupported claim of Turnitin-equivalent coverage.
- Do not write a complete assessed assignment/capstone/internship report on the student's behalf, fabricate references/data, or help evade plagiarism checks. Student remains author.

### F. Quizzes and MCQ practice
- Reconcile the existing repository quiz security migration with the active project's current table inventory.
- Keep correct answers private; score only in a server-side grading routine.
- Enforce one student's attempts and answers as private from other students.
- Keep question-bank content, explanations, difficulty and source provenance distinct from answer keys.

### G. Attendance, fees and staff administration
- Reuse `attendance_logs` for learner study/activity tracking, but do not conflate it with a new classroom attendance register.
- If coaching-centre attendance is required, add separate session/attendance records with QR check-in plus staff-controlled manual attendance; prevent duplicate/replayed QR scans. Camera/face recognition is out of scope.
- Reuse `fees` for manual fee records only after validating its roll-number/month model, unique constraints, receipt/audit trail and refund/reversal requirements. No online payment gateway in the initial scope.
- Staff dashboards must scope access to assigned courses/students and log sensitive changes.

## 5. Proposed access model

| Area | Public/guest | Student | Tutor/teacher | Admin |
|---|---|---|---|---|
| Published AIOU catalogue/resources | Read | Read | Read | Manage |
| Own profile and academic records | — | Read/update allowed fields | Only assigned scope if explicitly needed | Controlled manage |
| Courses/lessons | Published preview | Enrolled access | Assigned course authoring | Full management |
| Quiz attempts/results | — | Own only | Assigned cohort, limited | Controlled |
| Assignment drafts/submissions | — | Own only | Assigned review | Audited oversight |
| Attendance/fees | — | Own permitted view | Assigned attendance scope | Controlled management |
| CMS PDF imports | — | Own upload/review | Only assigned review if approved | Audited processing |

This is a target matrix, not a statement that all roles/policies currently exist.

## 6. Delivery phases and gates

### Phase 0 — compatibility and safety (first)
1. Freeze the current production client config while mapping all current page/table/RPC dependencies.
2. Compare repository migrations with the active project's applied migration history and actual schema.
3. Design additive compatibility migrations for course IDs/fields, enrollments, lessons, progress, announcements, quizzes, attempts and answers.
4. Resolve role model and security-advisor findings; inspect all grants, RLS policies, SECURITY DEFINER routines, storage buckets and Auth settings.
5. Build a disposable test environment or verified rollback/backup plan. No production migration until the owner separately approves it.

**Exit:** LMS pages and security E2E tests pass against a schema-compatible test database; no existing student/catalogue data lost.

### Phase 1 — integrated LMS core
- Auth/profile and safe role mapping.
- Course catalogue bridge and enrollment.
- Lessons, progress, announcements.
- MCQ/quiz authoring, server-side grading and result history.
- Student and staff dashboards.

### Phase 2 — academic intelligence
- CMS PDF import/review/approval.
- Academic record sync, semester history, GPA/CGPA.
- Study planner, notifications and academic calendar.

### Phase 3 — coaching workflows
- Assignment submission/version history and teacher feedback.
- Capstone and internship milestones, templates, rubric and supervisor review.
- Basic originality/similarity feedback with transparent limitations.

### Phase 4 — optional campus operations
- Session scheduling, QR/manual attendance and manual fee receipts.
- Only after the owner confirms these coaching-centre workflows are in scope.

## 7. Live security observations to resolve

A read-only Supabase security-advisor check on 2026-11-29 reported:
1. INFO: `private.student_registration_codes` has RLS enabled without policies. Confirm that no API role has direct grants and that only intended service-role routines can access it.
2. WARN: `public.admin_update_student_details(uuid,jsonb)` is SECURITY DEFINER and executable by `authenticated`. Its body checks `private.is_admin()`, but the grant should be reviewed and narrowed if direct authenticated execution is unnecessary.
3. WARN: Supabase leaked-password protection is disabled.

These are review items, not proof of an exploitable vulnerability. Fix and re-run advisors before production rollout.

## 8. Non-goals and operational boundaries

- No separate College Management app or separate Supabase project.
- No destructive rename/drop/rebuild of current tables.
- No migration execution, production data changes, auth setting changes, deployment, merge or Blogger publication as part of this blueprint.
- No secret/service-role key in browser code or repository.
- No facial recognition, online payment gateway, paid similarity provider or recurring paid service without a separate approval.
- No promise that a similarity score proves plagiarism or originality.

## 9. Immediate next implementation task

Create a complete schema dependency map from every `lms/*.html` page, repository migration and active-project table/RPC/policy inventory. Then propose additive SQL migrations and compatibility adapters on a feature branch. Do not switch the browser configuration until that plan has been reviewed and tested.
