# CampusDesk — College Management System

**Standalone application workspace.** This is a separate single-college product and is not part of the AIOU Coaching LMS.

## Current implementation

- Responsive operations dashboard with role-preview navigation.
- People directory with add/search/filter demo interactions.
- Attendance workspace that distinguishes QR gate events from teacher-managed class attendance.
- Academic approval queue showing the required Teacher → Principal → College Admin sequence.
- Manual fee register for cash, bank transfer, cheque and other approved methods.
- Reports and role/access overview.
- Supabase/PostgreSQL migration source with RLS policies and audit-oriented workflow tables.

## Important: preview mode

Open `index.html` in a browser. The current UI is a front-end preview using illustrative sample data and in-memory state. It does **not** authenticate users, call an API, persist real records, or connect to Supabase. Never enter real student/staff/parent details, marks, or financial data in this preview.

## Architecture

- Frontend: dependency-free HTML/CSS/JavaScript preview; intended to evolve into a connected app after the separate backend is provisioned.
- Backend: a **new, separate Supabase project** (not the AIOU Coaching LMS project).
- Database: PostgreSQL, migration source in `supabase/migrations/`.
- Authentication: Supabase Auth. Authorization roles must be provisioned by a trusted administrator in JWT `app_metadata`; do not trust user-editable `user_metadata` or a role dropdown in the browser.
- Access: RLS on every application table. Parent visibility requires a verified parent-child link. Teachers are restricted to assigned classes. Accountant cannot publish academic records. Only Principal approves; College Admin publishes.
- Money: manual payment capture only; no payment gateway in this scope.
- QR: the migration stores only a hash of an issued token. The actual scan validation endpoint/device secret handling still needs a server-side Edge Function and device enrollment before real scanning is enabled.
- Camera attendance and facial recognition are explicitly deferred. No biometric data is collected.

## Apply later — not executed

1. Create a separate Supabase project in the intended organization and region.
2. Configure Auth, SMTP, allowed redirect URLs, and trusted admin provisioning.
3. Review the migration SQL and the unresolved schema assumptions in `../docs/college-management/ER-DIAGRAM.md`.
4. Apply migrations to the **new College Management project only**.
5. Run RLS/security tests with separate test accounts for every role and confirm parent-child isolation.
6. Add server-side QR token issuance/validation, manual correction workflows, payment reversal authorization, and approval version checks.
7. Replace preview state with authenticated Supabase queries and test end-to-end before storing real data.

Do not point this app at the existing AIOU Coaching Supabase project. No hosted project, production database, Blogger page, DNS, or deployment was changed by this source commit.

## Known implementation boundaries

The SQL migration is a first schema foundation, not a production-ready claim. In particular, the detailed prior database catalogue referenced by the blueprint was not included in the supplied documents. Attendance granularity, QR token lifecycle, class/section/period modelling, parent identity verification, and finance approval rules need a final owner/domain review before production. See the ER diagram's open questions.
