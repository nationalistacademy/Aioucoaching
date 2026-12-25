# LMS Academy — Phase 1 Architecture

**Status:** proposal for review; no migration applied and no LMS UI wired to the new tables.
**Product:** AIOU Coaching independent multi-university learning academy.
**Date:** 2026-12-05

## 1. Goal

Add a learner-facing catalogue and enrollment-request foundation for paid group tutoring, exam preparation, academic skills, research skills, and digital-skills offerings. Keep free AIOU reference resources separate from paid academy products.

## 2. Verified current architecture

| Component | Current role | Boundary |
|---|---|---|
| Blogger | Public content, free tools, discovery | Remains the public content site; no live Blogger changes in this phase |
| Student LMS | Student login, study dashboard, official AIOU reference catalogue | Supabase project `tjfqkawhojobdartjoki` |
| CoMS | Internal academy operations, people, batches, attendance and finance | Separate Supabase project `rumigitmputjpemgwpza`; do not merge schemas |

Read-only inspection of the connected LMS project found:
- `public.courses` already contains the official/reference course catalogue (153 rows at inspection). Its fields include course code/title, programme, level, credit hours, source URL, verification date and publication state.
- `public.tutor_directory` exists as a separate public tutor directory.
- The inspected LMS public schema did not contain `academy_offerings`, `academy_enrollment_requests`, `enrollments`, `course_sessions`, `student_subscriptions` or `quiz_attempts` at inspection time.
- The LMS dashboard currently reads published rows from `public.courses`; it does not implement paid academy enrollment.
- `profiles.role` is constrained to `student` and `admin`. Existing trusted `app_metadata.role` checks recognise `admin` and `teacher`, but a full tutor assignment/permission model is not yet established.
- CoMS already has `academic_batches`, `enrollments`, `course_enrollments`, academic sessions, course syllabi, and manual finance records. These belong to the separate CoMS project.

These are read-only schema metadata findings, not a claim that every live feature has passed end-to-end testing.

## 3. Architecture decisions

### Decision A — preserve the existing AIOU reference catalogue

Do not repurpose `public.courses` for paid services. It is an institutional/reference course catalogue and is already used by the student dashboard. Paid academy offerings must use a separate table and distinct UI labels.

### Decision B — multi-university metadata is descriptive, not AIOU-only

Each paid offering can optionally record `institution_name`, `programme_name` and `course_code`. These fields are plain text and are not foreign keys to `aiou_programmes` or `aiou_programme_courses`. This permits offerings for other universities and general skills courses without falsely implying institutional affiliation.

### Decision C — do not duplicate CoMS operations

CoMS remains the internal operations system for staff, academy batches, attendance and finance. Phase 1 LMS is a public course catalogue plus student enrollment-request intake. No cross-database writes, data replication, payment ledger, tutor payroll, or attendance synchronization is included. A later integration must use a reviewed server-side API contract, never direct cross-project database credentials.

### Decision D — one listing row represents one sellable cohort/offering in the pilot

For the first pilot, `academy_offerings` represents the actual purchasable course cohort/service: title, institution/programme context, delivery mode, schedule, dates, price and publication status. This avoids prematurely creating a complex course-template/cohort hierarchy. Normalize into templates and cohorts only after real operating requirements are measured.

### Decision E — request intake is not payment or course access

Phase 1 creates enrollment requests only. `accepted` means the academy has offered a place; it does not mean payment has been received, nor does it grant access to paid lesson content. Payment verification and entitlement activation are a separate Phase 2 gate. No payment gateway, wallet credentials, card data, bank details, screenshots or payment proof uploads are collected in Phase 1.

### Decision F — admin-only catalogue writes until tutor authorization is designed

Only a trusted admin claim in Supabase `app_metadata.role` can create, publish, edit or archive offerings and review enrollment requests. Do not trust user-editable `user_metadata`. Teacher/tutor self-service and assigned-cohort access are deferred until a tutor profile, assignment and least-privilege policy model is designed.

## 4. Phase 1 scope

### Must have
- Public read-only catalogue of published academy offerings.
- Filters/labels for institution, programme, category and delivery mode.
- Offering detail: learning purpose, schedule, dates, fee, currency, language and independent-platform disclaimer.
- Authenticated student enrollment-request submission.
- Student view of their own requests and current request status.
- Admin-only create/edit/publish/archive of offerings.
- Admin-only request review with reviewer identity and timestamp.
- Responsive, keyboard-accessible UI with loading, empty, error and success states.
- RLS and grant tests for anonymous visitor, student A, student B and admin.

### Explicitly later
- Online payment gateway, card handling, automated payment confirmation, refunds and payout splitting.
- Payment proof uploads or storage buckets.
- Tutor self-registration, tutor profiles, assignment to cohorts, tutor dashboard and teacher role expansion.
- Live class meeting links, attendance, recordings, certificates and course-content entitlement.
- Membership billing, coupons, subscriptions and recurring payments.
- Cross-database CoMS integration.
- Automated AIOU/other-university course scraping or unverified course imports.

## 5. Proposed data model

### `public.academy_offerings`

One public-facing course/coaching cohort or service listing. Main fields:
- Identity: `id`, unique `slug`, `title`, `summary`, `description`.
- Academic context: optional `institution_name`, `programme_name`, `course_code`.
- Product classification: `category`, `delivery_mode`, `language`.
- Schedule: optional `starts_at`, `ends_at`, `schedule_summary`, `timezone` (default `Asia/Karachi`).
- Enrollment window: optional `enrollment_opens_at`, `enrollment_closes_at`.
- Price: `fee_amount`, `currency` (pilot currency `PKR`). Price is data, not a promise of an active payment method.
- Governance: `status` (`draft`, `published`, `archived`, `cancelled`, `completed`), `created_by`, `created_at`, `updated_at` (maintained by a dedicated unexposed-schema, non-definer trigger).

Descriptions are plain text in Phase 1. Do not render untrusted HTML. `course_code` is descriptive and is not a foreign key to the AIOU reference catalogue.

### `public.academy_enrollment_requests`

Student request to join one offering. Main fields:
- `id`, `offering_id`, `student_id`, optional `student_message`.
- `status`: `pending`, `accepted`, `declined`. Student self-cancellation is deferred; no student update/delete grant is provided.
- `reviewed_by`, `reviewed_at`, `created_at`, `updated_at`.
- Unique constraint on `(offering_id, student_id)` prevents duplicate requests.

Do not duplicate name, email, phone, CNIC or other profile fields. Join to the authenticated profile only when needed and authorized.

## 6. Access matrix

| Action | Visitor | Student | Admin | Tutor/teacher |
|---|---:|---:|---:|---:|
| Read published offerings | Yes | Yes | Yes | Not separately enabled in Phase 1 |
| Read draft/archived offerings | No | No | Yes | No |
| Create/edit/publish offerings | No | No | Yes | No |
| Submit own enrollment request | No | Yes | Yes, as own account only | No |
| Read own request | No | Yes | Yes | No |
| Read/review all requests | No | No | Yes | No |
| Activate paid course access | No | No | No in Phase 1 | No in Phase 1 |

## 7. User flows

### Student
1. Open LMS Academy catalogue.
2. Filter or search published offerings.
3. Read full details, fee and schedule before applying.
4. Sign in or create an LMS account.
5. Submit one request for the selected offering.
6. See `Pending`, `Accepted`, `Declined` or `Withdrawn` status in My Requests.

### Admin
1. Sign in with a trusted admin account.
2. Create a draft offering and verify all public claims, schedule and fee.
3. Publish only after tutor availability and delivery details are confirmed.
4. Review pending requests and accept/decline with a recorded reviewer and timestamp.
5. Do not grant paid lesson access until a separately approved payment-verification workflow exists.

## 8. Pricing and payment decisions

Do not hard-code suggested marketing prices into SQL, HTML or JavaScript. The owner must confirm each course fee and refund/cancellation policy before publication. Phase 1 stores a clearly displayed fee only; it does not collect money.

Pakistan merchant gateway onboarding, fees and settlement terms must be confirmed directly with the selected provider. Official Easypaisa merchant FAQ lists mobile-account and OTC modes; JazzCash describes its gateway and Raast QR options. Provider onboarding and commercial terms are not inferred from public marketing pages. References: https://merchantportal.easypaisa.com.pk/faq/ and https://www.jazzcash.com.pk/accept-payments/payment-gateway

## 9. Security and privacy principles

- Enable RLS on every new exposed table; grants and RLS policies are separate controls.
- Revoke default broad privileges and grant only the exact operations required.
- Use `auth.uid()` for ownership and trusted `app_metadata.role` for admin authorization; never use `user_metadata` for authorization.
- Students can insert only a pending request for their own user ID and a published offering inside its enrollment window.
- Students cannot update review status, reviewer identity, timestamps or another student's request.
- No hard deletes for offerings or requests; archive/decline instead.
- No secrets or service-role key in browser code.
- No CNIC, bank/card data, OTP, payment screenshot or unnecessary contact data in Phase 1.
- Keep descriptions as text and escape them in the UI.

## 10. Supabase API exposure gate

Supabase announced that new public-schema tables are no longer automatically exposed to the Data API, with enforcement across projects from 2026-10-30. Therefore a migration plus grants/RLS is not enough: the owner must separately confirm that the required schema/tables are exposed in the project's Data API settings before frontend queries are enabled. This project setting has not been changed. Reference: https://supabase.com/changelog?types=breaking-change

## 11. Release gates

1. Review this architecture and the schema draft.
2. Generate a real migration filename with `supabase migration new` in a checked-out repository using the supported CLI.
3. Apply only to an isolated staging Supabase project, never the production LMS project.
4. Run pgTAP allow/deny tests and Supabase security advisors.
5. Build the student catalogue and admin offering manager against staging.
6. Run browser QA at mobile and desktop sizes, keyboard navigation and Urdu/English text.
7. Run real-account E2E with two students and one admin on staging.
8. Review privacy, pricing, tutor availability and refund policy before public launch.
9. Request separate approval before production migration, Data API exposure setting, merge or deployment.

## 12. Official technical references

- Supabase RLS guide: https://supabase.com/docs/guides/database/postgres/row-level-security
- Supabase API security: https://supabase.com/docs/guides/api/securing-your-api
- Supabase breaking-change changelog: https://supabase.com/changelog?types=breaking-change
- Existing repo policy: `AGENTS.md`, `docs/ACADEMIC-INTEGRITY-AND-LEGAL-GUARDRAILS.md`, `lms/README.md`, `docs/coaching-management/README.md`.

## 13. Non-goals and deployment status

This document is a proposal. No production database, CMS project, Blogger page/theme, LMS auth setting, payment provider, Worker, Vercel deployment or user/student record has been changed. No paid integration is added.