# React Student LMS migration — route and safety map

**Branch:** `feat/react-everywhere-foundation`  
**React app:** `frontend/`  
**Status:** Initial Student workspace UI preview implemented. Not connected to LMS Auth or data.  
**Existing production LMS:** `https://aioucoaching-lms.vercel.app/dashboard.html`

## Existing route inventory

| Existing route | Responsibility | React preview status |
|---|---|---|
| `lms/signin-signup.html` | Sign in and account creation | Not migrated; keep existing auth page live |
| `lms/reset-password.html` | Password recovery | Not migrated |
| `lms/dashboard.html` | Student dashboard and announcements | Sample-only dashboard shell at `/student` |
| `lms/course.html?id=…` | Course details, published lessons and quizzes | Route contract recorded; not yet connected |
| `lms/lesson.html?id=…` | Lesson content and completion progress | Route contract recorded; not yet connected |
| `lms/quiz.html?id=…` | Quiz questions and protected submission RPC | Route contract recorded; not yet connected |
| `lms/quiz-result.html?attempt=…` | Current student's attempt result | Route contract recorded; not yet connected |
| `lms/admin.html` | Course and quiz authoring for authorized staff | Remains a separate later staff/tutor migration |

## Implemented in this increment

- `frontend/src/StudentWorkspace.jsx` adds a responsive student workspace preview.
- `/student` is registered in the React router.
- Overview, courses, planner and announcements sections are navigable.
- Course search uses local React state.
- Course progress, counts and planner entries are clearly marked sample/illustrative values.
- Existing LMS link is provided as an explicit route to the current portal.
- `frontend/tests/student-workspace.test.mjs` checks route wiring, sample-data disclosure and the absence of auth/database code.
- No legacy LMS page, auth helper, database function or schema was changed.

## Backend ownership and blocking verification

A client-injected adapter contract now exists at `frontend/src/data/lmsRepository.js`, with unit coverage in `frontend/tests/lms-repository.test.mjs`. It mirrors the existing Auth, dashboard, course, lesson, progress, quiz, attempt and result operations. It is not imported by the workspace, creates no Supabase client, and has no project URL/key. See `docs/REACT-LMS-BACKEND-ADAPTER.md` for the full source map and verification record.



The checked-in `lms/supabase-config.js` currently points to project ref `tjfqkawhojobdartjoki`. The checked-in `lms/README.md` names `tjfqkawhojobdartjoki` in its Auth setup and callback examples, but also warns that the first LMS migration header records that ref while a later configuration guide names `ktmeipbspavgvgecqzwg`. These conflicting references must be reconciled against the actual deployed LMS and approved project owner before any React auth or data adapter is added.

Until verified:
- Do not change the project URL, publishable key, Auth redirect allow list or provider settings.
- Do not run migrations, seed data, account creation, real-account E2E or write operations.
- Do not use CMS Supabase for LMS records.
- Do not assume that a client-side route or hidden menu is authorization.
- Do not place student data in local storage, service-worker caches or preview fixtures.

## Next implementation gates

1. Confirm the actual LMS Supabase project by comparing the deployed portal configuration, repository configuration, migration history and owner-approved project reference.
2. Define a typed data/auth adapter around existing LMS contracts without changing their semantics.
3. Add separate Student A/Student B and trusted-staff test accounts in a non-production test project, then verify row isolation and forbidden writes.
4. Migrate sign-in and recovery only after project ownership and redirect URLs are verified.
5. Migrate dashboard, course, lesson, quiz and result views one at a time, with loading/empty/error/unauthorized states and parity tests.
6. Keep legacy LMS routes and production deployment unchanged until all acceptance gates pass.

## QA

- React native tests and Vite build run through `frontend/package.json`.
- Existing repository-wide Playwright tests must pass; they currently caught a Vite entrypoint path-resolution issue in `tests/site.spec.js`, fixed on this branch and awaiting CI rerun.
- Real-account LMS security E2E remains unrun until dedicated fixtures and secrets are intentionally configured.
