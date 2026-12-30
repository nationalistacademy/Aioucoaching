# React Solved Assignment Builder

**Status:** Local-only React migration slice; production Blogger tool remains unchanged.  
**Route:** `/study/solved-assignment`  
**Catalogue:** `solved-builder`

## Delivered
- Two independent assignment workspaces (Assignment 1 and Assignment 2).
- Student/programme/course/semester metadata.
- Add, edit and remove question/answer pairs, with optional marks.
- References field, one reference per line.
- Export current assignment as standalone HTML or Word (.docx), plus browser Print / Save PDF.
- Responsive layout, keyboard focus indicators and print styling.
- Existing legacy HTML file remains untouched as the rollback/source-of-truth.

## Deliberately not ported
- Random student-detail generator: the React version does not generate fictitious personal or registration details.
- Similarity/originality score: the legacy check only compares supplied text and cannot establish plagiarism status. The React tool makes no originality or plagiarism-free claim.
- Third-party MathJax/CDN dependencies and legacy contenteditable HTML editor: answers use controlled plain-text fields to avoid unsafe HTML handling.
- No AI answer generation, API request, account, backend, file upload, localStorage persistence or student-data write.

## Academic integrity
This is an organiser and formatter, not an answer generator. Students should write and verify their own answers, cite sources actually consulted and follow current AIOU/tutor instructions.

## Validation
- `frontend/tests/solved-assignment.test.mjs` checks the two workspaces, editing, export routes, no-network/local-only boundary, navigation and responsive/print styling.
- React frontend build, Node.js CI and Browser QA must pass on the exact latest PR head before this slice is considered validated.
