# CMS–LMS linked student identity (Phase 1)

**Status:** source implementation on `feat/cms-lms-phase1-linked-identity`; not deployed or applied.

## Owner-approved architecture

- Keep the existing CMS Supabase project (`rumigitmputjpemgwpza`) and LMS/AIOU Coaching Supabase project (`tjfqkawhojobdartjoki`).
- Do not create a third project, duplicate CMS/LMS application, or separate KPI product.
- LMS remains the student-facing learning workspace. CMS remains the existing staff/admin operations system.
- Keep staff authentication and permissions inside the CMS project.
- Link a verified LMS student identity to the corresponding existing CMS `people` record through a one-time, admin-issued code.
- Never copy, merge, or overwrite either project's student records as part of identity linking.

## Why a bridge is required

The two projects have independent Supabase Auth user stores. An access token issued by one project is not a session for the other project. A browser cannot safely reuse one project's JWT to query the other project's database directly. The bridge therefore validates the LMS JWT against the LMS Auth endpoint, then uses a server-only CMS service client to operate on the CMS identity-link tables.

Phase 1 creates the verified identity mapping. Phase 2 adds a read-only per-student CMS data action to the same Edge Function and renders the linked CMS profile, enrollment history, timetable, imported AIOU academic records, approved CMS marks and notifications in the existing LMS dashboard. See `docs/CMS-LMS-STUDENT-DASHBOARD.md`. The bridge is still source-only and has not been deployed or live-tested.

## Flow

1. CMS Super Admin or receptionist opens `cms/student-linking.html` from the existing CMS navigation.
2. Staff selects an existing active CMS student. The server rechecks the staff role, CMS student record, email and latest active enrollment before issuing a random 192-bit code.
3. Only the SHA-256 hash is stored in the CMS private schema. Issuing a replacement revokes previous unused codes. Codes expire after seven days and are single-use.
4. The student signs into the existing LMS account. The LMS account must already be linked to an active LMS `students` record and its email must be verified.
5. The student enters the code at `lms/link-cms-student.html`.
6. The CMS Edge Function validates the LMS access token with the LMS project's public Auth endpoint, reads the student's own LMS record through its RLS-protected client, and calls a private CMS RPC.
7. The CMS database transaction checks that the verified email and latest active roll number match the selected CMS person/enrollment, then creates a unique one-to-one mapping. A CMS person, LMS Auth user, and LMS student record can each be linked only once.

## Files

- `supabase/cms-migrations/20261130150000_student_identity_link.sql`: CMS-project-only additive migration; source file only.
- `supabase/cms-functions/student-identity-link/index.ts`: CMS Edge Function source. It manually validates either CMS staff tokens (issue action) or LMS student tokens (status/redeem actions), so deployment must use `verify_jwt=false`; the function performs its own issuer-specific token verification.
- `cms/student-linking.html`: staff code-issuance UI.
- `lms/link-cms-student.html`: student redemption UI.
- `cms/index.html`: role-gated navigation entry for Super Admin/receptionist.
- `lms/dashboard.html`: entry point for the student linking flow.
- `tests/lms-cms-linking.spec.js`: mocked browser tests for identity linking; no live credentials or student records.
- `docs/CMS-LMS-STUDENT-DASHBOARD.md`: Phase 2 data contract, read-only access boundaries and release gates.
- `tests/lms-cms-dashboard.spec.js`: mocked LMS dashboard test for CMS profile, timetable, academic history and notifications.

## Required Edge Function environment

Configure only when separately approved for deployment:

- `SUPABASE_URL`: CMS project URL (provided by Supabase runtime).
- `SUPABASE_SECRET_KEYS`: CMS project's secret-key JSON, matching the existing function convention; never expose it to the browser.
- `SUPABASE_ANON_KEY` or `SUPABASE_PUBLISHABLE_KEY`: CMS public key for the user-scoped staff-role RPC.
- `LMS_SUPABASE_URL`: existing LMS project URL.
- `LMS_SUPABASE_PUBLISHABLE_KEY`: existing LMS publishable/anon key, used only to validate the LMS Auth token.\n- `LMS_SUPABASE_SECRET_KEYS`: LMS project's server-only secret-key JSON, matching the existing Supabase Edge Function runtime convention. The function uses it only after validating the LMS JWT and constrains the lookup to `students.auth_user_id = verified_user.id`; never expose this key to the browser.
- `CMS_LMS_ALLOWED_ORIGINS`: comma-separated exact origins where the LMS/CMS pages are hosted. Do not use a wildcard.

No service-role or secret key is added to browser files or Git.

## Security properties and limitations

- CMS private tables and RPCs are not granted to `anon` or `authenticated`; only `service_role` can use them.
- Private RPCs use an empty search path, schema-qualified objects, and restricted execute grants.
- Email must be verified on the LMS account and exactly match the existing CMS person email after trimming/case normalization.
- Latest active CMS enrollment roll number must exactly match the active LMS student record.
- Mapping uniqueness prevents one CMS person, LMS user, or LMS student record from being linked more than once.
- Code entropy is 192 bits; only a hash is persisted; replacement revokes old unused codes; expiry is seven days.
- The LMS Auth token is verified against the LMS project first. Only then does the function use the LMS service key for a narrowly constrained lookup by that verified user's `auth_user_id`; the service key is never returned or sent to the browser.\n- The edge function returns only link status, never the linked person's private profile or academic data.
- CORS is not authentication. Every action independently verifies its bearer token and authorization.
- No rate limiter is included in this first slice; the high-entropy single-use code limits guessing risk, but production abuse monitoring/rate limits remain a release requirement.
- If email or roll number differs, the workflow intentionally fails closed and requires staff to correct/verify the source records. It does not auto-merge by name or guess.
- This mapping does not yet enable CMS student records to appear in the LMS. A separate read-only, per-student CMS data endpoint is required next and must use this mapping to scope every query.

## Validation and release gate

- Mocked Playwright coverage checks staff authorization, code issuance UI, and LMS redemption UI.
- No CMS migration has been applied.
- No Edge Function has been deployed.
- No production Auth setting, RLS policy, data row, storage object, deployment or Blogger page has been changed.
- Before deployment, test on isolated CMS/LMS test projects with two students, a staff account, mismatched email/roll number, expired/revoked/reused code, and duplicate-link attempts. Re-run Supabase security advisors on the CMS project.
- Keep the PR unmerged until reviewed and until a separately approved non-production migration/function deployment and E2E run have succeeded.
