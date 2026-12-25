# AIOU Coaching — React interface migration plan

**Status:** Phase 0 foundation is established. Phases 1–6 have partial React previews, discovery work or tool migrations in progress; none is a production cutover. Phase 7 release readiness remains pending.  
**Branch:** `feat/react-everywhere-foundation`  
**Scope:** public website, student LMS, tutor workspace, admin workspace, and coaching CMS.

## Goal

Move user-facing interfaces to React while using semantic HTML5 and modern CSS3. Deliver one coherent, responsive design system without forcing all products into one database or changing live services.

## Existing surfaces verified in the repository

| Surface | Current implementation | Migration target |
|---|---|---|
| Public website | Blogger theme XML + Blogger Page/Post fragments | React public site with preserved content, canonical URLs, metadata and redirects |
| Student app | Plain HTML/CSS/JS PWA under `app/` | React PWA; retain offline scope and local-only favourites/history |
| Study tools + academic library | Standalone HTML/JS pages | Reusable React tool shells and progressively migrated feature modules |
| Student LMS | Static HTML pages + Supabase browser client | React routes for auth, dashboard, courses, lessons, quizzes, results and staff tools |
| Tutor workspace | Currently distributed across staff/teacher capabilities | Role-aware React workspace using existing authorized LMS/CMS capabilities; no new role grants |
| Admin workspace | Static LMS admin + CMS role dashboards | React admin surfaces, preserving separate product/data boundaries |
| Coaching CMS / ERP | Existing Next.js 16 + React 19 app and legacy static CMS | Continue React/Next.js; consolidate UX only where data ownership and authorization remain explicit |

## Architecture rules

1. **React is a presentation migration, not a database migration.** Keep the LMS Supabase project and CMS Supabase project separate. Never point one product's queries or migrations at the other product's database.
2. **Preserve authorization.** RLS and trusted server-side role checks remain the source of truth. Hiding a route or button is not authorization.
3. **No client secrets.** Only publishable/anon keys may reach browser code. Service-role keys stay server-side and are never exposed through `NEXT_PUBLIC_*`.
4. **Progressive replacement.** Keep current HTML/Blogger routes working until their React equivalents pass parity and regression tests.
5. **URL and SEO continuity.** Build a route inventory, preserve canonical URLs and metadata, and use explicit redirects only after destination verification. Do not remove Blogger pages or upload a new theme as part of this branch.
6. **PWA safety.** Preserve the existing app's service-worker scope. Authenticated LMS/CMS routes, student records and private files must never enter public/offline caches.
7. **Accessibility and performance.** Semantic HTML5, keyboard support, visible focus, reduced motion, responsive 320–1440px layouts, low-bandwidth assets, Urdu/English and RTL/LTR support.
8. **No fake functionality.** The new shell is labelled as a migration preview. A route is not considered migrated until it is connected to its real data/actions and tested.
9. **No provider changes.** No production deployment, DNS, Blogger publication, Supabase configuration, schema migration, role grant, or student-data operation in this phase.

## Delivery phases

### Phase 0 — Foundation (this PR)
- Establish the isolated React app shell and route map.
- Define shared visual and accessibility contracts.
- Record existing surfaces and migration boundaries.
- No existing production interface is replaced.

### Phase 1 — Public website and study app
**Progress:** initial React landing page and Study App workspace are implemented on the migration branch. Blogger content parity, full route inventory, PWA/offline parity and SEO validation remain open. See `docs/REACT-PHASE-1-STATUS.md`.
- Inventory every Blogger page/post, current slug, canonical URL, metadata and internal link.
- Rebuild public layouts and reusable content components in React.
- Preserve independent-site disclosure, privacy/terms/disclaimer, authoring standards and official-source links.
- Migrate the installable study app with its offline scope and local-only data.
- Validate SEO, sitemap, robots, structured data, mobile, Urdu/RTL and link parity.
- Keep Blogger live until a separately approved cutover.

### Phase 2 — Blogger public pages and URL continuity
- Preserve Blogger Page/Post URLs, content, metadata and canonical behaviour in a parallel React preview.
- Keep privacy/terms review-required until current practices and source wording are verified.
- Do not publish, redirect the live domain or claim SEO continuity before a complete inventory and approved cutover.

### Phase 3 — Student LMS
- Migrate sign-in, password reset, dashboard, course, lesson, quiz, result and student profile interfaces.
- Reuse existing LMS Auth and data contracts; do not modify schema or project references.
- Add Student A/Student B isolation tests and forbidden-write tests before release.

### Phase 4 — Tutor workspace
- Map the actual trusted tutor/staff roles and existing permissions.
- Migrate only supported workflows; do not invent permissions or bypass RLS.
- Test assigned-student/course scope and negative access cases.

### Phase 5 — Admin and CMS
- Migrate admin and staff experiences in their owning apps.
- Keep CMS/ERP data in its dedicated Supabase project.
- Review all privileged actions and server-side authorization.
- Preserve audit trails and approval workflows.

### Phase 6 — Tools and academic library
- Migrate tools in small groups with before/after behaviour tests.
- Preserve downloads, print output, DOCX/PDF exports, local drafts, source attribution and academic-integrity notices.
- Keep legacy pages available until parity is proven.

### Phase 7 — Cutover readiness
- Full route/link inventory and redirect matrix.
- Accessibility, responsive, RTL/LTR, performance, security and browser regression.
- Preview deployments only; explicit owner approval required for each production cutover.

## Acceptance gate for every migrated route

- [ ] Existing URL or approved redirect is documented.
- [ ] Real feature parity is verified; no placeholder-only route is counted as complete.
- [ ] Loading, empty, error, success and unauthorized states exist.
- [ ] Keyboard, focus, reduced-motion and screen-reader labels are checked.
- [ ] 320px, 375px, 768px and desktop layouts pass.
- [ ] Urdu/English and RTL/LTR are checked where applicable.
- [ ] Authenticated data stays out of public caches.
- [ ] RLS/server authorization is tested independently of UI visibility.
- [ ] Existing exports, print, offline and deep links pass regression tests.
- [ ] Build, lint and relevant Playwright tests pass.
- [ ] Rollback path is documented.
- [ ] No production change was made without separate approval.

## Explicitly out of scope for this foundation

- Merging existing open PRs.
- Applying SQL migrations or changing database grants/RLS.
- Changing Supabase project references, Auth settings or user roles.
- Publishing Blogger pages/theme or changing domain/DNS.
- Production deployment or student data import.


## Phase 2 — Blogger public pages and URL continuity (in progress)

Initial React routes are implemented for the canonical Blogger Page paths. See [the route/content map](REACT-PUBLIC-SITE-MIGRATION.md). BrowserRouter and Vercel rewrites preserve the existing `/p/<slug>.html` route pattern inside the preview. The preview is explicitly noindex. Privacy and Terms remain review-required; the contact form and student authentication are not reimplemented. Blogger Posts remain unported because the repository currently has only a post template and no post body inventory. At commit `ee2fd05087687ac1daf99f222a0d55b02fa1d44f`, React frontend build, Node.js CI and Browser QA all passed. A later documentation/UI commit must pass its own checks. No production domain cutover, redirect, Blogger publish, or deployment has been performed.


## Phase 3 — Student LMS React preview (in progress)

The first student workspace UI increment is implemented at `/student` with overview, course search, planner and announcements views. All visible metrics and course records are sample-only; no auth, Supabase client, real student data or writes are connected. A client-injected repository adapter and contract tests now document the existing LMS Auth, dashboard, course, lesson, quiz and result operations, but the adapter is not instantiated by the UI. The LMS Supabase project reference remains a hard blocker pending owner/deployment verification. See [Student LMS route and safety map](REACT-STUDENT-LMS-MIGRATION.md) and [backend adapter contract](REACT-LMS-BACKEND-ADAPTER.md). The connected Vercel account currently exposes the CMS-root project, whose preview returns 404 for `/student`; the separate LMS Vercel project is not accessible through the current connection. No project settings were changed.


## Phase 4 — Tutor workspace discovery preview (in progress)

An evidence-led React preview is now available at `/tutor`. It maps only the three staff authoring workflows observed in `lms/admin.html` (course creation, quiz creation and question creation), documents the protected answer-key RPC boundary, and lists learner assignment, batch scope, grading/review, attendance and messaging as unverified. The preview contains no Auth client, Supabase client, student records, staff writes or role grants. The existing LMS staff page remains the operational source of truth. See [Tutor workspace evidence and activation gates](REACT-TUTOR-WORKSPACE-MIGRATION.md).

Phase 3 student backend activation remains blocked on verifying the intended LMS Supabase project and the separate LMS Vercel deployment. Phase 4 discovery can proceed in parallel, but a functional tutor portal cannot be connected until the same project-ownership and non-production authorization gates are satisfied.


## Phase 5 — Admin workspace discovery preview (in progress)

A React `/admin` discovery preview now documents the current CMS admin navigation (Dashboard, Students, Invoices, Payments and Expenses) and the role-routing map observed in `cms/web/src/app/portal/page.tsx` and `portal/layout.tsx`. It contains no live CMS/LMS clients, student or financial records, role mutations or database writes. CMS and LMS remain separate. See [Admin workspace evidence and activation gates](REACT-ADMIN-WORKSPACE-MIGRATION.md). Functional activation remains blocked on per-route authorization/RLS review and non-production role-isolation tests.


## Phase 6 — Tools and academic library (in progress)

The Study App catalogue currently contains 21 tool entries, 12 academic-library entries and 8 portal links. Twelve tool workflows have React-native workspaces/routes; remaining catalogue entries still resolve to legacy destinations. Catalogue presence alone is not evidence of React migration.

First React-native migration slice: the existing custom MCQ Quiz Generator workflow is available at `/study/quiz` and from the Study App navigation/catalogue. It preserves the legacy six-field input format, four choices, A–D key, configurable count, sample questions, practice attempt, instant score/percentage and retry. Input is rendered safely as React text and no server, account, database or external AI call is involved. The original `tools/quiz-generator.html` remains unchanged. Automated contract tests cover validation, core flows, safe rendering and responsive/accessibility contracts. Remaining tools, academic-library content parity, document exports, print parity and offline behaviour remain future Phase 6 slices; do not count the phase complete yet.


### Phase 6 implementation update — Assignment Writer and Report Builder
- Added `/study/assignment` and `/study/report` React workspaces, linked from the existing Study App tool catalogue.
- Assignment Writer provides metadata, question-wise outline scaffolding, editable student-authored content, copy and HTML export.
- Report Builder provides four report-type structures, editable sections, verified notes/source log, a final review checklist, HTML export and browser print-to-PDF.
- Both tools avoid the legacy browser-side AI Worker configuration and do not connect to a backend or persist draft data. Legacy HTML tools remain unchanged.
- Report Builder supports DOCX export through the existing `docx` library. Secure AI-assisted drafting remains unimplemented; the legacy browser-side Worker integration stays disconnected.


### Phase 6 follow-up — Report Builder Word export
- Added the existing `docx` library as a frontend dependency and implemented a genuine `.docx` export for the React Academic Report Builder.
- Browser QA now inspects the generated Office ZIP and confirms the supplied section text is present in `word/document.xml`.
- Remaining unimplemented legacy parity is secure AI-assisted section drafting; the old browser-side Worker integration remains intentionally disconnected.


### Phase 6 follow-up — Cover Page and Cover Sheet
- Migrated the assignment cover designer and Urdu cover sheet into React routes: `/study/cover-page` and `/study/cover-sheet`.
- Added six cover design templates, custom colors/type sizing, optional logo upload, editable student/course metadata, A4 preview, and standalone HTML/print export.
- Cover sheet includes Urdu student/tutor sections, student ID digit boxes, due/dispatch dates, and 12-question marks grid.
- No third-party image rendering service or backend was added.

- Follow-up QA: explicit React Router entries and initial-view overrides were added after the first cover-page browser run did not find its heading. Node 18's legacy static-server matrix now skips React-preview-only tests; Node 20/22 and dedicated Browser QA own those cases.

- Completed export follow-up: both cover tools now support local PDF, PNG and JPG rendering in addition to standalone editable HTML and print-to-PDF. No remote conversion API is used.


### Phase 6 follow-up — Guess Paper, BS/BBA and Course Advisor
- Added React-native Guess Paper Generator and BS & BBA Guess Paper workspaces with separate routes, catalogue entries, local browser persistence and export/print support.
- Added the Course & Admission Planner at `/study/course-advisor`. It uses a verification checklist rather than stale eligibility/fee predictions; its legacy Blogger tool remains unchanged.
- The planner does not decide admission eligibility or predict programme availability. Current AIOU requirements must be checked against official session sources.
- These tools remain browser-local previews; no account, backend write or production Blogger change is part of this migration.
