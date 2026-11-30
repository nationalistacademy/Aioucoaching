# AIOU Coaching LMS — setup, deployment, and security

The LMS is a static browser application backed by Supabase Auth and database policies. This guide describes required configuration and the current test workflow. A committed page or workflow is not proof that a live deployment or end-to-end test has passed.

## 1. Supabase Auth configuration

Open the [LMS Supabase Auth URL Configuration](https://supabase.com/dashboard/project/tjfqkawhojobdartjoki/auth/url-configuration).

1. Set **Site URL** to the exact public origin used by the deployed LMS.
2. Add the exact callback destinations needed by the application:
   - `<deployed-base-url>/lms/dashboard.html`
   - `<deployed-base-url>/lms/reset-password.html`
3. For local testing, add only the local URLs you actually use, such as `http://localhost:8000/lms/**`.
4. Keep email/password authentication enabled if the app is intended to use it.
5. If email confirmation is enabled, confirm each account before testing sign-in.

Supabase only permits redirect destinations on its configured allow list. Read the [official redirect URL guide](https://supabase.com/docs/guides/auth/redirect-urls).

## 2. OAuth providers

Google and Facebook buttons require each provider to be enabled and configured in **Authentication → Sign In / Providers**. The Supabase callback URL for this project is:

```text
https://tjfqkawhojobdartjoki.supabase.co/auth/v1/callback
```

Configure provider credentials in their provider consoles and Supabase dashboard. Never commit OAuth client secrets.

## 3. Keys and authorization

- `supabase-config.js` uses the browser-visible publishable/anon key. This key is intended for client applications and must be protected by correct database policies.
- Never put a Supabase `service_role` key or secret API key in browser JavaScript, Blogger content, public GitHub files, or screenshots.
- The UI's signed-in-user check improves navigation but is not a replacement for database authorization.
- Enable RLS on exposed tables and test policies using separate user accounts.
- The current LMS admin and student-code pages require `profiles.role = 'admin'`. The active profile role constraint supports only `student` and `admin`; do not assume teacher-role support exists in this app yet.
- The admin workspace now reads the real AIOU course catalogue fields and does not write to the official catalogue. Lesson/quiz authoring remains paused until the learning-delivery schema is reconciled; the old UI queried missing legacy tables and mismatched course columns.
- Assign admin roles only through a trusted server-side or Supabase admin process, never through user-editable `user_metadata`. Add teacher access only after a trusted role mapping and matching RLS policies are implemented.
- Student enrollment creation/status changes are staff-controlled. Quiz attempts and answers must go through the protected grading flow; correct-answer keys are kept in the non-exposed `private` schema.
- Existing student access linking uses the deployed `student-registration` Edge Function. Admins issue one-time codes from `student-access.html`; unlinked student accounts are routed to `link-student.html` and must verify their email before linking. The function validates the signed-in user's bearer token for issue/link actions; never expose its service key in browser code.
- The Edge Function CORS allow-list currently includes AIOU Coaching Vercel origins and Blogger, but not the GitHub Pages origin documented below. Before using student linking from GitHub Pages, explicitly add that exact origin to the function's allow-list and deploy the function; do not assume the static site deploy changes Edge Function CORS.
- The hardening migration is [20261028000000_harden_lms_enrollment_and_quiz_writes.sql](../supabase/migrations/20261028000000_harden_lms_enrollment_and_quiz_writes.sql).

The 2026-11-30 read-only audit found existing advisor warnings in both connected projects, including function-execution/search-path and permissive-policy findings. The current findings are documented in [CMS/LMS integration audit](../docs/CMS-LMS-INTEGRATION-AUDIT.md). Re-run the advisor after future schema or policy changes; do not rely on the older no-warning statement.

## 4. GitHub Pages deployment

A deployment workflow is defined in [deploy-pages.yml](../.github/workflows/deploy-pages.yml). It is intended to deploy only after Browser QA succeeds on `main`.

Expected project URL, **subject to confirmation in the successful deployment run**:

```text
https://nationalistacademy.github.io/AIOUN-Coaching/
```

LMS sign-in page:

```text
https://nationalistacademy.github.io/AIOUN-Coaching/lms/signin-signup.html
```

Setup and verification:

1. In GitHub, open **Settings → Pages** and select **GitHub Actions** as the publishing source if prompted.
2. Check the [Browser QA workflow runs](https://github.com/nationalistacademy/AIOUN-Coaching/actions/workflows/browser-qa.yml).
3. Check the [Pages deployment workflow runs](https://github.com/nationalistacademy/AIOUN-Coaching/actions/workflows/deploy-pages.yml) and confirm the latest run succeeded.
4. Open the actual deployment URL and verify the sign-in page and assets load.
5. Only after confirming the deployed URL, update Supabase **Site URL** and the redirect allow list to match it exactly.

A successful static deployment does not configure Supabase Auth or third-party OAuth providers automatically.

## 5. Current student dashboard data contract

The LMS dashboard reads the existing student-owned `academic_records`, `semesters`, `study_plans`, `assignment_submissions`, `attendance_logs`, and `cms_import_jobs` tables, plus the published AIOU `courses` catalogue. It does not query the missing legacy `enrollments`, `lessons`, `lesson_progress`, or `course_announcements` tables. Course lessons, quiz attempts, and content publishing are still pending schema reconciliation.

## 6. Browser QA

The repository's browser tests are in `tests/site.spec.js`; configuration and npm scripts are in [package.json](../package.json) and [playwright.config.js](../playwright.config.js).

The focused LMS-only suite is `tests/lms-*.spec.js` and can be run independently with `npm run test:lms`. The `LMS QA` GitHub Actions workflow runs these mocked browser tests without production accounts or production data.

Run the full site suite locally with a supported Node.js version:

```bash
npm install
npx playwright install --with-deps chromium
npm test
```

Use the scripts actually present in `package.json`. Review the latest GitHub Actions result rather than relying on a previous run or on the presence of the workflow file.

## 7. Real-account LMS security E2E

The API-backed Playwright suite is [tests/lms-security.spec.js](../tests/lms-security.spec.js). The manual workflow is [lms-security-e2e.yml](../.github/workflows/lms-security-e2e.yml). It uses real Supabase Auth sign-ins for two linked students and a trusted administrator to test current-schema data isolation and protected tables.

### Prepare dedicated test fixtures

Use a **non-production test project** where possible.

1. Create dedicated Student A, Student B, and Staff accounts in Supabase Auth. Confirm both student accounts can sign in.
2. Link both student test accounts to dedicated student records using the one-time registration-code flow. Confirm both `profiles.student_id` and `students.auth_user_id` are linked.
3. Assign the administrator test account `profiles.role = 'admin'` through a trusted server-side/Supabase admin process. The current LMS role constraint supports only `student` and `admin`; do not set staff privileges through user-editable metadata.
4. In GitHub repository **Settings → Secrets and variables → Actions**, add these repository secrets:
   - `LMS_TEST_SUPABASE_URL`
   - `LMS_TEST_SUPABASE_ANON_KEY` (public publishable/anon key only)
   - `LMS_TEST_STUDENT_A_EMAIL`
   - `LMS_TEST_STUDENT_A_PASSWORD`
   - `LMS_TEST_STUDENT_B_EMAIL`
   - `LMS_TEST_STUDENT_B_PASSWORD`
   - `LMS_TEST_ADMIN_EMAIL`
   - `LMS_TEST_ADMIN_PASSWORD`
5. Open **Actions → LMS Security E2E → Run workflow**. No course or quiz IDs are required for the current-schema RLS checks.

The suite checks cross-student profile/student/academic-record isolation, student access to admin-only fees and the protected question bank, and administrator visibility of both linked student records. It is read-only and does not create persistent test data. Quiz-attempt and score-tampering tests are deferred until the learning-delivery schema exists. Never put passwords or service-role keys in workflow inputs or logs.

**Status:** the test harness is committed, but a real-account run remains pending until the test accounts, fixture IDs, and GitHub Actions secrets are configured. Do not report the E2E suite as passed before a successful run is visible in Actions.

## 8. Production readiness checklist

- [ ] Latest Browser QA run succeeds.
- [ ] Latest Pages deployment run succeeds and live URL is confirmed.
- [ ] Supabase Site URL and redirect allow list match the deployed origin.
- [ ] Email/password flow and password recovery tested with a dedicated account.
- [ ] Each enabled OAuth provider tested with valid provider credentials.
- [ ] Staff role assignment is performed through a trusted process.
- [ ] Real-account LMS security E2E workflow passes with dedicated fixtures.
- [ ] RLS and security-advisor checks are rerun after policy/schema changes.
- [ ] No secrets are present in browser code or Git history.
