# Phase 1 — Secure student profile milestone

Status: implementation draft on the Phase 1 feature branch; not deployed and not connected to the live LMS database.

## Prepared in this milestone
- lms/student-profile.html: responsive learner education-pathway profile editor.
- supabase/migrations/20261225000000_student_learning_profile_fields.sql: additive columns on the existing public.profiles table.
- tests/student-profile.spec.js: fail-closed and migration contract checks.
- Dashboard navigation link to the new profile page.

The editor reads and updates only the signed-in user's existing profile row. It does not create profiles, change roles, alter student IDs, touch marks/enrolments, or collect marketing consent. It requires a verified email and never creates a duplicate profile row.

## Security model
- SQL grants UPDATE only on the five new learner-editable columns.
- Existing profile row-level security must continue enforcing id = auth.uid() for student self-updates.
- Browser update is additionally constrained by the authenticated user's ID. This is defense in depth, not a substitute for RLS.
- No service-role key, staff role selector, or user-editable role field is present.
- Institution and programme values are learner-entered and unverified.

## Blocking verification
The checked-in lms/supabase-config.js currently points to tjfqkawhojobdartjoki, not the owner-confirmed LMS project ktmeipbspavgvgecqzwg. Supabase management access to the intended project returned permission denied.

Therefore the config was not changed, the migration was not applied, and the profile page deliberately blocks data access unless the configured project reference matches the intended project. The intended project's health, URL, publishable key, existing profiles schema, RLS and migration history remain unverified. Existing Auth accounts may belong to the legacy project; account migration is a separate task.

## Validation
- Repository source inspection completed for the existing sign-up flow, dashboard profile reads, profile column grants/policies and prior migration history.
- Static source review performed.
- Browser runtime, migration execution, RLS tests, cross-student isolation tests and live Auth tests were not run.
- No database, student records, secrets, deployment or domain changed.

## Activation gates
1. Verify access and ACTIVE_HEALTHY status of the intended Supabase project.
2. Inspect public.profiles, triggers, grants, RLS policies and migration history on that exact project.
3. Confirm the baseline LMS schema and Auth user migration plan.
4. Apply the migration only to an explicitly approved staging environment after schema review.
5. Run two-student isolation tests and verify that one student cannot read or update another student's profile.
6. Only then update browser config with the matching URL and publishable key and test registration, verification, recovery and profile persistence.
