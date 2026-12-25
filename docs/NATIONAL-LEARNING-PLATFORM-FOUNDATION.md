# Nationalist Academy — All-in-One Learning Platform Foundation

_Status: proposal for review; no production or database changes._

## Product direction

Build one student-facing education and coaching portal for learners in Pakistan, from Matric/SSC through Intermediate/HSSC, undergraduate, postgraduate and MPhil, including verified board, university and open/distance-learning pathways.

The student experience is one account, one dashboard and one learning workspace. It should feel like a coherent learning platform inspired by proven Moodle workflows, not a collection of unrelated CMS/LMS sites.

The public-facing identity remains **Nationalist Academy – AIOU Coaching** unless the owner approves a different brand. The service is independent and must not imply affiliation, endorsement or official status from AIOU, any education board or university.

## Learner journeys

1. Discover a pathway: education level → board/university → programme/class → academic session → subjects/courses.
2. Register with email and verify the address; select an education pathway and set learning preferences.
3. See a personalized dashboard: enrolled courses, learning resources, assignments, quizzes, practice papers, progress and support requests.
4. Learn independently with notes, official-source links, accessible explanations, self-check quizzes and a study planner.
5. Request human support when access, connectivity or subject knowledge is a barrier.
6. Manage account, privacy, notification and marketing preferences.

## Product modules

| Module | First-class capabilities | Guardrails |
|---|---|---|
| Identity & profile | Email registration/verification, recovery, learner profile, pathway selection | Collect minimum data; optional roll/student ID only when required |
| Education catalogue | Levels, boards, universities, programmes, sessions, subjects and course codes | Every institution/programme has source, verification status and last-checked date |
| Course workspace | Course overview, lessons, learning objectives, resources and announcements | Keep institution-specific syllabus/version boundaries |
| Digital library | Original notes, study guides, permitted handouts, official links and past-paper references | Store only owned, licensed or permissioned files |
| Assignment Studio | Prompt explanation, planning, outline, research questions, citation assistance, formatting and draft feedback | No contract cheating, impersonation, fabricated citations or auto-submission |
| Quiz & mock exam | Practice MCQs, timed self-tests, explanations, attempt history and topic review | Separate practice from official/graded assessments; protect answer keys |
| Practice-paper studio | Syllabus-aligned revision papers and model answers | Clearly label predictions as unofficial practice, never guaranteed |
| AI learning suite | Tutor, notes explainer, quiz generator, language helper and study planner | Disclose AI use, cite source material where possible, allow correction and human review |
| Coaching help desk | Student request, tutor assignment, status, feedback and accessible support | Transparent scope, student authorship, privacy and service records |
| Progress & motivation | Course progress, study streaks, topic mastery and reminders | Avoid public exposure of student marks or sensitive performance |
| Communications | Transactional email, notices and optional newsletters | Separate operational email from explicit, revocable marketing opt-in |

## Education coverage and data model

Use normalized, versioned catalogue entities rather than hard-coded programme lists:

- education_levels: Matric, Intermediate, undergraduate, graduate, postgraduate, MPhil and equivalent.
- institutions: boards, universities and open/distance-learning providers.
- programmes: institution-owned programme/class/qualification.
- academic_sessions: session/year/term and applicable dates.
- subjects_courses: subject or course code, title, level and programme mapping.
- syllabus_versions: effective dates, source URL, verification state and reviewer.
- learning_resources: owner/licence, resource type, language, source and visibility.
- courses, course_sections, lessons, enrolments.
- assignments, student_drafts, feedback; keep assessed submission boundaries explicit.
- question_banks, questions, quiz_blueprints, quiz_attempts, responses, results.
- practice_papers, paper_questions, answer_guides, content_reviews.
- tutor_profiles, support_requests, service_events.
- consent_records, notification_preferences, email_suppression.
- audit_events for privileged changes and content verification.

All catalogue content must support draft, unverified, verified, needs_review and retired states. Verification records include source URL, issuer, reviewer and checked date. Do not present an unverified institution, syllabus or course code as official.

## Unified architecture direction

- Student application: one responsive student portal and navigation system. CMS/LMS split must not leak into the learner experience.
- Staff workspace: one coherent administration experience for catalogue, courses, content, tutors, support and moderation.
- Existing systems: audit and reuse working LMS course/quiz/security code and CMS staff workflows where suitable. Do not perform a big-bang rewrite.
- Data boundaries: the existing CMS/CoMS database and LMS database are distinct. Do not merge schemas or point one application at the other's project. Any future consolidation requires a separate data ownership, migration, RLS and rollback design.
- LMS Supabase identity: owner-confirmed intended LMS project is ktmeipbspavgvgecqzwg. The current browser config still references another project and must not be switched until the matching URL and publishable key, health and migration history are verified.
- AI gateway: treat the existing Cloudflare Workers AI GLM endpoint as an optional provider adapter, not a hard dependency. Cloudflare work remains paused until separately reopened; do not change Worker code, routes or secrets in this foundation phase.
- Hosting: use existing free-tier hosting where available. No provider change, domain change, paid plan or recurring service without explicit approval.
- Progressive enhancement: low-bandwidth pages, mobile-first layouts, accessible forms, resumable drafts where safe, and printable/downloadable learning resources.

## Privacy, email and minors

- Email is required for account verification and recovery. Do not assume this is consent to marketing.
- Marketing consent is a separate optional unchecked choice with timestamp, purpose/version and withdrawal path. Honour unsubscribe and suppression records.
- Publish a plain-language privacy notice before collection; explain purposes, retention, processors, deletion/contact route and AI-provider data handling.
- Collect only information needed for learning and account security. Do not collect CNIC, passwords, OTPs, payment credentials or unrelated sensitive data for ordinary learning.
- Design age-appropriate onboarding and guardian-consent checks where required for under-18 learners. Restrict public profiles and public leaderboards by default.
- Never expose one learner's profile, uploads, drafts, attempts, marks or support requests to another learner.
- Provide a manual/non-AI route when feasible and disclose when content is sent to an external AI provider.

## Legal, content and academic integrity

- Use original material, open licences, permitted excerpts and links to official sources. Keep licence/permission metadata and respond to takedown requests.
- Do not mirror complete copyrighted textbooks, paid keybooks or restricted course packs without permission.
- Clearly label AI-generated material and predicted papers as learning aids/practice, not official, guaranteed or institution-issued.
- Students remain the authors of assessed work. Provide explanation, research skills, outlining, feedback, proofreading and formatting—not ghostwriting or submission impersonation.
- No fake certificates, fabricated sources/data, forged institutional notices, guaranteed marks/admissions or misleading affiliation claims.
- Have a qualified Pakistani lawyer review the final privacy, consumer/service, copyright and child-safety obligations before public launch; this document is not legal advice.

## Free-first dependency policy

- Prefer existing code, browser-native APIs and actively maintained open-source libraries with compatible licences.
- No paid plugin, paid API, paid hosting or recurring charge is mandatory.
- Record dependency name, version, licence, purpose, maintenance status and any data sent to it.
- Verify free-tier limits, quotas, data retention and commercial-use terms before enabling any hosted service. Free tiers are limited and may change.
- Avoid adding a new dependency when existing code or a small, maintainable native implementation is sufficient.

## Delivery roadmap

### Phase 0 — Repository and security audit
- Map public/student/staff surfaces, routes, hosting manifests, auth flows, Supabase projects, migrations, RLS and test coverage.
- Identify duplicate dashboards and duplicated data ownership without moving files.
- Produce a reuse/retire/hold matrix and a dependency/licence inventory.
- Record blockers and baseline tests; do not write to provider projects.

### Phase 1 — Unified foundation
- Define canonical education catalogue and role/permission model.
- Define one student navigation, registration/profile journey and account preferences.
- Design staff content workflows and verification states.
- Add privacy/consent requirements and architecture decisions.
- Implement only after the audit confirms safe extension points.

### Phase 2 — Learning core
- Courses, lessons, library, enrolment, assignments support, quizzes, mock exams and progress.
- Preserve RLS and test cross-user isolation with synthetic accounts.

### Phase 3 — AI and coaching support
- Provider-neutral AI interface, learning tools, human support requests and tutor workflow.
- Add disclosure, usage limits, feedback and manual alternatives.

### Phase 4 — Pakistan-wide catalogue
- Launch AIOU and selected major boards/universities with verified source records.
- Expand institution-by-institution only as official syllabus and programme data is verified.

### Phase 5 — Growth and operations
- Consent-based newsletters, accessible low-bandwidth experience, analytics with minimization, support quality and security review.

## Phase 0 acceptance criteria

- Repository map and product-boundary diagram are current.
- PR #98 and PR #100 remain untouched and unmerged.
- LMS Supabase project mismatch is documented; no key is guessed or reused.
- No production database, authentication, student data, provider settings, domain or deployment is changed.
- Every proposed dependency is free/open-source or explicitly marked as requiring approval.
- Audit findings include reproducible file paths, test commands and observed results.