# Phase 8 — Student Community & Q&A

## Objective
Add a focused, course-oriented discussion space so learners can ask questions, share explanations and discover peer-learning help without turning the LMS into an always-on social feed.

## Student experience
- Community page linked from the Learning Hub and student navigation.
- Course filters for 8601, 8602, BS English and B.Ed.
- Search across course, title and discussion details.
- Latest / most-helpful sorting.
- Question composer with course, concise title and details.
- Helpful voting, reversible in the current browser.
- Report affordance with an explicit demo-only response.
- Empty state, keyboard-friendly dialog, visible focus, dark mode and responsive layouts.
- Community guidelines discourage sharing personal identifiers and private records.

## Design system
- Brand orange: #F67938; hover: #E96525.
- Light canvas: #F7F6F4; dark surface: #22201E; dark canvas: #171615.
- Inter / system sans; 8pt spacing rhythm; 10–16px control radii.
- Minimum 44px primary touch targets; reduced-motion support; semantic headings and labels.

## Data and safety boundaries
- This phase is a front-end demo only. Example discussions are explicitly labelled.
- User-created demo questions and helpful votes are stored in browser localStorage under `aio-coaching-community-demo-v1`.
- No Supabase, backend API, student-account linkage, private messaging, real moderation queue, email notifications, or student personal data is accessed.
- The report button does not send a report; it explains this limitation to the learner.
- Question validation discourages phone numbers and common student identifier patterns but is not a substitute for server-side validation or moderation.
- Do not treat demo posts, helpful counts or dates as real student activity.
- Nationalist Academy – AIOU Coaching is an independent learning-support platform and is not affiliated with AIOU.

## Acceptance criteria
1. Learning Hub exposes a Community shortcut and navigation link.
2. Community route renders title, course filters, search, discussion cards and guidelines.
3. Course filters and search return matching results; empty state appears when there are no matches.
4. Question form validates required fields and adds a browser-local demo post.
5. Helpful vote toggles on/off and updates the count.
6. Report action clearly states that it is demo-only.
7. Community layout has no horizontal overflow at 320, 360, 390, 430, 768, 1024 and 1440 CSS pixels.
8. Keyboard, visible focus, labels, dialog controls, dark theme and reduced-motion behavior remain usable.

## Validation and release gates
- Run `npm run check:inline-scripts` and `npm test` in GitHub Actions.
- Review browser QA against the exact PR head SHA before calling the phase accepted.
- Check all same-origin links and verify the page from Learning Hub.
- No merge, production deployment, Supabase change, schema migration, account linking, DNS/Worker changes or student imports are part of this phase.
- Backend moderation, authenticated posting and real community data require a separately designed and approved follow-up phase.
