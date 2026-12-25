# Phase 6 — Student Analytics & Progress Dashboard

## Goal
Give learners a calm, trustworthy overview of their recorded learning activity. The page reads only browser-local learning data and does not claim to show official grades or account-wide records.

## User flow
1. Learner opens My Progress from the Learning Hub.
2. Overview cards show completed lessons, submitted practice attempts, focus sessions and sample course completion.
3. Weekly activity visualises dated lesson completions and quiz submissions from the last seven days.
4. Course progress updates when a learner marks one of the three sample lessons complete.
5. Practice insights show the average accuracy of submitted local demo quizzes.
6. Recent activity lists the latest dated lesson and quiz events.

## Wireframe
- Sidebar: Home, Courses, Study Workspace, My Progress and Notices.
- Header: breadcrumb, student analytics label, theme toggle and Learning Hub link.
- Hero: clear promise and local-data disclosure.
- Overview: four metrics.
- Middle: seven-day activity chart and course progress panel.
- Lower: practice insights and recent activity.
- Footer: browser-local privacy statement and independent-platform disclaimer.

## Data contract
- `aio-coaching-learning-demo.done`: array of completed sample lesson indexes.
- `aio-coaching-learning-demo.completedAt`: map of lesson index to ISO timestamp.
- `aio-coaching-learning-demo.attempts`: submitted sample quiz attempts with score, total and ISO timestamp.
- `aio-coaching-focus-sessions`: browser-local completed focus-session count from the Study Workspace.
- Missing, malformed or unavailable data defaults to honest zero/empty states. No sample analytics are seeded by the dashboard.
- Course completion is calculated against the three sample lessons in Education Foundations (course code 8601), not an official programme result.

## Design system and accessibility
Uses the shared orange #F67938, dark #171615, light #F7F6F4 theme, system Inter/DM Sans stack, rounded surfaces, visible keyboard focus and reduced-motion handling. Controls retain 44px minimum touch targets. Charts include text alternatives and per-day labels.

## Edge cases and boundaries
- New learner: all metrics show zero and descriptive empty states.
- Blocked or malformed localStorage: dashboard falls back to empty data; it does not invent activity.
- Old lesson state: existing `done` indexes remain supported; timestamps are added only for new completions.
- Quiz retry: only submitted attempts are recorded; selecting Retry does not create a new attempt.
- Offline: once loaded, analytics are computed locally without network requests.
- Privacy: no backend, Supabase, authentication, account linking, student records, marks or personal data writes.
- Course and quiz content is illustrative sample content, not official AIOU material. Nationalist Academy – AIOU Coaching is independent and not affiliated with AIOU.
