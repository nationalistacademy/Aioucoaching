# React migration — Phase 1 implementation status

**Branch:** `feat/react-everywhere-foundation`  
**PR:** [#111 — React foundation](https://github.com/nationalistacademy/Aioucoaching/pull/111)  
**Status:** In progress; preview only.

## Implemented in this increment

- React public landing page at the root route with clear entry points to the Study App, academic library and existing LMS.
- React Study App workspace at `#/study` with Home, Tools, Library and Saved views.
- Migrated the existing Study App catalog into a React data module: 20 tools, 12 academic-library entries and 8 portal links.
- Search by tool name, description, ID and tags; filter by tool group.
- Local-only favorites and recent-page history using the existing `aiou-study-app-v1` localStorage key.
- Responsive cards, mobile tab navigation, online/offline status indicator, empty states and independent-study disclaimer.
- Static-host-safe hash routing; existing static routes remain separately available.

## Source inventory reviewed

- `p/README.md`: Blogger Page sources and publishing constraints.
- `docs/BLOGGER-THEME-COMPATIBILITY.md`: Blogger theme hooks, tokens and fragment-only rules.
- `docs/BLOGGER-HTML-CODING-RULES.md`: content, SEO, accessibility and pre-publish checks.
- `app/README.md`, `app/data.js`, `app/app.js`, `app/app.css`, `app/manifest.webmanifest`, `app/sw.js`: current Study App behaviour and PWA boundaries.
- `README.md`: existing site directory, academic library, tools, Blogger sources and separate LMS.

## Known remaining work (not claimed complete)

- Complete Blogger Page/Post URL, canonical, metadata, internal-link and content inventory.
- Port Blogger pages and posts into React content templates without inventing legal/privacy facts or publishing unreviewed policy content.
- Reconcile every legacy app link against the current route registry; validate each destination.
- Restore installable PWA parity for the React app only after defining a safe, app-specific service-worker scope and cache allowlist. The existing `/app/` service worker is untouched.
- Add route-level SEO metadata, sitemap/robots strategy, structured data review and canonical/redirect matrix.
- Verify all tool/library links and content parity, including Urdu/RTL and dark-mode needs.
- Run dependency install, production build, lint/static checks, accessibility review and browser tests. No build or browser test is claimed as passing in this increment.

## Safety and change boundaries

- Existing Blogger theme, Blogger pages/posts, static Study App, tools, LMS and CMS were not edited or removed.
- No Supabase/Auth/schema/RLS/role changes; no student data or credentials were added.
- No production deployment, DNS change, Blogger publication or cutover.
- The React app is a parallel preview. Legacy experiences remain the source of truth until explicit review and cutover approval.
