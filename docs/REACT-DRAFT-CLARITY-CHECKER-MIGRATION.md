# Draft Clarity Checker migration

**Route:** `/study/text-clarity`  
**Catalogue replacement:** Text Humanizer → Draft Clarity Checker.

## Scope
- Review user-authored draft text in the current browser tab.
- Estimate words, sentences, paragraphs and average words per sentence.
- Flag long sentences and frequently repeated content words.
- Provide general revision prompts; never auto-rewrite the draft.
- Responsive UI with labelled controls and reduced-motion support.

## Safety and privacy boundaries
- No AI calls, network requests, account storage, localStorage or backend.
- Does not claim to bypass AI detectors, plagiarism checks or originality review.
- Does not generate assignment answers or grade a student's work.
- Legacy `tools/humanizer.html` remains unchanged for separate owner review; its detector-bypass claims are not reproduced in the React version.
- Users should cite sources they actually used and follow their course's academic-integrity rules.

## Verification
Node source-contract tests cover local-only processing, core metrics, safety boundaries, accessibility and responsive styles. Full React build, Node.js matrix and Browser QA on the resulting PR head are required before verification.
