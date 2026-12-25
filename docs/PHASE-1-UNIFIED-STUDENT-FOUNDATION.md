# Phase 1 — Unified Student Foundation

_Status: UI prototype for review; not production-ready and not connected to student accounts._

## Implemented in this phase branch

- A standalone responsive education-pathway prototype at `lms/education-pathway-preview.html`.
- First-pass pathway fields: education level, institution type, institution name, programme/class, academic session and subjects/course codes.
- A live in-page preview to demonstrate how the student's selected pathway can shape later course discovery.
- Clear verification messaging: institution names and programmes are not treated as official until backed by source URL, reviewer and checked date.
- Independent-service disclaimer to avoid implying affiliation with AIOU, boards or universities.
- No third-party UI libraries or paid dependencies.

## Intentionally not connected yet

The current LMS browser configuration points to Supabase project `tjfqkawhojobdartjoki`, while the owner has confirmed `ktmeipbspavgvgecqzwg` as the intended LMS project. The matching URL, publishable key, health, Auth configuration, schema and RLS for the intended project have not been verified. Therefore this prototype does not call Supabase, persist profile details, collect real student data, or send marketing consent.

## Phase 1 completion gates

1. Verify access and status of the owner-confirmed LMS Supabase project.
2. Review existing profile tables, triggers, RLS and Auth metadata handling before proposing a migration.
3. Finalize canonical role matrix: learner, tutor, content manager, support, institution reviewer and super admin; enforce staff roles only through trusted claims/policies.
4. Design durable consent records separately from editable profile metadata. Marketing remains opt-in, unchecked by default, revocable and auditable.
5. Replace free-text institution values with a verified catalogue workflow, while retaining a safe "not listed" path.
6. Add persistence and account integration only after schema/RLS tests pass on a non-production staging project.

## Data contract proposal (not a migration)

- `education_levels`: canonical level key and display label.
- `institutions`: institution type, legal/display name, official website and verification state.
- `programmes`: institution, qualification/class, programme code and level.
- `academic_sessions`: institution-specific session/term and effective dates.
- `subjects_courses`: programme mapping, code, title and language.
- `syllabus_versions`: source URL, effective dates, reviewer, checked date and status.
- `student_pathways`: student, institution, programme, session and status.
- `consent_records`: student, consent purpose, policy version, affirmative action, timestamp and withdrawal timestamp.

All catalogue rows need explicit states: `draft`, `unverified`, `verified`, `needs_review`, `retired`. A missing or unverified institution must never be represented as an official partner or confirmed syllabus source.

## Validation performed

- Static source review only. No browser runtime, accessibility automation, Supabase test, deployment or student-account test is claimed.
- No database, Auth, student record, provider setting, domain or production deployment was changed.
