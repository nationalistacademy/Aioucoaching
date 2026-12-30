# React migration — Matric to Master toolkit

**Route:** `/study/matric-to-master`  
**Legacy source:** `tools/matric-to-master.html`

## Scope
- Marks percentage and general grade-band estimate.
- Weighted GPA estimate from grade points and credit hours.
- Daily one-hour subject blocks.
- Assignment daily-target estimate and review stages.
- General level-wise study roadmap with official prospectus link.

## Safety and accuracy boundaries
- Grade bands and GPA scale are clearly labelled as general estimates, not official AIOU grading policy.
- No admission eligibility, programme dates or guaranteed pathways are asserted.
- User-entered subject names and roadmap text render as React text; no HTML injection.
- No network calls, backend, account, localStorage or data persistence.
- Legacy HTML page is unchanged.

## Validation
Unit tests cover calculation boundaries, invalid inputs, timetable bounds, assignment target and safe text rendering. The normal frontend build runs the Node test suite before Vite build.
