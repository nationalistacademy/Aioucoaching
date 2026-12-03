# Integrity Pre-check — usage and limitations

## Purpose

The Integrity Pre-check is a browser-only writing review aid. It helps a student compare two text samples, notice repeated wording within a draft, and review basic citation signals before submitting their own work.

It is not an official similarity report, plagiarism detector, Turnitin alternative, or guarantee of originality.

## Privacy design

- Text and selected files are read by the browser and processed in the current page.
- No network requests, analytics, external scripts, AI APIs, server uploads, accounts, or automatic local storage are used.
- Text is not retained after the page is refreshed or closed.
- Students should only use material they have permission to review.

## Supported input

- Pasted text in any language supported by the browser's Unicode text handling.
- Local TXT, Markdown and plain-text files.
- Some text-based PDFs can be extracted locally when their content streams use supported PDF text operators and Flate compression.

PDF extraction is best-effort. Scanned/image-only PDFs, encrypted PDFs, complex font encodings, object-stream layouts, and unusual compression may not work. The tool does not perform OCR. If extraction fails, copy selectable text from the user's PDF viewer and paste it into the text field. The PDF file is not uploaded.

## How the analysis works

### Two-text comparison

- Normalizes case, punctuation and whitespace.
- Compares unique five-word phrase sets using Jaccard overlap.
- Counts matching sentences containing at least six words.
- Shows a limited list of shared phrases and sentences.

The percentage is only a mathematical description of overlap between the two supplied texts. It is not a plagiarism probability, similarity index used by any institution, or evidence of misconduct. Common terminology, assignment prompts, quotations and correctly cited material can create overlap.

### Single-draft review

- Counts words using Unicode letter/number tokenization.
- Flags identical normalized sentences of six or more words repeated within the same draft.
- Detects a few citation-like patterns and a references/bibliography heading.

Citation detection is heuristic only. It does not verify sources, DOIs, URLs, page numbers, quotation accuracy, citation style, or whether a reference list is complete.

## Academic integrity

Students remain the authors of assessed work and must follow current institutional instructions. Use the report as a prompt to review quotations, paraphrases and references. Do not remove valid citations merely to reduce a score, disguise copied work, or treat a low score as proof of originality.

The tool does not search the web, AIOU course materials, books, journals, student submissions, or private databases. It cannot determine whether text is plagiarized.

## QA and release status

This is an initial implementation. Before changing its data catalogue status to live, run browser QA on current Chrome, Firefox and mobile browsers, including English, Urdu and mixed-language text, TXT/Markdown imports, several PDF types, malformed files, keyboard-only use, screen-reader announcements, and a network-tab check confirming no outbound requests.

## Rollback

Remove the generated portal page and the tool entry/link from the tools catalogue, then revert the generator and documentation changes in the feature branch. No server-side data or production service is involved.
