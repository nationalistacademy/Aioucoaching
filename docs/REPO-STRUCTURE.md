# Repository structure

A map of what lives where, what is canonical, and what must not be mixed. Verify the current files before moving anything; several paths are consumed by Blogger, GitHub Pages, Netlify or tests.

## Entry points

| Path | Purpose |
|---|---|
| `index.html` | Blogger home-page body fragment (theme tokens, no `html/head/body`). Not a standalone page. |
| `app/` | Installable study app (PWA) that links tools, library and portals. Vanilla HTML/CSS/JS. |
| `site-directory.html` | Generated directory of every HTML file, grouped by section. Every standalone page links back to it. |
| `programs.html` | Netlify entry point; `/` is rewritten here by `_redirects`. |
| `offline.html` | Root PWA offline fallback. |
| `manifest.webmanifest`, `sw.js`, `icon.svg` | Root PWA shell used by the Blogger/GitHub Pages surface. |
| `p/` | Canonical Blogger **Page body** sources. `p/tools.html` maps to Blogger `/p/tools.html` after manual publication. |
| `post/`, `posts/`, `pages/`, `post-template.html` | Blogger post/page source areas and templates. Blogger controls public permalinks. |
| `theme/aioucoaching.xml` | Blogger theme XML. Uploaded manually; repository commits do not publish it. |

## Student-facing products

| Path | Purpose |
|---|---|
| `tools/` | 20 standalone browser tools (report engines, guess papers, cover pages, image/PDF utilities). Full documents, not Blogger fragments. |
| `academic-library/` | Programme-wise study library from Matric to PhD, plus book-finding guidance. |
| `academic-library/programmes/programmes.json` | Verified AIOU programme codes/titles/modes (Matric → MPhil/PhD) from the public prospectus. Source of truth for the level pages. |
| `academic-library/programmes/index.html` | Programme directory hub with a compact code/name lookup; the full 255-row searchable directory lives only in `p/programmes.html`. Generated with the eight level pages by `scripts/build-programmes.js`. |
| `app/` | App shell and link registry for the above. Add new links in `app/data.js`. |
| `ui/` | Shared UI demo/navigation surface used by tests. |
| `css/`, `js/` | Shared brand layer (`brand.css`, `theme.css`) and browser modules (`tools.js`, `hub.js`, `pwa.js`). |
| `lms/` | Supabase-backed LMS pages. Shared responsive UI lives in `lms/lms.css` and `lms/lms-shell.js`. Do not expand or change auth/enrollment/quiz behaviour without an explicit request. |
| `cms/` | Separate college-management product. Schema and migrations live only under `cms/supabase/`; the Next.js app lives under `cms/web/` (portal shell in `cms/web/src/components/PortalShell.tsx`). Never add CMS tables to the LMS project. |

## Content and SEO

| Path | Purpose |
|---|---|
| `seo/`, `google-search/`, `geo/` | Search, sitemap and discoverability material. |
| `workshop/` | Workshop-related pages/resources. |
| `firebase/` | Non-LMS Firebase starter (Auth, storage, notifications). Left unchanged and disconnected unless configured. |
| `functions/`, `firebase.json`, `firestore.rules`, `storage.rules` | Firebase Cloud Functions and security rules. |
| `worker/` | Cloudflare Worker assets. Cloudflare work is paused. |
| `supabase/` | LMS Supabase migrations. Never place CMS migrations here. |

## Quality and operations

| Path | Purpose |
|---|---|
| `tests/` | Playwright specs: site links/UX, LMS security, Firebase PWA. |
| `scripts/` | Build-time helpers: `copy-vendor.js`, `build-programmes.js` and `build-site-directory.js`. |
| `docs/` | Project memory, decisions, audits, Blogger rules, the application architecture (`APP-ARCHITECTURE.md`) and this structure map. |
| `.github/workflows/` | Browser QA, Pages deploy, LMS security E2E and a manual Firebase deploy workflow. |
| `netlify.toml`, `_redirects`, `.netlifyignore` | Netlify static deployment. |
| `package.json`, `playwright.config.js` | QA-only Node dependencies and Playwright configuration. |

## Rules that keep the structure safe

1. **Do not move a file just to tidy folders.** Relative CSS/JS/assets, Blogger body fragments, service-worker scopes and tests depend on current paths.
2. **Blogger body fragments stay in `p/` and `post/`; standalone apps stay in `tools/`.** Do not mix them.
3. **CMS and LMS are separate products with separate Supabase projects and migration folders.**
4. **Root PWA scope is `/`; app PWA scope is `/app/`.** The app worker never controls LMS, Firebase, CMS or auth routes.
5. **New app links go in `app/data.js`.** Do not duplicate cards in `app/index.html`.
6. **Archive clutter is not removed without authorization.** `aiou-coaching (1).zip` and `favicon.zip` are still committed and intentionally untouched.
7. **No secrets in the repository.** Firebase web config is injected at deploy time from repository variables; service-account JSON and admin keys never enter client code.
8. **CMS and LMS share a visual language, not a runtime.** Edit `cms/web/src/app/globals.css` for CMS and `lms/lms.css` for LMS; keep auth, tables and Supabase projects separate.
9. **Page and programme lists are generated, not hand-copied.** Edit `programmes.json` and run `node scripts/build-programmes.js`; it writes the eight level pages, the searchable hub and the Blogger body source `p/programmes.html`. Edit pages and run `node scripts/build-site-directory.js` to refresh `site-directory.html` and the standard footer. Neither script writes to Blogger or publishes anything.

## Link graph

```text
site-directory.html              (lists every HTML file, grouped)
├── app/index.html               (Study App hub)
│   ├── tools/*.html             (20 tools)
│   ├── academic-library/*       (level guides)
│   └── lms/*.html
├── academic-library/index.html
│   └── programmes/index.html    (Matric → MPhil/PhD codes)
│       └── <level>/overview.html
└── p/*.html, post/*.html        (Blogger body fragments; listed, not rewritten)

Every standalone page ──► footer: All pages · Study App · Academic Library · Programme Directory · Tools
academic-library/index.html ──► programmes/index.html ──► eight level pages
```

The directory is the site-wide index; the app is the student hub. Blogger body fragments keep absolute Blogger links, so the footer injector deliberately skips them.
