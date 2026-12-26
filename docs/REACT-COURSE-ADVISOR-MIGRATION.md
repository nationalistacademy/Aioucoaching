# React Course & Admission Planner Migration

## Scope
- New React route: `/study/course-advisor`.
- Study Tools catalogue entry now opens the React planner.
- Legacy Blogger/HTML file `tools/aiou-course-advisor-spring-2027.html` is unchanged.

## Why the eligibility engine was not ported
The legacy tool labels itself Spring 2027 but attributes programme eligibility and first-semester fee values to an Autumn 2026 prospectus. Its hard-coded dataset therefore cannot safely establish current programme availability, admission eligibility, fee, study mode or deadlines. The old file also embeds a WhatsApp contact/brand value that was not carried into the new tool.

## New behaviour
- Student-controlled planning profile: highest completed qualification, interest area, preferred study mode, optional marks/CGPA note, previous subjects and budget note.
- Verification checklist: programme availability, eligibility/marks, subject prerequisites, equivalence, mode/study centre, current fee/payment, dates and required documents.
- Local browser save/clear, copy summary and print.
- No account, network submission, backend connection or student-data write.

## Safety and accuracy boundary
- The planner does not decide eligibility, predict admission, recommend a programme from stale records, or display historical fee values as current.
- Users must verify current details from the official AIOU website and the applicable session's prospectus/admission notice.
- The UI warns users not to enter CNIC, passwords, application numbers or other sensitive personal information.
- This is a migration preview. The existing live Blogger page remains unchanged until separate approval.

## Validation
- Source-contract tests: `frontend/tests/course-advisor.test.mjs`.
- React build, Node.js CI and Browser QA must pass on the exact latest PR head before this migration checkpoint is considered validated.
