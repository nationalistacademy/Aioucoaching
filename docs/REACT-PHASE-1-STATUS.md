# React migration — Phase 1 implementation status

**Branch:** `feat/react-everywhere-foundation`  
**PR:** [#111 — React foundation](https://github.com/nationalistacademy/Aioucoaching/pull/111)  
**Status:** In progress; preview only. No production cutover.

## Implemented in this increment

- React public landing page at the root route with clear entry points to the Study App, academic library and existing LMS.
- React Study App workspace at `/study` with Home, Tools, Library and Saved views, using React Router `BrowserRouter` path routing.
- Migrated the existing Study App catalogue into a React data module: 21 tools, 12 academic-library entries and 8 portal links.
- Search by tool name, description, ID and tags; filter by tool group.
- Local-only favorites and recent-page history using the existing `aiou-study-app-v1` localStorage key.
- Responsive cards, mobile tab navigation, online/offline status indicator, empty states and independent-study disclaimer.
- Vercel preview rewrites support BrowserRouter deep links; existing Blogger and static routes remain separately available. This is preview URL handling, not a live-domain cutover.

## Source inventory reviewed

- `p/README.md`: Blogger Page sources and publishing constraints.
- `docs/BLOGGER-THEME-COMPATIBILITY.md`: Blogger theme hooks, tokens and fragment-only rules.
- `docs/BLOGGER-HTML-CODING-RULES.md`: content, SEO, accessibility and pre-publish checks.
- `app/README.md`, `app/data.js`, `app/app.js`, `app/app.css`, `app/manifest.webmanifest`, `app/sw.js`: current Study App behaviour and PWA boundaries.
- `README.md`: existing site directory, academic library, tools, Blogger sources and separate LMS.

## React-native tool workspaces currently linked

Seventeen catalogue workflows now have React-native routes/workspaces on this branch:

1. Quiz Builder (`/study/quiz`)
2. Assignment Writer (`/study/assignment`)
3. Academic Report Builder (`/study/report`)
4. Assignment Cover Page (`/study/cover-page`)
5. Assignment Cover Sheet (`/study/cover-sheet`)
6. AIOU Front Page (`/study/front-page`)
7. Image Tools (`/study/image-tools`)
8. PDF Tools (`/study/pdf-tools`)
9. Calculator (`/study/calculator`)
10. Guess Paper Generator (`/study/guess-paper`)
11. BS & BBA Guess Paper (`/study/bs-bba-guess-paper`)
12. Course & Admission Planner (`/study/course-advisor`)
13. Solved Assignment Builder (`/study/solved-assignment`)
14. Diagram Studio (`/study/diagram`)
15. Bulk Assignment Downloader (`/study/bulk-downloader`)
16. Draft Clarity Checker (`/study/text-clarity`) — replaces the legacy Text Humanizer catalogue destination with a browser-local writing review; detector-bypass claims are excluded.\n17. Matric to Master (`/study/matric-to-master`) — React-native local calculators and study planning tools; grade/GPA values are explicitly estimates, not official AIOU policy.

This is a route/workspace inventory, not a claim that every legacy capability has full parity. The Diagram Studio, Bulk Assignment Downloader, Draft Clarity Checker and Matric to Master are browser-local previews. Bulk Downloader creates individual DOCX files and a ZIP without uploads; Draft Clarity Checker reviews sentence length, repetition and structure without auto-rewriting or detector-bypass claims; Matric to Master provides locally calculated estimates and planning helpers without claiming official grading or admission eligibility. The legacy HTML tools remain unchanged. Other catalogue entries still use legacy destinations, and each new PR head must pass its own build, Node.js and Browser QA checks before being considered verified.

## Known remaining work (not claimed complete)

- Complete Blogger Page/Post URL, canonical, metadata, internal-link and content inventory.
- Port Blogger pages and posts into React content templates without inventing legal/privacy facts or publishing unreviewed policy content.
- Reconcile every legacy app link against the current route registry; validate each destination.
- Restore installable PWA parity for the React app only after defining a safe, app-specific service-worker scope and cache allowlist. The existing `/app/` service worker is untouched.
- Add route-level SEO metadata, sitemap/robots strategy, structured data review and canonical/redirect matrix.
- Verify all tool/library links and content parity, including Urdu/RTL and dark-mode needs.
- Complete route-level SEO, canonical/redirect, PWA and accessibility reviews. At commit `78b48c77a8b0e3006594c84fb0a72feb895936bf`, React frontend build, Node.js CI (18.x/20.x/22.x) and Browser QA passed; checks must be rerun on every later PR head. These workflows do not prove live Vercel deployment or production parity.

## Safety and change boundaries

- Existing Blogger theme, Blogger pages/posts, static Study App, tools, LMS and CMS were not edited or removed.
- No Supabase/Auth/schema/RLS/role changes; no student data or credentials were added.
- No production deployment, DNS change, Blogger publication or cutover.
- The React app is a parallel preview. Legacy experiences remain the source of truth until explicit review and cutover approval.
