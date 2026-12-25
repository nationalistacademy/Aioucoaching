# React Bulk Assignment Downloader migration

**Route:** `/study/bulk-downloader`  
**Status:** React preview implementation on `feat/react-everywhere-foundation`.

## Scope
- Add multiple assignment entries with optional student/course labels and draft text.
- Generate a separate Word (.docx) document for each non-empty draft.
- Package generated Word files into a downloadable ZIP archive using a small browser-local ZIP writer.
- Skip empty entries, disambiguate duplicate filenames and show generation status.
- Responsive layout, labelled controls, live status and reduced-motion support.

## Privacy and academic-integrity boundaries
- Data stays in component memory and is not persisted, uploaded or sent to a backend.
- The tool does not create assignment answers, invent student identities, or score originality.
- Users should process only records they are authorized to use and avoid unnecessary personal/sensitive information.
- The existing legacy `tools/bulk-downloader.html` remains unchanged.
- No new dependency, CDN, API, database, account, or production service is introduced.

## Verification
Source-contract tests cover the DOCX/ZIP flow, ZIP signatures/CRC, browser-local data boundary, accessibility and responsive styles. Full Node CI, React build and Browser QA on the resulting PR head remain required before the migration is considered verified.
