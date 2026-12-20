# Application architecture

_Last verified: 2026-12-05. Re-check the repository before relying on paths or deployment state._

AIOU Coaching is a collection of static student surfaces plus two separate authenticated products. They share a visual language, not a database.

## 1. Product boundaries

| Surface | What it is | Data store | Deployment |
|---|---|---|---|
| Blogger site | Public pages, posts and the canonical programme directory | Blogger | Manual publish through Blogger |
| GitHub Pages / Netlify static site | Study app, tools, academic library, programme hub, LMS pages | Browser + LMS Supabase project | Static hosting |
| LMS (`lms/`) | Student learning portal: courses, lessons, quizzes, progress | AIOU LMS Supabase project | GitHub Pages (static files) |
| CMS (`cms/web/`) | College management: people, fees, invoices, payments, expenses | Separate `cms` Supabase project | Next.js hosting (Vercel target) |

The CMS must never use the LMS Supabase project, and LMS tables must never be added to `cms/supabase/`. The two products may look related, but their auth, roles and row-level security are independent.

## 2. Runtime map

```text
Browser
├── Blogger origin
│   ├── theme/Blogger XML/aioucoaching.xml (manual upload)
│   └── p/*.html, post/*.html         (body fragments, manual publish)
│
├── Static origin (GitHub Pages / Netlify)
│   ├── index.html, programs.html, site-directory.html
│   ├── app/                          (installable study app, own PWA scope)
│   ├── tools/, academic-library/, ui/, css/, js/
│   └── lms/*.html                    (Supabase browser client)
│
└── CMS origin (Next.js)
    ├── /login                        (public)
    └── /portal/**                    (authenticated, role-aware)
```

### Static surface

- `index.html` is the Blogger home body fragment, not a standalone document.
- `programs.html` is the Netlify entry point; `_redirects` maps `/` to it.
- `site-directory.html` lists every HTML file and is refreshed with `npm run build:site-directory`.
- Blogger body fragments live in `p/`, `post/` and `workshop/`; standalone documents never belong there. The legacy `posts/` and `pages/` pointer folders were removed. `docs/seo/` holds the SEO, Search Console and GEO guides.
- The current portal programme registry is `data/programmes.json`, consumed by `automation/scripts/build-portal-programmes.js` for `site/portal/`. The `academic-library/programmes/` hub and `p/programmes.html` are frozen legacy snapshots; the duplicate registry and `scripts/build-programmes.js` were removed in the main merge.

### LMS

The LMS is a static multi-page application:

```text
lms/signin-signup.html ──► Supabase Auth ──► lms/dashboard.html
                                              ├── course.html?id=…
                                              │   ├── lesson.html?id=…
                                              │   └── quiz.html?id=…
                                              │       └── quiz-result.html?attempt=…
                                              └── admin.html (staff role)
```

- Every page creates a browser Supabase client from `lms/supabase-config.js` (publishable key only).
- Auth, enrollment, quiz scoring and progress writes remain in the existing page scripts and database functions. The UI layer does not change those flows.
- `lms/auth.js` owns shared sign-in, sign-up, OAuth and password-reset helpers used by the auth pages.
- The signed-in dashboard uses `lms/glass-ui.css`, `lms/dashboard-ui.css` and `lms/announcements-ui.css`; it renders a side rail, academic record, study planner, course catalog and CMS announcements.
- `lms/cms-announcements.js` and `lms/cms-announcements-config.js` load published announcements from the CMS surface. Course, lesson, quiz, result and admin pages keep page-specific styles with their own responsive media queries.
- `signin-signup.html` and `reset-password.html` use `lms/glass-ui.css` and the shared auth helpers.

**Security boundary:** the dashboard is presentation only. Authorization is still enforced by Supabase RLS and trusted `app_metadata.role` values. Hiding a navigation item or button is not an access control.

### CMS

`cms/web` is a Next.js App Router application:

```text
middleware/proxy
  └── session refresh + redirect unauthenticated users to /login
        └── app/portal/layout.tsx (server)
              ├── reads Supabase user, profile and active roles
              ├── primaryRole() chooses the portal
              └── components/PortalShell.tsx (client)
                    ├── fixed desktop sidebar
                    ├── animated mobile drawer + focus trap
                    ├── topbar, role chip, avatar
                    └── main content

app/portal/<role>/page.tsx        dashboard (server data + PortalHome)
app/portal/<role>/<record>/...    tables (server components)
```

- `app/layout.tsx` owns metadata and global styles.
- `app/login/page.tsx` is a client component; it signs in with Supabase and redirects to `/portal`.
- `app/portal/layout.tsx` is a server component. It fetches the user, `profiles.person_id`, active `person_roles`, and passes a role-specific navigation array to the shell.
- `components/PortalHome.tsx` renders the responsive dashboard hero and stat cards.
- `components/PageHeader.tsx` gives records pages a consistent heading and description.
- `components/*Table.tsx` are server components. They query Supabase and render the shared responsive table markup.
- `app/portal/loading.tsx` shows a skeleton during route transitions.
- `middleware.ts` still uses the current Next.js middleware convention; the build reports a deprecation notice for the newer `proxy` naming. Do not rename it without checking the installed Next.js docs and testing auth redirects.

### CMS roles and navigation

`lib/roles.ts` is the single priority list. `primaryRole()` selects one portal, and the layout uses the matching navigation:

| Role | Portal |
|---|---|
| admin | `/portal/admin` |
| principal / vice principal | `/portal/principal` |
| accountant | `/portal/accountant` |
| teacher | `/portal/teacher` |
| student | `/portal/student` |
| parent | `/portal/parent` |
| staff | `/portal/staff` |

Navigation only links to routes that exist. Principal invoice and expense routes were added because the sidebar already exposed those destinations; teacher attendance and parent invoices links were removed because no corresponding pages exist.

## 3. Design system

The public visual language comes from `theme/home.html` and `css/theme.css`:

- warm paper background, near-black ink, orange accent (`#f67938` / `#b8470f`)
- rounded 20–30px cards, soft shadows, generous spacing
- editorial display headings and compact uppercase labels
- subtle hover lift and underline/indicator motion

The CMS and LMS reuse those ideas with their own layers. The CMS tokens live in `cms/web/src/app/globals.css`; the LMS uses its glass/neumorphic layers (`lms/glass-ui.css`, `lms/dashboard-ui.css`, `lms/announcements-ui.css`) with the same orange brand accent.

### Responsive behaviour

| Width | CMS | LMS |
|---|---|---|
| ≥ 1024px | Fixed 272px sidebar, main offset, desktop topbar | Dashboard side rail and multi-column workspace |
| 981–1023px | Off-canvas drawer, overlay, compact topbar | Dashboard grid collapses per its media queries |
| ≤ 980px | Drawer navigation | Dashboard workspace becomes a single column |
| ≤ 760px | Two-column stats, tables become stacked cards | Single-column panels and stacked course rows; auth pages stack |
| ≤ 430px | Single-column stats | Tighter gutters and single-column cards |

### Motion and accessibility

- The CMS drawer uses a 340ms cubic-bezier slide; nav items lift on hover and show an orange active bar.
- `prefers-reduced-motion: reduce` disables transitions and animations.
- The CMS mobile drawer supports Escape, overlay click, focus placement, focus return and a Tab trap.
- CMS tables keep real `<table>` semantics on desktop and use `data-label` values on mobile cards.
- The CMS skip link, visible focus rings, labelled controls and `aria-current` are part of the shell. The LMS keeps semantic landmarks and its own focus styles.
- The CMS topbar avatar and decorative marks are `aria-hidden`; the visible role chip carries the role text.

## 4. Where to change what

| Change | File(s) |
|---|---|
| CMS colors, spacing, animations, table cards | `cms/web/src/app/globals.css` |
| CMS navigation or role landing | `cms/web/src/app/portal/layout.tsx`, `cms/web/src/lib/roles.ts` |
| CMS drawer/topbar behaviour | `cms/web/src/components/PortalShell.tsx` |
| CMS dashboard content | `cms/web/src/components/PortalHome.tsx` + role `page.tsx` |
| CMS records page heading | `cms/web/src/components/PageHeader.tsx` |
| LMS dashboard look | `lms/glass-ui.css`, `lms/dashboard-ui.css` |
| LMS announcements | `lms/announcements-ui.css`, `lms/cms-announcements.js` |
| LMS auth flow/UI | `lms/auth.js`, `lms/signin-signup.html` |
| LMS page-specific data logic | the page's inline `<script>` (avoid UI-only edits there) |
| Public brand tokens | `css/theme.css`, `css/brand.css`, `theme/home.html` |
| Full folder map | `docs/REPO-STRUCTURE.md` |

## 5. Build and verification

```bash
# CMS
cd cms/web
npm ci
npm run build
npm run lint
npm run dev        # http://localhost:3000

# Static data and generated-page checks
node automation/scripts/validate-data.js
node automation/scripts/build-portal.js --check
node automation/scripts/build-portal-landing.js --check
node automation/scripts/build-portal-programmes.js --check
```

The CMS build and lint are verified after the main merge (see the pull-request notes). The LMS has no bundler step; its signed-in pages require a Supabase session to exercise end to end.

## 6. Non-goals and risks

- No auth, enrollment, quiz, score or student-record behaviour is changed by the UI layer.
- No CMS or LMS migration is part of this work.
- No deployment or live Blogger publish is implied by a repository change.
- The LMS dashboard depends on the markup and config contracts in `lms/dashboard.html`, `lms/auth.js` and `lms/cms-announcements*.js`. Changing those contracts requires updating those files together.
- The CMS and LMS are separate products. Shared visual tokens do not mean shared data or shared sessions.
