# CMS data in the LMS student dashboard (Phase 2)

**Status:** source implementation on `feat/cms-lms-student-dashboard-data`; not deployed or applied.

## Architecture

- Continue using the existing CMS Supabase project (`rumigitmputjpemgwpza`) and LMS Supabase project (`tjfqkawhojobdartjoki`).
- Keep LMS as the single student-facing workspace and CMS as the existing staff/admin system.
- Do not copy CMS student rows into LMS tables. The LMS dashboard reads CMS data through the existing CMS Edge Function bridge.
- The bridge validates the bearer token against the LMS Auth project, resolves the exact `lms_user_id + lms_student_id` mapping in the CMS private schema, and scopes all CMS reads to the mapped `cms_person_id`.
- Browser requests use only the CMS publishable key and the student's LMS access token. CMS and LMS secret keys remain server-side.
- This endpoint is read-only. It does not mark notifications read, modify enrollment, update grades, or mutate CMS/LMS records.

## Dashboard data returned

| Dashboard section | CMS source | Access rule |
|---|---|---|
| Student profile | `people` | Exact linked `cms_person_id`, active student only |
| Enrollment history | `enrollments` plus academic session, class, section and batch relations | Exact linked person |
| Weekly timetable | `course_enrollments`, `class_subjects`, `subjects`, `timetable_slots` | Only active course enrollments and active timetable slots belonging to the linked person's enrollments |
| Academic history | `aiou_academic_records` | Exact linked person |
| Approved internal marks | `course_assessment_marks` plus assignment/exam labels | Exact linked enrollment and `approval_status = approved` |
| Notifications | `notifications` | Exact `recipient_person_id`; expired notifications excluded |

CMS timetable weekday numbering follows the existing CMS convention: Monday=1 through Sunday=7. Times are local wall-clock values stored by the CMS; the dashboard displays them as recorded.

Existing LMS academic records, study plans, submissions, attendance and course catalogue remain intact and continue to render from the LMS database. CMS transcript/approved-mark items are labelled as CMS records and are not inserted into LMS academic tables, avoiding duplicate records.

## Empty-data behaviour

A read-only schema/data inventory on 2026-11-30 found:
- CMS `people`: 2 rows, but no existing student enrollments.
- CMS `enrollments`, `notifications`, `timetable_slots`, `aiou_academic_records`, and `course_assessment_marks`: 0 rows at inspection time.

Therefore the UI intentionally shows honest empty states until staff populate the existing CMS workflows. No dummy student, timetable, academic, or notification records were created. Re-check counts before any live acceptance test.

## Security and release gates

- The `dashboard` action accepts only a verified LMS JWT and requires an existing LMS `students.auth_user_id` record.
- The private mapping must match both the authenticated LMS user and the LMS student row.
- The CMS service key is used only inside the Edge Function; never add it to browser code or repository config.
- CMS records are returned as a bounded read-only response (enrollments 100, transcript rows 200, course enrollments 300, approved marks 300, notifications 100).
- Notifications are read-only in this phase; read/unread state is still owned by CMS. No duplicate notification rows are created in LMS.
- The existing identity-link migration and Edge Function are still source-only. Do not apply the migration, deploy the function, change auth/RLS, or deploy the LMS page without separate owner approval.
- Validate on isolated test projects with linked and unlinked users, a second student's records, inactive enrollment, expired notification, unapproved mark, approved mark, empty timetable, and malformed/missing link. Confirm no cross-student data leakage.
- Browser QA must cover desktop/mobile rendering and Pakistan local timetable times. Run Supabase security advisors after the approved non-production schema deployment.

## Known boundary

This phase makes the existing CMS profile, enrollment, timetable, imported AIOU academic history, approved marks and notifications visible inside the existing LMS dashboard. It does not yet implement CMS notification read-state synchronization, live realtime push, assignment submission from LMS into CMS, or cross-project SSO. Those require separate scoped workflows and tests; the current student dashboard still authenticates with the existing LMS account.
