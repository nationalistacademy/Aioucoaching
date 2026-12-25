# AIOU Coaching React frontend foundation

This is an isolated React + Vite migration preview. It is not a replacement for the live Blogger site, LMS, CMS or study tools.

## Run locally

```bash
npm install
npm run dev
```

Open the local URL printed by Vite.

## Build

```bash
npm run build
npm run preview
```

## Current routes

- `/` — migration overview
- `/public` — public website migration placeholder
- `/student` — sample-only student workspace preview (no live data/auth)
- `src/data/lmsRepository.js` — injected-client LMS contract adapter; not activated until project ownership is verified
- `/tutor` — evidence-led tutor workspace discovery preview (sample-only; no Auth, database or staff actions)
- `/admin` — admin workspace migration placeholder
- `/cms` — CMS migration placeholder
- `/tools` — tools/library migration placeholder

The tutor discovery preview and remaining placeholders deliberately do not authenticate users, query Supabase, or perform writes. The tutor screen maps only workflows verified in the legacy LMS source; assigned-learner scope and additional staff permissions remain unverified. Do not connect this app to production until the corresponding phase's data contract, RLS tests and release gate are approved.


## Phase 6 increment — React Quiz Builder

The existing `tools/quiz-generator.html` workflow has been migrated into the React Study App at `/study/quiz`. It preserves the six-field question format, four options, A–D answer key, configurable question limit, sample set, quiz attempt, score/percentage, restart and browser-only processing. User-entered question text is rendered as React text (not HTML). The legacy HTML tool remains unchanged and available. This is the first feature-parity slice, not completion of all 20 catalogue tools or the academic library.
