# AIOU Coaching — decisions, priorities, and current status

_Last updated: 2026-11-30. Re-check repository and deployment state before relying on status notes._

## Durable decisions
| Area | Decision |
|---|---|
| Public brand | AIOU Coaching |
| Code host | nationalistacademy/AIOUN-Coaching |
| Public website | https://aioucoaching.blogspot.com/ |
| Institutional status | Independent educational support; not affiliated with AIOU |
| Primary product priority | Student-facing free tools and useful educational resources |
| AI role | Drafting, explanation, practice, and feedback; human review required |
| Student authorship | Students retain ownership and responsibility for assessed work |
| Cost policy | No paid APIs/hosting or recurring cost without explicit owner approval |
| Release policy | Branch + reviewable PR; no merge/deploy without authorization |
| Cloudflare | Paused until owner explicitly resumes |
| LMS / Digital Academy | Owner reprioritized it on 2026-11-29 as the main integrated AIOU Coaching academy. Complete existing CMS/LMS workflows in this repository; use the existing AIOU Coaching Supabase project as the intended long-term backend. No new standalone KPI product, parallel academy app, or Supabase project. |
| Production changes | No DNS, Blogger live edits, Worker routes, auth, student data, or production config without explicit approval |
| Blogger Page sources | Root `p/<slug>.html`; body fragments mapped to `/p/<slug>.html` after manual publication |
| Blogger Post sources | Root `post/<topic>/post.html`; Blogger controls public post permalinks |
| Standalone app HTML | Keep in `tools/`; do not mix with Blogger body fragments |
| Blogger theme contract | Read `docs/BLOGGER-THEME-COMPATIBILITY.md` and `docs/BLOGGER-HTML-CODING-RULES.md` before writing HTML |
| Immediate mission | AdSense readiness of public Blogger site first; national student reach second. Use `docs/ADSENSE-READINESS-AUDIT.md`; no approval/ranking guarantees |


## Current work priority
1. Complete the existing CMS/LMS academy workflows and reconcile the two current app/database contracts without losing student or catalogue data.
2. Map and fix authentication, roles, RLS, RPC, storage, and course/enrollment compatibility before any production cutover.
3. Complete student learning flows: catalogue, enrollment, lessons, progress, quizzes, assignments, academic records, notifications and staff review.
4. Preserve free student tools, AI Content Studio, mobile usability, Urdu/English/RTL support, accessibility, performance, and privacy.
5. Continue Blogger quality/AdSense readiness and student reach without allowing it to create duplicate academy systems.

## Historical project context (not a verified live status)
- A student assignment/document editor was discussed, including rich text, tables, Urdu/English, diagrams, watermark, and DOCX/PDF export.
- AI Content Studio was discussed as a content drafting tool.
- Repository README describes Firebase starter components and a separate Supabase-backed LMS.
- Prior Cloudflare/security and AI Studio changes were discussed in draft PRs #17 and #19. Their current state must be checked on GitHub; do not assume they remain draft or unmerged.
- Prior workflow/deployment problems were discussed. Check Actions logs before asserting they are fixed.
- The owner previously asked that public Blogger pages remain on Blogger and that LMS/infra not displace student tools.

## Release gates
Before a PR is considered ready:
- [ ] Scope matches an explicit owner request.
- [ ] No secrets, personal inbox data, or student PII in the diff.
- [ ] No unapproved paid dependency or provider.
- [ ] Academic integrity and legal disclaimers remain clear.
- [ ] Mobile and desktop behaviour checked.
- [ ] Urdu/English and RTL/LTR checked where relevant.
- [ ] Accessibility and keyboard operation checked.
- [ ] Relevant tests/build/lint run and results recorded.
- [ ] No production deployment performed unless explicitly approved.

## Change log
### 2026-11-30
- Owner confirmed a linked student experience while preserving the existing CMS and LMS Supabase projects. No separate KPI system, new app, or third Supabase project.
- Started Phase 1 cross-project student identity linking on `feat/cms-lms-phase1-linked-identity`, stacked on the open first integration PR. Added a CMS-only source migration, server-verified Edge Function source, staff code-issuance page, LMS redemption page, and mocked Playwright coverage.
- Started Phase 2 read-only CMS-to-LMS student dashboard integration on `feat/cms-lms-student-dashboard-data`, stacked on Phase 1. The LMS dashboard now has source support for the linked CMS profile, enrollments, timetable, imported AIOU academic history, approved CMS marks, and CMS notifications. Data remains in its source CMS tables; no duplicate LMS records are written.
- The identity bridge is source-only: no CMS migration was applied, no Edge Function was deployed, no production auth/data/config was changed, and no deployment or merge occurred. The bridge creates identity mapping only; a per-student read-only CMS data endpoint is the next step toward a single student workspace.
- Reaffirmed the owner-approved integrated CMS/LMS completion priority in the existing repository.
- Added a read-only inventory of the existing LMS public and college schemas, CMS project workflows, frontend dependencies, and current Supabase advisor findings in `docs/CMS-LMS-INTEGRATION-AUDIT.md`.
- No production database, authentication, deployment, or student data changes were made.

### 2026-11-02
- Added cross-model project memory and agent operating instructions on a dedicated documentation branch.
- Reaffirmed free student-facing tools as the first priority; Cloudflare paused; LMS not to be expanded without request.
- Standardized Blogger Page/Post source folders and added cross-model theme-compatibility and HTML QA rules.
- Set AdSense readiness and Pakistan-wide student usefulness as the top project mission; added a read-only live audit with critical trust/privacy/content findings and an approval gate.
