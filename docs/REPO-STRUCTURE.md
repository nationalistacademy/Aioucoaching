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
| `post/` | Canonical Blogger **Post body** sources: `post/<slug>/post.html` plus the shared `post-template.html`. Blogger controls public permalinks. Legacy pointer folders `posts/` and `pages/` were removed; use `post/` and `p/`. |
| `theme/Blogger XML/aioucoaching.xml` | Main Blogger theme XML (JetTheme-derived, with the Answer Sheet layer). Uploaded manually; repository commits do not publish it. |
| `theme/Blogger XML/aioucoaching-app-v1.xml` | Alternative app-style Blogger theme XML v1.2 (promo bar, full-width top nav, side menu, premium hero, stats dashboard, card grid, bottom bar, dark mode, SVG icons). Not uploaded. Only one of the two theme files can be live. See [`BLOGGER-DEPLOY.md`](BLOGGER-DEPLOY.md). |

## Student-facing products

| Path | Purpose |
|---|---|
| `tools/` | 20 standalone browser tools (report engines, guess papers, cover pages, image/PDF utilities). Full documents, not Blogger fragments. |
| `academic-library/` | Programme-wise study library from Matric to PhD, plus book-finding guidance. |
| `academic-library/programmes/index.html` | Static legacy programme hub with a compact code/name lookup. It is no longer regenerated; current programme information is rendered from `data/programmes.json`. |
| `data/programmes.json` | Current programme registry, validated by `automation/scripts/validate-data.js` and rendered into `site/portal/programmes.html`. |
| `app/` | App shell and link registry for the above. Add new links in `app/data.js`. |
| `ui/` | Shared UI demo/navigation surface used by tests. |
| `css/`, `js/` | Shared brand layer (`brand.css`, `theme.css`) and browser modules (`tools.js`, `hub.js`, `pwa.js`). |
| `lms/` | Supabase-backed LMS pages. Shared auth lives in `lms/auth.js`; dashboard visuals live in `lms/glass-ui.css`, `lms/dashboard-ui.css` and `lms/announcements-ui.css`. Do not expand or change auth/enrollment/quiz behaviour without an explicit request. |
| `cms/` | Separate college-management product. The public/staging CMS app lives under `cms/`; the Next.js staff portal lives under `cms/web/` (shell in `cms/web/src/components/PortalShell.tsx`). Schema and migrations live only under `cms/supabase/`. Never add CMS tables to the LMS project. |

## Content and SEO

| Path | Purpose |
|---|---|
| `docs/seo/` | Search, sitemap and discoverability guides: `README.md` (SEO checklist), `google-search.md` (Search Console and structured data), `geo.md` (answer-engine structure) and `quick-answer.html` (copy-ready snippet). |
| `automation/content/` | SEO content automation: reviewed briefs (`queue.json`), renderer/publisher (`pipeline.js`), drafts, `catalog.json` and the CMS schedule snapshot. |
| `site/blog/` | Generated standalone SEO guide pages and `index.html` (created by `automation/content/pipeline.js`). |
| `workshop/` | Workshop-related pages/resources. |
| `firebase/` | Non-LMS Firebase starter (Auth, storage, notifications). Left unchanged and disconnected unless configured. |
| `functions/`, `firebase.json`, `firestore.rules`, `storage.rules` | Firebase Cloud Functions and security rules. |
| `worker/` | Cloudflare Worker assets. Cloudflare work is paused. |
| `supabase/` | LMS Supabase migrations. Never place CMS migrations here. |

## Quality and operations

| Path | Purpose |
|---|---|
| `tests/` | Playwright specs: site links/UX, LMS security, Firebase PWA. |
| `automation/` | Single home for automation. `automation/scripts/` holds all build/validation scripts, including `copy-vendor.js`, `build-site-directory.js`, portal builders, data validation, inline-script and link checks. `automation/content/` holds the SEO content pipeline. See `automation/README.md`. |
| `docs/` | Project memory, decisions, audits, Blogger rules, the application architecture (`APP-ARCHITECTURE.md`) and this structure map. |
| `.github/workflows/` | Browser QA, Pages deploy, LMS security E2E, data/generated checks, manual Firebase deploy, legacy batch generate and the daily `seo-content.yml` content publish workflow. |
| `netlify.toml`, `_redirects`, `.netlifyignore` | Netlify static deployment. |
| `package.json`, `playwright.config.js` | QA-only Node dependencies and Playwright configuration. |

## Rules that keep the structure safe

1. **Do not move a file just to tidy folders.** Relative CSS/JS/assets, Blogger body fragments, service-worker scopes and tests depend on current paths.
2. **Blogger body fragments stay in `p/` and `post/`; standalone apps stay in `tools/`.** Do not mix them. Generated SEO guides in `site/blog/` are standalone pages; their Blogger fragments live in `post/<slug>/post.html`.
3. **CMS and LMS are separate products with separate Supabase projects and migration folders.**
4. **Root PWA scope is `/`; app PWA scope is `/app/`.** The app worker never controls LMS, Firebase, CMS or auth routes.
5. **New app links go in `app/data.js`.** Do not duplicate cards in `app/index.html`.
6. **Archive clutter is not removed without authorization.** `aiou-coaching (1).zip` and `favicon.zip` are still committed and intentionally untouched.
7. **No secrets in the repository.** Firebase web config is injected at deploy time from repository variables; service-account JSON and admin keys never enter client code.
8. **CMS and LMS share a visual language, not a runtime.** Edit `cms/web/src/app/globals.css` for the CMS portal and the LMS-specific CSS files for the LMS; keep auth, tables and Supabase projects separate.
9. **All build and automation scripts live under `automation/`.** Run them from `package.json` scripts or `automation/scripts/*.js`; do not add a root `scripts/` folder again.
10. **SEO content is brief-driven.** Edit `automation/content/queue.json`, run `npm run content:check`, set `approved: true` after review, then `npm run content:publish`; never hand-edit `site/blog/` or `post/<slug>/post.html`.
11. **Portal lists are generated, not hand-copied.** Edit `data/programmes.json` / `data/tools.json`, then regenerate with `node automation/scripts/build-portal*.js`; use `--check` in CI. `academic-library/programmes/index.html` and `p/programmes.html` are frozen legacy snapshots, not regenerated outputs. Run `npm run build:site-directory` to refresh `site-directory.html` and the standard footer. None of these scripts writes to Blogger or publishes anything.

## Link graph

```text
site-directory.html              (lists every HTML file, grouped)
├── site/blog/index.html         (generated SEO study guides)
├── app/index.html               (Study App hub)
│   ├── tools/*.html             (20 tools)
│   ├── academic-library/*       (level guides)
│   └── lms/*.html
├── academic-library/index.html
│   └── programmes/index.html    (Matric → MPhil/PhD codes)
│       └── <level>/overview.html
└── p/*.html, post/*/post.html   (Blogger body fragments; listed, not rewritten)

Every standalone page ──► footer: All pages · Study App · Academic Library · Programme Directory · Tools
academic-library/index.html ──► programmes/index.html ──► eight level pages
```

The directory is the site-wide index; the app is the student hub. Blogger body fragments keep absolute Blogger links, so the footer injector deliberately skips them.
