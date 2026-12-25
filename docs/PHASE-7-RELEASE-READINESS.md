# Phase 7 — Quality, Accessibility & Release Readiness

## Objective
Establish repeatable evidence that the core student-facing learning journeys are usable, accessible at a practical baseline, responsive and internally navigable before any release decision.

## Scope
- Learning Hub → course detail → lesson reader → practice quiz.
- Study Workspace: focus timer, notes and flashcards.
- My Progress: honest local activity, empty states and theme.
- Accessibility smoke checks: document language/title, primary heading, main landmark, named form controls, image alt attributes and keyboard operation.
- Internal link response checks and responsive overflow checks from 320px through desktop.
- Capture test failures in GitHub Actions; keep browser QA as a required review signal.

## Acceptance criteria
1. Core pages render with a document title, language declaration and visible primary heading.
2. Interactive controls expose an accessible name; images have alt attributes; pages provide a main landmark.
3. Internal same-origin links return a successful HTTP response.
4. No horizontal page overflow at 320, 360, 375, 390, 430, 768, 1024 and 1440 CSS pixels.
5. Keyboard can reach a primary control and activate the focus timer.
6. Existing Phase 4–6 learning, study workspace and progress tests remain green.

## UX and design checks
- Maintain the shared orange #F67938, dark #171615 and light #F7F6F4 design tokens.
- Preserve visible focus indicators, 44px minimum touch targets, reduced-motion behavior and readable light/dark states.
- Keep navigation labels consistent and avoid introducing new dashboard clutter.
- Empty and error states must be truthful; do not invent learner marks, course completion or account-wide metrics.

## Release gates
- Review all Browser QA and LMS security workflow results against the exact PR head SHA.
- Review any accessibility, responsive, link or interaction failures and fix them in a feature branch.
- Confirm no secrets, credentials or student personal data are present in changed files.
- Confirm deployment preview and rollback documentation before a separate release decision.
- Production deployment, DNS/Worker changes, Supabase changes, migrations, student imports, PR merges and account configuration are outside this phase and require separate explicit approval.

## Boundaries
This phase adds test coverage and a release-readiness checklist only. It does not certify legal compliance or a formal WCAG conformance audit. No Supabase or production data access is required. Nationalist Academy – AIOU Coaching remains an independent learning-support platform and is not affiliated with AIOU.
