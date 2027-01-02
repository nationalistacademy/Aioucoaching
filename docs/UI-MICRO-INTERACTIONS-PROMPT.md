# AIOU Coaching — micro-interaction and icon-motion brief

_Date: 2027-01-01. Scope: public repository `nationalistacademy/Aioucoaching` and live GitHub Pages site._

This file has two parts: a short public-source (OSINT) record, then a reusable professional prompt for any AI coding agent.

## 1. OSINT record (public sources only)

Sources reviewed:

- Live home: https://nationalistacademy.github.io/Aioucoaching/
- Repository: https://github.com/nationalistacademy/Aioucoaching (default branch `main`)
- Local source: `index.html` (root home), `css/theme.css`, `css/brand.css`, `css/glass.css`, `css/micro-interactions.css`, `js/micro-interactions.js`, `theme/home.html`
- `AGENTS.md`, `docs/AI-PROJECT-MEMORY.md`, `docs/AI-DECISIONS-AND-STATUS.md`

Method: read-only review of public pages and repository files. No private account, student record, inbox, or credential was accessed or collected.

### What the live site shows

- One-page home with hero, programme ticker, "at a glance", quick access, student portal preview, programmes, tools, process, "why us", FAQ and contact CTA.
- Inline SVG icon sprite (`hm-wa`, `hm-arrow`, `hm-cap`, `hm-login`, `hm-user`, `hm-id`, `hm-book`, `hm-check`, `hm-doc`, `hm-cal`, `hm-tool`, `hm-dash`, `hm-layers`, `hm-spark`).
- User-facing type: Bricolage Grotesque from Google Fonts.
- Brand: AIOU Coaching; independent of Allama Iqbal Open University.

### Motion that already exists on the home page

- Word-by-word hero heading reveal.
- Scroll reveal with stagger and a safety fallback.
- Count-up for the fee figure.
- Magnetic buttons and pointer tilt/spotlight cards.
- Looping programme ticker with hover pause.
- Progress-bar sheen, badge float, CTA gradient and sweep.
- Line-drawing SVG on the "why us" cards.
- Smooth FAQ open/close with a rotating plus icon.
- Reading progress bar and animated student-portal preview.

### Gaps found

- Home buttons and cards had hover motion but no clear pressed state on touch.
- Icon containers on cards stayed static; arrow motion had no keyboard-focus twin.
- The WhatsApp icon had no small, purposeful hover response.
- Generic pages had card lift and reveal, but no shared icon-motion rule.
- No reusable motion brief existed for future AI work.

### Constraints carried into the build

- Progressive enhancement: pages must stay full without JavaScript.
- Reduced motion is a first-class state (`prefers-reduced-motion: reduce`).
- Animate only `transform`, `scale`, `opacity` and colour; no layout-property animation.
- Keep the site free and local-first. No new dependency, font, icon library, or paid service.
- Work on a feature branch. Do not publish to Blogger, merge to `main`, or deploy without explicit owner approval.
- Do not touch authentication, Supabase, Firebase, DNS, Cloudflare, student data, or analytics configuration.
- Do not add misleading claims, fake reviews, or fabricated course facts.

## 2. Ready-to-use prompt

Copy the prompt below and give the AI access to the repository first.

```text
ROLE
You are a senior product-interaction designer and front-end engineer working on AIOU Coaching, an independent study-support project for AIOU learners in Pakistan.

CONTEXT
- Public site: https://nationalistacademy.github.io/Aioucoaching/
- Repository: nationalistacademy/Aioucoaching (default branch main).
- The root index.html is the public home: an inline-styled, single-page layout with an inline SVG icon sprite and a small inline script. Many other pages are full HTML documents that load shared CSS and JS.
- Read AGENTS.md, docs/AI-PROJECT-MEMORY.md and docs/AI-DECISIONS-AND-STATUS.md before editing.
- Review the current home, css/micro-interactions.css, js/micro-interactions.js, and any theme source before changing code.

OBJECTIVE
Add a complete, restrained micro-interaction layer with purposeful icon motion. The result must feel faster, clearer and more responsive on phone and desktop. It must not look busy.

Use this public-source evidence:
- Current home has reveal, tilt, magnetic buttons, count-up, ticker, drawing SVG, FAQ rotation and reading progress.
- Missing: pressed states on all controls, keyboard-focus twins for hover effects, icon-container response, button-icon response, and a shared icon-motion rule for inner pages.

MOTION SPEC
- Timing: press 100-140ms; hover icon 160-220ms; card icon 220-260ms; FAQ 280-320ms; reveals up to 500ms.
- Curves: enter cubic-bezier(.22,1,.36,1); press cubic-bezier(.25,.46,.45,.94). Do not use ease-in for UI feedback.
- Press: controls scale to about .97; buttons also pull their icon to about .88.
- Buttons: icon lifts 1px, scales to 1.08 and rotates -3deg on hover or keyboard focus.
- Cards: icon tile lifts 2px, rotates -4deg and scales to 1.07 on card hover or focus-visible. Card arrow moves 5px right.
- WhatsApp icon: one short ring (about .6s) on button hover or focus. No infinite idle wiggle.
- FAQ plus: smooth rotate to close shape; add a soft focus ring and a press scale.
- Cards and panels: keep the existing reveal and lift; add translate-based hover lift only where the card already has no motion.
- Reading progress and header shadow: keep; add a short shadow transition.
- Animate only transform, scale, opacity and colour. Never animate width, height, top or left (except the existing measured FAQ height tween). Never use transition: all.

ACCESSIBILITY AND PERFORMANCE
- Every hover effect must have a keyboard-focus twin.
- Gate hover-only motion behind @media (hover: hover) and (pointer: fine).
- Honour prefers-reduced-motion: remove travel, scale and loops; keep colour and focus feedback.
- Keep decorative SVG aria-hidden and keep visible focus rings.
- No new library, CDN, font, image, or paid service. No layout shift. No blocking JS.
- Keep pages usable when JS fails or is disabled.

SCOPE
1. Extend css/micro-interactions.css and js/micro-interactions.js as the shared layer for inner pages and the Blogger theme.
2. Add the home-specific rules to index.html (inline CSS and only the JS needed).
3. Keep the Blogger theme inline copy in sync with the shared layer.
4. Write a short change note with files, behaviour, non-goals and QA steps.

NON-GOALS
- No redesign, new sections, new copy, new services, new dependencies, sign-in changes, database changes, analytics changes, or deployment.
- No commits or pushes to main. No Blogger publish or live deployment without explicit approval.
- Do not change course facts, fees, dates or programme claims.

ACCEPTANCE CRITERIA
- Buttons, cards, links and FAQ controls show clear press and focus feedback.
- Icons move only to confirm an action or state; nothing loops forever except existing decorative motion.
- Keyboard and touch users get equivalent feedback to mouse users.
- Reduced-motion mode has no travel, scale or looping icon animation.
- No inline-script syntax error, no broken relative paths, and no console error from the changed code.
- Existing content, links and layout remain unchanged at 360px, 768px and 1280px.
- Report what was checked and what could not be checked. State clearly that live GitHub Pages is unchanged until the branch is merged and deployed.

DELIVERABLE FORMAT
1. Goal and scope.
2. Files changed and why.
3. Motion behaviour (timings and selectors).
4. Accessibility and performance notes.
5. Checks run and exact results; checks not run.
6. Manual QA steps and rollback.
7. Deployment status.
```

## 3. Current implementation summary

- `css/micro-interactions.css` now has shared press, focus-parity, icon-motion, reveal, progress, header-shadow and reduced-motion rules.
- `index.html` has home-specific press states, icon-tile motion, arrow focus parity, FAQ focus ring and a single WhatsApp icon ring on hover.
- `theme/Blogger XML/aioucoaching.xml` keeps the same shared CSS inside `b:skin`.
- The shared JS behaviour is unchanged: reveal, smooth `<details>`, reading progress and header shadow still run only when they help and are skipped on the home page.

## 4. Fresh review notes (2027-01-01)

- One shared layer only: `css/micro-interactions.css` + `js/micro-interactions.js`. The duplicate `ui/micro.*` files are gone, and the useful parts of that draft now live in the shared layer: keyboard focus ring fallback, pointer cursor and `touch-action` on controls, press state for `[role="button"]` and submit inputs, `aria-busy` spinner, `.mi-invalid` field state, `.mi-toast` status message (`window.aiouToast`) with copy, download, validation and online/offline messages. All of it is covered by the reduced-motion block.
- Tag positions: every full HTML page has the CSS link inside `[head]` (before `[/head]`) and the JS tag just before `[/body]`. Blogger body fragments (`p/`, `post/`, `posts/`, `index.html`) and the three printable tool fragments get the layer from the theme, so they carry no tags. `react-app/index.html` is a separate Vite entry and keeps no tags.
- The Blogger theme inlines the same CSS in `b:skin` and the same JS before `[/body]`, and it has no `ui/micro` reference.

- Card icon motion now targets the icon tile `:is(.tic, .mi-ico)` only. A nested `.ico` image inside the tile gets no second transform.
- Reduced-motion overrides reset only hover, focus and press states. Static icon transforms stay intact.
- Browser checks passed on the home page at 360px, 768px and 1280px: no horizontal overflow and no visible element outside the viewport. Inner-page button and nested card-icon checks passed at 1280px.
- The PR branch is `feat/micro-interactions-clean`, cut from `main`.
- The pull request is [#115](https://github.com/nationalistacademy/Aioucoaching/pull/115).

## 5. Fresh review and simplification (2027-01-02)

- Added `automation/scripts/check-theme-micro-sync.js` and npm script `check:theme-micro`. It fails if the theme's inlined CSS or JS differs from `css/micro-interactions.css` or `js/micro-interactions.js`, or if the theme still references `ui/micro`.
- Removed the shared `<details>` height animation and the Clipboard API monkeypatch from `js/micro-interactions.js`. Native `<details>` and the copy event still work; the layer keeps the simpler, lower-risk behaviour.
- Removed the unused `--mi-press` variable from `css/micro-interactions.css`.
- Theme sync was rerun after the simplification; the check passes.
- Linking instead of inlining: a Blogger theme can use `<link rel="stylesheet" href="...">` and `<script src="...">` with an absolute HTTPS URL. Blogger cannot host the files itself, so they would need another host such as GitHub Pages or jsDelivr. That adds a runtime host dependency and a versioned URL to update. The inlined copies stay, and `check:theme-micro` guards them.
