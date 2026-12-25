# Phase 4 — Unified Student Learning Hub

## Objective

Introduce a student-facing entry point that makes the existing LMS feel like one organised learning workspace without deleting or replacing the current dashboard, course, lesson, quiz, or authentication routes.

## Delivered in this branch

- New responsive entry page: `lms/learning-hub.html`.
- Student navigation shortcuts route to existing dashboard sections: courses, study planner, academic record, and announcements.
- Clear sign-in and dashboard entry points.
- Mobile horizontal navigation, responsive card layout, keyboard-visible focus inherited from native links, and reduced-motion support.
- Independent-platform disclaimer; no claim of AIOU affiliation.
- Playwright coverage for key destinations and narrow mobile layout.

## Integration boundary

This milestone is a presentation/navigation layer only. It does not query or mutate Supabase, merge accounts, change role grants, or assume that the renamed Portal database is the LMS database. Existing LMS routes and Supabase configuration remain untouched.

## Known integration blockers

- The LMS documentation and profile milestone have referenced different Supabase project refs. The live target must be confirmed before any profile, Auth, or cross-system integration.
- The existing dashboard is the current data-backed workspace; this new hub links to it rather than duplicating its data queries.
- No real-account RLS isolation test or production deployment is claimed by this milestone.

## Acceptance checks

- Learning Hub page loads as a static route.
- Main navigation links resolve to existing LMS dashboard anchors.
- Mobile viewport at 375px has no horizontal document overflow.
- Browser QA and Node.js CI must pass on the resulting pull request before review is requested.

## Explicit non-goals

No database migration, Supabase Auth or RLS changes, account linking, student data import, role changes, production configuration, domain changes, deployment, or merge.
