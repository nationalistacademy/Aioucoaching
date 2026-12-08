# AIOU Coaching LMS — setup, deployment, and security

The LMS is a static browser application backed by Supabase Auth and database policies. This guide describes required configuration and the current test workflow. A committed page or workflow is not proof that a live deployment or end-to-end test has passed.

## 1. Supabase Auth configuration

Open the [LMS Supabase Auth URL Configuration](https://supabase.com/dashboard/project/ktmeipbspavgvgecqzwg/auth/url-configuration).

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
https://ktmeipbspavgvgecqzwg.supabase.co/auth/v1/callback
```

Configure provider credentials in their provider consoles and Supabase dashboard. Never commit OAuth client secrets.

## 3. Keys and authorization

- `supabase-config.js` uses the browser-visible publishable/anon key. This key is intended for client applications and must be protected by correct database policies.
- Never put a Supabase `service_role` key or secret API key in browser JavaScript, Blogger content, public GitHub files, or screenshots.
- The UI's signed-in-user check improves navigation but is not a replacement for database authorization.
- Enable RLS on exposed tables and test policies using separate user accounts.
- Admin/teacher access must be based on trusted `app_metadata.role` values such as `admin` or `teacher`, not user-editable `user_metadata`.
- Assign staff roles only through a trusted server-side or Supabase admin process.
- Student enrollment creation/status changes are staff-controlled. Quiz attempts and answers must go through the protected grading flow; correct-answer keys are kept in the non-exposed `private` schema.
- The hardening migration is [20261028000000_harden_lms_enrollment_and_quiz_writes.sql](../supabase/migrations/20261028000000_harden_lms_enrollment_and_quiz_writes.sql).

The last recorded security-advisor review reported no security warnings and one intentional informational item for the private answer-key table. Re-run the advisor after future schema or policy changes; do not assume that old results certify future changes.

**Canonical LMS project (as of 2026-12-06):** `ktmeipbspavgvgecqzwg` (region eu-west-1). `lms/supabase-config.js` and `p/student-login.html` both point at it, and the Vercel preview is configured against it. The older project `tjfqkawhojobdartjoki` is legacy; do not apply LMS migrations or Auth URL changes to it. The Phase 1 migration (`20261126115928_phase1_profile_preferences_security_hardening.sql`) was originally applied to `tjfqkawhojobdartjoki`; an adapted version (profiles preference columns + profiles RLS only) was applied to `ktmeipbspavgvgecqzwg` on 2026-12-06, along with `20261205000000_create_student_subscriptions` (adapted to use `public.is_admin()`). The richer academic-record/student-portal tables (`academic_records`, `semesters`, `question_bank`, `study_plans`, `attendance_logs`, `assignment_submissions`) and the richer profile columns (`role`, `programme`, `phone_number`, `postal_address`, `guardian_*`, `nic_number`, `avatar_path`) are not present in `ktmeipbspavgvgecqzwg` yet — see `docs/AI-DECISIONS-AND-STATUS.md`.

The college-management (ERP) blueprint in `docs/COLLEGE-MANAGEMENT-SYSTEM-ERP-BLUEPRINT.md` is a separate system. Do not add its tables, policies or migrations to the LMS project.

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

## 5. Browser QA

The repository's browser tests are in `tests/site.spec.js`; configuration and npm scripts are in [package.json](../package.json) and [playwright.config.js](../playwright.config.js).

Run locally with a supported Node.js version:

```bash
npm install
npx playwright install --with-deps chromium
npm test
```

Use the scripts actually present in `package.json`. Review the latest GitHub Actions result rather than relying on a previous run or on the presence of the workflow file.

## 6. Real-account LMS security E2E

The API-backed Playwright suite is [tests/lms-security.spec.js](../tests/lms-security.spec.js). The manual workflow is [lms-security-e2e.yml](../.github/workflows/lms-security-e2e.yml). It uses real Supabase Auth sign-ins for two students and a trusted staff account to test data isolation and forbidden client-side writes.

### Prepare dedicated test fixtures

Use a **non-production test project** where possible.

1. Create dedicated Student A, Student B, and Staff accounts in Supabase Auth. Confirm both student accounts can sign in.
2. Set the staff test account's `app_metadata.role` to `admin` or `teacher` through a trusted admin process. Do not set staff privileges through user-editable metadata.
3. Create a published test course and quiz. Enroll both students in that course and submit the quiz from each account at least once.
4. Create a second course that Student A is not enrolled in.
5. In GitHub repository **Settings → Secrets and variables → Actions**, add these repository secrets:
   - `LMS_TEST_SUPABASE_URL`
   - `LMS_TEST_SUPABASE_ANON_KEY` (public publishable/anon key only)
   - `LMS_TEST_STUDENT_A_EMAIL`
   - `LMS_TEST_STUDENT_A_PASSWORD`
   - `LMS_TEST_STUDENT_B_EMAIL`
   - `LMS_TEST_STUDENT_B_PASSWORD`
   - `LMS_TEST_STAFF_EMAIL`
   - `LMS_TEST_STAFF_PASSWORD`
6. Open **Actions → LMS Security E2E → Run workflow** and provide the shared course UUID, shared quiz UUID, and course UUID that Student A is not enrolled in.

The suite checks cross-student row isolation, self-enrollment attempts, forged quiz-attempt creation, score/answer tampering, and staff visibility. It is designed to avoid creating persistent test data. Never put passwords or service-role keys in workflow inputs or logs.

**Status:** the test harness is committed, but a real-account run remains pending until the test accounts, fixture IDs, and GitHub Actions secrets are configured. Do not report the E2E suite as passed before a successful run is visible in Actions.

## 7. Production readiness checklist

- [ ] Latest Browser QA run succeeds.
- [ ] Latest Pages deployment run succeeds and live URL is confirmed.
- [ ] Supabase Site URL and redirect allow list match the deployed origin.
- [ ] Email/password flow and password recovery tested with a dedicated account.
- [ ] Each enabled OAuth provider tested with valid provider credentials.
- [ ] Staff role assignment is performed through a trusted process.
- [ ] Real-account LMS security E2E workflow passes with dedicated fixtures.
- [ ] RLS and security-advisor checks are rerun after policy/schema changes.
- [ ] No secrets are present in browser code or Git history.

## 8. Official AIOU links in the dashboard

`lms/aiou-links.js` is the single registry of the official AIOU pages the LMS links to: the assignment question-paper hub, both assignment-paper groups, the assignment covering form, the two workshop pages, quiz information, the AIOU admission/enrollment portal, and AIOU's own LMS password reset. `lms/aiou-resources.js` renders them in the dashboard panel “Assignment papers, workshop & quiz links”.

- The assignment-paper group is chosen from the student's confirmed `education_level`: SSC/HSSC/Arabic/NFE/French for Matric and Intermediate, Bachelor/ATTC/ADC/ADB/BS/BBA/B.Ed/Post Graduate for every level above them.
- The workshop and quiz pages are marked “Aap ke liye” only for the `workshop-quiz-exam` pattern (BBA and above).
- Every link opens on `aiou.edu.pk` / `amcr.aiou.edu.pk` in a new tab. Nothing is framed, mirrored or scraped: those hosts send no CORS headers and their framing policy blocks iframes on other sites, so a static page cannot read their content.
- The availability badges read `lms/aiou-links-status.json`. `node automation/scripts/check-aiou-links.js --write` refreshes that file by fetching each page server-side; `.github/workflows/aiou-links.yml` runs the same fetch weekly as a **read-only** check, reports every link's state in the run summary and fails the run when a page stops responding. The workflow never writes, commits or opens a pull request, so the committed status file only changes through a deliberate `--write` run.
- Because that file can age, the panel refuses to present old badges as current: once `checkedAt` is more than 21 days old (or missing) it shows a warning above the cards and marks the footer, instead of quietly implying the pages were just verified.
- `node automation/scripts/check-aiou-links.js` without flags is the read-only check and exits 1 on a broken link. A certificate warning is recorded as `warn`, not treated as a dead page.

## 9. Creating student accounts from an AIOU students list

`automation/scripts/import-lms-students.js` creates Supabase Auth users and `profiles` rows from a roster (the AIOU “Students List” export saved as CSV). It uses the Admin API rather than the public sign-up endpoint because the project has email confirmation enabled and no SMTP sender: a self sign-up cannot confirm itself and reaches Supabase's hourly email rate limit within a few attempts.

Required environment, added under **Settings → Project settings → Secrets** — never committed, never pasted into a command:

- `SUPABASE_SERVICE_ROLE_KEY` — server-side only; it must never reach browser code.
- `LMS_STUDENT_EMAIL_DOMAIN` — the domain students log in with. Supabase rejects an identity on a domain that does not exist (`email_address_invalid`), so this must be a real, deliverable domain.
- `SUPABASE_URL` — optional; defaults to the canonical project.

```bash
node automation/scripts/import-lms-students.js --file artifacts/lms-students-roster.csv --dry-run
node automation/scripts/import-lms-students.js --file artifacts/lms-students-roster.csv --limit 5
node automation/scripts/import-lms-students.js --file artifacts/lms-students-roster.csv
```

Behaviour:

- The roll number becomes `profiles.student_id` and the email local part; the course code and region are kept in `user_metadata`.
- Mobile numbers and addresses in the export are ignored and never uploaded.
- Re-running is idempotent: an email that already exists is skipped, and only its profile is refreshed.
- Passwords are random per student and written to `artifacts/lms-student-credentials-<date>.csv` (git-ignored, mode 600) instead of being printed. Hand each row to its student, then delete the file.
- Rosters and credentials belong in `artifacts/`, which is git-ignored because it holds student personal data.

**Status:** the importer is committed and has been run against `artifacts/lms-students-roster.csv`: 297 unique students imported (292 newly created + 5 from an earlier test run whose passwords were reset), 0 failures. Credentials are in `artifacts/lms-student-credentials-2026-12-07.csv` and `artifacts/whatsapp-messages/` (git-ignored, mode 600); a consolidated printable copy is in `artifacts/lms-credentials-printable.html`. All 297 students are enrolled across 3 courses (AIOU1413, AIOU0463, AIOU1427) and each course now has 4 published lessons (quizzes require an authenticated admin session to set answer keys, so they are added separately by staff). First-login password change is enforced via `password_changed_at`.
