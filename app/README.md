# AIOU Coaching — Study App

An installable, offline-capable app shell that links the repository's student tools, academic library and portals in one place. It is plain HTML, CSS and JavaScript — no build step, no dependencies, no login.

## Pages

- `index.html` — app shell with four views: Home, Tools, Library and Saved.
- `data.js` — the single link registry. Add or edit tools, library entries and portals here.
- `app.css` / `app.js` — presentation and behaviour.
- `manifest.webmanifest` — install metadata and shortcuts.
- `sw.js` — app-scoped offline cache. LMS, Firebase, CMS, Supabase and auth routes are never cached.
- `offline.html` — fallback when a page is not cached.

## Behaviour

- Search filters the tool list by name, description, id and tags.
- Group chips filter by Write, Reports, Papers, Covers and Files.
- Star a tool to pin it under Saved. Favorites and the last 12 opened pages are stored in `localStorage` only.
- Install uses the browser's `beforeinstallprompt`; there is no custom install flow.
- The service worker is registered with scope `./`, so it never controls the rest of the site.

## Local preview

From the repository root:

```bash
python3 -m http.server 4173 --bind 127.0.0.1
```

Then open `http://127.0.0.1:4173/app/`.

## Deployment

The GitHub Pages workflow copies the whole repository (except tests and tooling) to `_site`, so `/app/` deploys automatically. Netlify publishes the repository root; `/app/` works there as well. No redirect or rewrite is required.

## Boundaries

- The app never authenticates users and never stores student records.
- Links to Blogger pages use absolute `https://aioucoaching.blogspot.com/...` URLs.
- Links to tools and the academic library are relative to `/app/`, so they stay on the same static host.
- Add new tools to `data.js`; do not hard-code cards in `index.html`.
