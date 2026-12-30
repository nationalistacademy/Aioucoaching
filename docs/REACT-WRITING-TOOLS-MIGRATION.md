# React Writing Tools Migration — Phase 6

**Branch:** `feat/react-everywhere-foundation`  
**Status:** First local-only React migration slice; draft PR, not production-ready.

## Assignment Writer — `/study/assignment`
- Replaces the legacy question input / editable output workflow with metadata, one-question-per-line outline scaffolding, an editable student-authored draft, clipboard copy and standalone editable HTML export.
- It does not reproduce the old complete AI assignment generation. The legacy page contains a browser-side Worker URL and token configuration; that integration is not copied into the React client.
- The old HTML tool remains unchanged for rollback. Export is HTML, matching the legacy tool's actual export type; it is not described as DOCX.

## Academic Report Builder — `/study/report`
- Supports capstone, internship, thesis and proposal planning structures, project metadata, verified notes/source log, editable section text, a six-item final review checklist, editable HTML export, genuine DOCX export via the existing docx library dependency, and browser print-to-PDF.
- It does not reproduce the old AI section-drafting or DOCX export. Those require a separately reviewed secure service / export dependency and are not claimed as complete.
- Programme-specific chapter order, word counts and formatting remain manual-verification items.

## Shared safety and privacy boundaries
- All input is held in React component state only; no localStorage persistence, account, network request, Supabase connection or upload.
- User text is escaped before HTML export; no `dangerouslySetInnerHTML` or raw HTML rendering is used.
- Student-authored work and genuine research material are required. The UI explicitly rejects fabricated fieldwork, participants, results, approvals and references.
- Legacy source files remain unchanged: `tools/assignment-writer.html` and `tools/report-builder.html`.

## Remaining parity gates
- Securely reviewed AI-assisted drafting, if still desired, must be server-mediated with authentication, rate limits and privacy review; no browser secret or static token.
- True DOCX export parity and automated export-byte/browser regression tests remain open.
- Full browser interaction QA and keyboard/mobile checks must pass on this commit before the slice is considered verified.


### Cover tools migration note
The React cover tools now provide standalone HTML and browser print-to-PDF. Legacy PNG/JPG rendering via html2canvas/jsPDF has not been ported in this slice. Existing legacy pages remain unchanged for rollback/reference.


### Cover export parity update
The React cover tools now include browser-local PDF/PNG/JPG rendering through `html2canvas` and `jsPDF`, alongside standalone editable HTML and print-to-PDF. Export signature checks are included in Playwright browser tests.
