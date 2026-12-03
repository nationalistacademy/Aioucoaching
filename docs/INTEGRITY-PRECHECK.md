# Integrity Pre-check — scope, algorithm and limits

**Status:** Initial release candidate (2026-12-03)  
**Tool:** `tools/integrity-precheck.html`  
**Catalogue:** `data/tools.json` → `integrity-precheck`

## 1. Purpose

The Integrity Pre-check lets a student compare their own draft with reference text they choose to provide. It highlights exact five-word sequences shared by those two inputs so the student can review quotations, citations and their own wording before submission.

This is a writing self-review aid. It is not a plagiarism detector, AI detector, humanizer, Turnitin alternative, institutional similarity index, or guarantee of originality.

## 2. Scope and supported input

- Paste reference text and a student-authored draft.
- Alternatively, load local `.txt` files (maximum 5 MB each) using the browser FileReader API.
- Urdu and English text are supported through Unicode normalization and whitespace tokenization.
- No PDF parser, OCR, paraphrase analysis, AI model or third-party library is included.

The page compares only the text entered by the user. It does not search the web, AIOU materials, books, journals, student submissions or private databases.

## 3. Algorithm

### Normalization

Each whitespace-delimited token is normalized for comparison by:
- lowercasing;
- Unicode NFC normalization;
- removing common punctuation characters.

The original token is retained for display. This is a deliberately simple tokenizer; punctuation, Urdu diacritics, spelling variants, joined words and languages without whitespace token boundaries can affect results.

### Exact phrase matching

1. Build a set of every contiguous five-token sequence in the reference text.
2. Slide a five-token window across the draft.
3. When a draft sequence exists in the reference set, mark all five draft tokens as matched.
4. Merge adjacent marked tokens into continuous highlighted ranges.
5. Calculate **matched-word coverage** as the number of unique draft tokens covered by at least one matching window divided by the total number of draft tokens, multiplied by 100 and rounded to the nearest integer.

Overlapping matching windows do not count the same draft token more than once. The displayed matched-range count is a count of contiguous highlighted ranges, not a count of every individual five-word window.

### Interpretation

A match means only that the same normalized five-token sequence occurs in both supplied texts. Common phrases, technical wording, assignment prompts, quotations and properly cited material may match. A low or zero score does not establish originality; a high score does not by itself establish plagiarism or misconduct. The tool does not apply any university or HEC threshold.

## 4. Privacy and security

| Property | Implementation |
|---|---|
| Text processing | In the current browser page |
| Network requests / server upload | None initiated by the tool |
| Third-party scripts / CDN / AI API | None |
| File handling | Local `.txt` read with FileReader |
| Cookies / localStorage / sessionStorage / IndexedDB | Not used |
| Automatic persistence | None; text remains in page memory until cleared or page closed |
| User text rendering | Escaped before insertion into highlighted result markup |

The page contains ordinary navigation links. Clicking an external link navigates away from the tool; the comparison itself makes no network request.

## 5. What the tool cannot do

- It cannot compare with sources the user did not provide.
- It cannot detect paraphrasing, synonym substitution, sentence reordering, translation or copied ideas without matching wording.
- It cannot verify citations, references, quotations, page numbers or source authenticity.
- It cannot determine plagiarism, academic misconduct or AI authorship.
- It cannot create, rewrite or disguise assignment answers.

Students remain responsible for following the current instructions of their institution and for accurately citing sources.

## 6. Integration and release checks

- Registered in `data/tools.json` with `status: live` and path `/tools/integrity-precheck.html`.
- Listed in the generated `site/portal/tools.html` catalogue.
- The repository data validator checks that a live catalogue path exists.
- Run:
  ```bash
  node automation/scripts/validate-data.js
  node automation/scripts/build-portal.js
  node automation/scripts/build-portal.js --check
  ```

A catalogue status of `live` means the standalone page is registered and present in the repository; it does not mean every browser and assistive-technology combination has been independently certified.

## 7. Manual browser QA checklist

- [ ] Exact copied paragraph: all draft words covered by matching windows are highlighted.
- [ ] Unrelated texts: zero matched words and an explicit non-originality disclaimer.
- [ ] Partial copy: only the words covered by matching five-word windows are highlighted.
- [ ] Urdu, English and mixed-language inputs render with correct text direction.
- [ ] TXT imports work; files larger than 5 MB are rejected.
- [ ] Network panel shows no request initiated by running the comparison.
- [ ] Application/storage panel shows no local or session storage created by the tool.
- [ ] Mobile layout works at 360 px width.
- [ ] Keyboard-only operation and Ctrl/Cmd+Enter work.
- [ ] Reduced-motion preference is respected.
- [ ] Screen-reader announcement of results is usable.

## 8. Rollback

Revert the PR or remove the standalone tool, its catalogue entry and the generated catalogue output. No backend, user account, persistent user data or production service is introduced.
