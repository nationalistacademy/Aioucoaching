# React Tutor Workspace — Phase 4 discovery and preview

**Status:** Discovery preview started. No tutor authentication, live data, staff mutations or permissions are connected.
**Branch:** `feat/react-everywhere-foundation`
**Route:** `/tutor`

## Evidence reviewed

- `lms/admin.html` displays the label “Authorized Admin / Teacher” and exposes three authoring workflows: create a course, create a quiz, and add a quiz question.
- The same page sends the correct answer through the `set_quiz_question_key` RPC. The question options are stored separately, and the UI copy says the correct answer remains in a private server-side key table.
- `lms/README.md` states that staff roles must use trusted `app_metadata.role` values such as `admin` or `teacher`, not user-editable `user_metadata`; role assignment must use a trusted server-side or Supabase admin process.
- The legacy page's heading/badge is not proof of authorization. The React UI will never treat route visibility, a badge, or client-supplied metadata as an access control.

## Phase 4 preview delivered

- Added a responsive `/tutor` discovery screen with four evidence-focused sections.
- Documented only the three authoring capabilities directly observed in the current legacy LMS source.
- Preserved the separation between student-visible question options and private answer keys.
- Added an explicit pending list for assigned learner rosters, tutor-to-course/batch scope, grading/review, attendance and messaging.
- Linked back to the existing LMS staff page; the old page remains the operational source of truth.

## Explicitly not implemented

- No new roles, role grants, database tables, migrations, policies or RPCs.
- No Auth or Supabase client connection.
- No assigned-student, batch or enrollment data is displayed.
- No course/quiz/question writes are possible from the React preview.
- No CMS Supabase access or cross-project query is introduced.

## Gates before a functional tutor workspace

1. Resolve the LMS Supabase project-reference discrepancy and verify the deployed LMS configuration.
2. Inspect current RLS policies and trusted staff-role claims in the confirmed non-production LMS project.
3. Identify whether “teacher” maps to a tutor role and document exact course, batch and learner assignment rules.
4. Verify all staff workflows against source code, migrations and policy tests; do not infer grading or attendance features.
5. Run negative tests: student cannot access staff workflows; tutor cannot access unassigned courses/students; tutor cannot assign roles or access admin-only actions.
6. Run the existing Student A/Student B isolation and forbidden-write suite in a dedicated non-production project.
7. Only then connect an injected client and expose role-authorized actions.

## QA

Static component contract tests assert the route, source-backed workflow evidence, pending permission gates and absence of database/auth mutations. GitHub Actions and Netlify preview results must be checked after the commit. These tests do not prove live authorization or staff access isolation.
