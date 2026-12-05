# LMS Academy — Phase 2 Student Experience

**Status:** implementation draft on a feature branch; not deployed.  
**Scope:** learner catalogue and enrollment request UI, plus the minimum trusted-admin controls needed to operate the pilot.

## Included

- `lms/academy.html`: public published-offering catalogue, search and filters, fee/schedule context, authenticated request submission, and the signed-in student's own request statuses.
- `lms/academy-admin.html`: trusted `app_metadata.role = admin` gate, draft offering creation, publish/archive controls, and accept/decline review with reviewer identity and timestamp.
- `lms/dashboard.html`: Coaching Academy navigation; admin navigation is shown only when the signed-in JWT has the trusted admin claim.
- `tests/academy-ui.spec.js`: browser checks using a mocked Supabase client for student request flow, non-admin denial and admin workspace access.

## Guardrails

- Existing `public.courses` remains the AIOU reference catalogue. Paid academy products use `public.academy_offerings`.
- All offering descriptions and student messages are rendered as escaped text, not trusted HTML.
- Students can see their own requests only; database RLS remains the authorization boundary.
- The admin UI checks the trusted JWT claim for navigation and early denial, but database RLS is still authoritative.
- New offerings are saved as drafts. Publishing is a deliberate admin action.
- Accepted means a place was offered; it is not payment confirmation and does not grant paid-content entitlement.
- No payment collection, proof upload, bank/card details, tutor self-service, attendance, certificates or CoMS synchronization is included.
- AIOU Coaching is independent and does not claim affiliation with AIOU.

## Required backend release gates

1. The Phase 1 schema draft must pass the isolated Supabase migration and pgTAP RLS workflow.
2. The LMS project's Data API exposure setting for the two new tables must be reviewed and separately approved before a live browser can query them.
3. Apply a generated migration only to an approved isolated staging project.
4. Verify catalogue read, student own-request isolation, duplicate-request rejection and admin review with separate real accounts.
5. Run mobile/desktop browser QA and keyboard checks against staging.
6. Obtain separate approval before production migration, merge or deployment.

## Known limitations

- The student sign-in link returns to the LMS sign-in page; after login the learner can reopen the catalogue and submit the request.
- The fee is informational. There is no checkout, payment status, receipt, refund or paid-content access workflow.
- Tutor assignment, meeting links, attendance and course materials remain out of scope.
- If the database migration or Data API exposure is not available, the UI shows an error instead of pretending the request was saved.

## Rollback

Revert the Phase 2 feature branch/PR. It adds static LMS pages, a dashboard link, and browser tests only; it does not modify hosted data or Auth configuration.
