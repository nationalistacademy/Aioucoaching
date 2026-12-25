# React LMS backend adapter contract and verification gates

**Branch:** `feat/react-everywhere-foundation`  
**Status:** Adapter and contract tests added; no project configuration or backend connection changed.

## What was inspected

The legacy LMS is a browser application using the Supabase JavaScript client and a publishable browser key. Its current student workflows reference:

| Workflow | Existing contract observed in LMS source |
|---|---|
| Authentication | Supabase Auth: `getUser`, `signInWithPassword`, `signUp`, `resetPasswordForEmail`, `updateUser`, `signOut` |
| Student dashboard | `profiles`, `semesters`, `academic_records`, `study_plans`, published `courses`, `enrollments` |
| Course view | Published `courses`, active `enrollments`, published `lessons`, published `quizzes` |
| Lesson view | Published `lessons`, student-scoped `lesson_progress` |
| Quiz view | Published `quizzes`, `quiz_questions` (question text/options only), protected RPC `submit_quiz_attempt` |
| Quiz result | `quiz_attempts` filtered by both attempt ID and signed-in student ID |
| Staff authoring | Separate `lms/admin.html`; intentionally not exposed by the student repository adapter |

Source pages inspected: `lms/auth.js`, `lms/reset-password.html`, `lms/dashboard.html`, `lms/course.html`, `lms/lesson.html`, `lms/quiz.html`, `lms/quiz-result.html`, and `lms/admin.html`.

## Adapter added

- `frontend/src/data/lmsRepository.js` defines an injected-client repository; it does not instantiate Supabase or contain a URL/key.
- Auth methods delegate to the existing Supabase Auth operations.
- Student queries derive the student ID from `client.auth.getUser()` inside the adapter; callers cannot pass an arbitrary student ID. Queries retain the current owner filters and published/active status filters.
- Quiz submission uses only the existing `submit_quiz_attempt` RPC. The browser adapter does not read correct-answer keys or calculate grades.
- Quiz results are filtered by both `attempt_id` and `student_id`.
- Lesson completion uses the existing `student_id,lesson_id` upsert conflict key.
- No admin CRUD, role assignment, privileged function, schema change, or cross-database query is included.

## Project ownership is still a hard blocker

The repository does not currently provide a consistent authoritative answer:

- `lms/supabase-config.js` currently points to `tjfqkawhojobdartjoki`.
- `docs/VERCEL-PROJECT-MAPPING.md` maps the LMS Vercel project/root to `tjfqkawhojobdartjoki`.
- `lms/README.md` contains a contradictory verification note mentioning `ktmeipbspavgvgecqzwg` while its Auth dashboard URL and callback examples use `tjfqkawhojobdartjoki`.
- The prior owner direction identifies `ktmeipbspavgvgecqzwg` as the intended LMS project, so the checked-in browser config must not be treated as approval to connect the React app to `tjfqkawhojobdartjoki`.

The connected Vercel account currently exposes the `aioucoaching` project linked to this repository, but not the separately named LMS Vercel project. The accessible `aioucoaching` preview served the legacy CMS-root HTML; its `/student` and `/p/about.html` requests returned 404. The current Vercel connection could not fetch the known `aioucoaching-lms.vercel.app` alias. This is a preview/root-directory/access issue, not evidence that the live LMS is down.

Before connecting the adapter, the owner must verify the actual LMS Vercel project/root, its deployed `supabase-config.js`, and the intended Supabase project. No project URL, publishable key, Auth redirect allow-list, environment variable, or Vercel project setting was changed.

## Required gates before activation

1. Verify the LMS Vercel project and deployed configuration from the project owner/account.
2. Confirm the intended Supabase project and compare its Auth URL configuration and migration history.
3. Confirm the LMS schema/functions in that project match the observed legacy client contract.
4. Configure a dedicated non-production test project and Student A, Student B, and staff fixtures.
5. Run the existing LMS security E2E suite for cross-student isolation and forbidden writes.
6. Only then inject the approved publishable-key client into the React app and migrate authentication.
7. Keep CMS Supabase separate. Never place service-role keys in browser code.

## Tests

`frontend/tests/lms-repository.test.mjs` covers the adapter's client injection requirement, student ownership filters, active enrollment, lesson progress upsert key, trusted quiz RPC, student-scoped result lookup, and Auth delegation.

These are local contract/unit tests. They do not prove live database policy correctness, schema compatibility, real authentication, or student isolation.

## Preview and CI observation

At commit `ee2fd05087687ac1daf99f222a0d55b02fa1d44f`, the following repository workflows completed successfully:

| Workflow | Run ID | Result |
|---|---:|---|
| React frontend build | `51855977666` | Passed |
| Node.js CI (18.x, 20.x, 22.x) | `51855977575` | All matrix jobs passed |
| Browser QA | `51855977639` | Passed |

These checks validate the repository build, automated tests and browser QA for that exact commit. They do **not** establish that a current Vercel preview deployment is available, that the separate LMS Vercel project is accessible, or that live authentication/data isolation works. The adapter remains uninstantiated and the project-ownership blocker remains unresolved. Every later PR head must pass its own checks; do not change Vercel project roots or create a new project without separate approval.


## Read-only ownership recheck — 2026-12-26

The connected provider listings were checked again after the latest React CI passed. This is an account-visibility check, not proof that a project does not exist outside the connected account/team.

- Supabase `list_projects` returned two accessible projects: `tjfqkawhojobdartjoki` (name: `LMS`, status: `ACTIVE_HEALTHY`) and `rumigitmputjpemgwpza` (name: `Portal`, status: `ACTIVE_HEALTHY`). The owner-indicated `ktmeipbspavgvgecqzwg` was not present in that returned list; a direct project-detail lookup was not authorized by the connected provider.
- The accessible LMS project detail confirms `tjfqkawhojobdartjoki` exists and is healthy. This does not override the owner's earlier instruction that `ktmeipbspavgvgecqzwg` is the intended LMS project.
- Vercel `list_projects` returned only `aioucoaching` and `aiou-coaching`. A name search for `aioucoaching-lms` returned no project. Direct project detail for the two visible projects confirmed neither is named `aioucoaching-lms`.
- Therefore, the separately named LMS Vercel project and owner-indicated Supabase project are still not verifiable from the currently connected provider scope. Do not infer non-existence, recreate either project, or repoint the application based on this result.
- The feature branch and legacy LMS configuration remain unchanged by this check. No credentials, environment variables, Auth settings, deployments, database operations, or provider settings were modified.

**Next activation dependency:** the owner must provide/confirm access to the correct LMS Vercel project and intended Supabase project (or explicitly reconcile the project reference in writing). Until then, continue only with isolated UI/contract work and keep the injected adapter inactive.
