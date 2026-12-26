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


## Phase 6 increment — Assignment Writer and Report Builder

- Added React Assignment Writer at `/study/assignment`: assignment metadata, question-line outline, editable student-authored draft, copy and editable HTML export.
- Added React Academic Report Builder at `/study/report`: capstone, internship, thesis and proposal structures, editable sections, verified notes/source log, submission checklist, editable HTML export, DOCX download and browser print-to-PDF.
- Both tools are local-only and do not call the legacy AI Worker, instantiate Supabase, upload drafts or persist private content. The legacy HTML tools remain unchanged as rollback sources.
- The old Assignment Writer's AI-generated answer flow and Report Builder's AI-assisted section-drafting parity is intentionally not claimed. Secure AI service review remains a separate item.


### React cover tools
- `/study/cover-page`: responsive assignment cover designer with six templates, editable student/course metadata, optional assignment/tutor rows, uploaded logo, colour/font/spacing controls, live A4 preview, standalone HTML export and browser print-to-PDF.
- `/study/cover-sheet`: Urdu student/tutor assignment form with ten-digit ID layout, student/tutor details, due/dispatch dates, 12-question marking grid, optional logo, standalone HTML export and browser print-to-PDF.
- The cover tools are local-only. They do not submit official AIOU forms or connect to an account. The cover sheet is clearly identified as an independent printable aid, not an official AIOU-issued form.
- Exports include standalone editable HTML, PDF, PNG and JPG. Raster/PDF rendering is performed locally in the browser using html2canvas and jsPDF.

- Dedicated React Router entries explicitly mount the Cover Page and Cover Sheet workspaces with their initial view selected, including normalized trailing-slash path handling.
