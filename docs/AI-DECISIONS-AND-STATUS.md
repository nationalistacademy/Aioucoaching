# AIOU Coaching — decisions, priorities, and current status

_Last updated: 2026-11-29. Re-check repository and deployment state before relying on status notes._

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
| LMS | Deprioritized; do not expand without explicit request |
| College management system (ERP) | Separate product with its own Supabase project (`cms`) and its own migrations under `cms/supabase/`. Never add its tables or policies to the LMS Supabase project. Must not displace the Blogger/AdSense mission |
| College ERP schema | Spec in `docs/COLLEGE-MANAGEMENT-SYSTEM-SCHEMA-SPEC.md` (gap 1–4 answers, types, constraints, indexes, FKs, RLS). Plan defaults adopted 2026-11-29 (single campus, coordinator chain, office-verified parents, per-exam marks, batch fee generation, biometrics deferred). Implementation started 2026-11-29 in the separate `cms` project: migrations 1–4 applied to the live `cms` project after local verification, with 14, 22, 17 and 18 live RLS/grant checks passing |
| Production changes | No DNS, Blogger live edits, Worker routes, auth, student data, or production config without explicit approval |
| Blogger Page sources | Root `p/<slug>.html`; body fragments mapped to `/p/<slug>.html` after manual publication |
| Blogger Post sources | Root `post/<topic>/post.html`; Blogger controls public post permalinks |
| Standalone app HTML | Keep in `tools/`; do not mix with Blogger body fragments |
| Blogger theme contract | Read `docs/BLOGGER-THEME-COMPATIBILITY.md` and `docs/BLOGGER-HTML-CODING-RULES.md` before writing HTML |
| Immediate mission | AdSense readiness of public Blogger site first; national student reach second. Use `docs/ADSENSE-READINESS-AUDIT.md`; no approval/ranking guarantees |


## Repository state observed 2026-11-29 (documentation review, not a live-service check)
- `p/` holds Blogger Page sources (about, contact, privacy, terms, disclaimer, dmca, faqs, how-it-works, tools, tool-template, student-login, aiou-tool-kit); `post/`, `posts/`, `pages/` and `theme/aioucoaching.xml` are present.
- `tools/` holds 20 standalone student tools; `academic-library/` holds programme-wise study guides; `lms/` holds the Supabase-backed LMS pages.
- Two migrations exist: `20261028000000_harden_lms_enrollment_and_quiz_writes.sql` and `20261126115928_phase1_profile_preferences_security_hardening.sql`.
- Tests: `tests/site.spec.js`, `tests/lms-security.spec.js`, `tests/firebase-pwa.spec.js` with Playwright 1.56.1 and npm scripts `test` and `test:lms-security`.
- Workflows include Browser QA, Pages deploy, LMS security E2E, Firebase LMS deploy, plus inherited templates (`azure-functions-app-nodejs.yml`, `node.js.yml`, `npm-publish-github-packages.yml`, `batch-generate.yml`) that are unrelated to this product and need an owner decision.
- Open documentation inconsistency: `lms/supabase-config.js` points at Supabase project `ktmeipbspavgvgecqzwg`, while the Phase 1 migration header records `tjfqkawhojobdartjoki`. One of these is stale; confirm the live project before any migration, Auth URL or E2E run.
- Root-level archive clutter: `aiou-coaching (1).zip` (~978 KB) and `favicon.zip` (~555 KB) are committed. Removal is not authorized in this review; treat as cleanup follow-up.
- The `lms-security.spec.js` real-account E2E run is still recorded as pending; no run result was verified here.

## Current work priority
1. Audit and improve existing free tools; fix actual broken student-facing flows.
2. Improve the AI Content Studio with transparent, safe, review-first workflows.
3. Ensure mobile usability, Urdu/English/RTL support, accessibility, performance, and privacy.
4. Improve educational resource quality and trust/SEO.
5. Revisit LMS and infrastructure only after explicit reprioritization.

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
### 2026-11-29
- Applied CMS migration 4 (`cms/supabase/migrations/20261129150000_attendance.sql`) to the live `cms` project and verified it there. It creates `id_cards` (only the SHA-256 QR-token hash is stored, never the plaintext), `attendance_devices` (scanner keys hashed; a `qr_scanner` must carry `api_key_hash`), append-only `attendance_gate_events` (only `review_status`/`reviewed_by`/`reviewed_at` may change; biometric payload keys are rejected), `attendance_daily` (unique per person per calendar day, manual rows need `confirmed_by`), `attendance_class_records` (per class_subject/date/period/student, period copied from the timetable slot, marker must be the assigned teacher or admin/principal) and `private.rebuild_attendance_daily()`, with RLS in the same file for all five tables. Local harness: 86/86 checks, including per-role read scope (self, verified parent, gate security, office staff, teacher only for students they teach, pending parent and unrelated teacher seeing nothing), student/teacher/parent write refusals, append-only and review-column guards, the 7-day teacher edit window, backdated/future date refusals, and rebuild semantics (present, half_day, rejected events dropped, a confirmed manual row never overwritten, unapproved events deriving nothing). Live: 18/18 read-only checks (migration recorded, five tables RLS-on and force-RLS off, no `anon` grant, three policies each, the function security-definer/volatile/`Asia/Karachi` with execute for `authenticated` only, eight triggers, the hash/roll/slot uniqueness indexes, the invariant CHECKs, and `anon` refusals). No rows were created on the live project; the function was exercised inside a rolled-back transaction.
- Found and fixed during step-4 verification: the attendance day boundary first used the database server's UTC `current_date`, which disagreed with the `Asia/Karachi` day the rebuild function uses (a "today" manual row and a rebuild could target different dates). Both the `attendance_daily` window trigger and the class-record future-date guard now use the single documented institution calendar day.
- Applied CMS migration 3 (`cms/supabase/migrations/20261129140000_academic_structure.sql`) to the live `cms` project and verified it there. It creates the academic structure with RLS in the same file: `academic_sessions` (one active session at most), `classes`, `sections`, `subjects`, `class_subjects`, `timetable_slots` and `enrollments`, plus the `student_profiles`/`staff_profiles` tables step 2 had deferred, the `teaches_subject`, `teaches_student` and `can_view_person` helpers, and the guard triggers for section-belongs-to-class, teacher-role assignment, one booking per teacher per day/period, session-scoped roll-number uniqueness, and the enrollment trigger that keeps `student_profiles.current_class_id`/`current_section_id` in sync. Behaviour change: `people` SELECT now routes through `can_view_person`, so a teacher reads the students they teach instead of only their own row. Local harness: 72/72 checks (all nine tables RLS-on and not forced, `anon` with no privilege anywhere, no DELETE grant, per-role visibility for admin/principal/teachers/students/verified parent/pending parent, pending parent and unrelated teacher seeing nothing, `timetable_slots` scoped to own subject or enrolled section, all invariant refusals, denied student/teacher/parent write paths, and an idempotent re-run that changed no object or row counts). Live: 17/17 read-only checks (three migrations recorded, nine tables with RLS on and force-RLS off, no `anon` grant, three policies per table, three helpers security-definer with empty `search_path` and refused to `anon`, seventeen triggers, the one-active-session and roll-number indexes, `people_select` routed through `can_view_person`). No rows were seeded on the live project.
- Pushed the local `freebuff/519decc3ef671084ab1b1ea5` branch to origin on the owner's instruction (`ab63207..8e43340`), so the CMS work is available for review on GitHub.
- Applied CMS migration 2 (`cms/supabase/migrations/20261129130000_identity_and_access.sql`) to the live `cms` project and verified it there. It creates `people`, `profiles`, `person_roles` and `parent_student_links` with RLS in the same file; the helpers `current_person_id`, `has_role`, `is_any_role`, `is_staff`, `is_admin_or_principal`, `parent_of` and the admin-only `grant_role`; the `audit_log.actor_person_id` foreign key; `private.fn_audit_row()` with triggers on `person_roles` and `parent_student_links`; and the admin/principal read policy on `audit_log` that step 1 deliberately withheld. Local harness: 81/81 checks, including `anon` refused everywhere, a signed-in user with no roles seeing only their own person row, teachers seeing only themselves until `can_view_person()` (needs enrollments), pending parent links granting nothing, verification requiring `verified_by`/`verified_at` and active parent/student roles, one primary verified link per student, `grant_role` rejecting self-grants/inactive targets/non-admins, the self-service column guard, and append-only `audit_log` (no client INSERT/UPDATE/DELETE). Re-running the migration changed no object or row counts. Live: 22/22 checks (RLS and force-RLS off on all five tables, policy counts 3/1/1/3/1, no `anon` grant anywhere, `audit_log` SELECT-only for `authenticated`, 8 private functions, the new FK, 6 triggers, and `anon` refusals). Two defects were found and fixed during verification: the self-update guard also blocked server-side seeding/service_role writes (it now returns early when `auth.uid()` is absent), and the `person_roles` scope CHECK wrongly rejected institution-wide grants.
- Applied CMS migration 1 to the live `cms` Supabase project (`rumigitmputjpemgwpza`) and verified it there: `supabase db push` reported the migration applied and `supabase migration list` shows local and remote at `20261129120000`. 14/14 live checks passed over the project's PostgreSQL: `pgcrypto` + `pg_trgm` installed, `private` schema present, `audit_log` with RLS enabled and force-RLS off, **zero policies**, no `anon`/`authenticated` table privilege at all, `anon` without `USAGE` on `private`, `authenticated` unable to execute `private.set_updated_at()`, and 3 indexes plus the primary key. As `anon`, `SELECT` and `INSERT` on `audit_log` and any access to `private` were refused with `insufficient_privilege`. The live project now holds exactly one CMS table and no CMS policy.
- Connection detail worth remembering: the project's direct database host resolves to **IPv6 only**, which this environment cannot reach, so migrations were pushed through the IPv4 session pooler `aws-1-ap-northeast-1.pooler.supabase.com:5432` with `supabase db push --db-url … --yes`. The `SUPABASE_ACCESS_TOKEN` project secret currently holds a secret **API key** (`sb_secret_…`), not a management **personal access token** (`sbp_…`), so `supabase link` rejects it; `--db-url` avoids that path. Never record the value of either credential.
- Added `cms/supabase/config.toml` pinned to the `cms` project ref (`rumigitmputjpemgwpza`, the owner's project ref) and `cms/supabase/.gitignore` for CLI link state, so `supabase db push` run from `cms/` is ready. The push itself is still blocked: `supabase link --project-ref rumigitmputjpemgwpza` fails with "Access token not provided" because this environment has no `SUPABASE_ACCESS_TOKEN` or database password, so migration 1 is still not applied to the live project. Deliberately did not run `supabase migration new new-migration`, which would add an empty migration alongside the existing step-1 file.
- Verified CMS migration 1 before it can touch the live project: applied `cms/supabase/migrations/20261129120000_foundation.sql` to a throwaway local PostgreSQL 16.2 cluster that emulates Supabase (`anon`, `authenticated`, `service_role` roles and the default `GRANT ALL` on new public tables). It applied cleanly, re-applied cleanly (idempotent; existing `audit_log` rows preserved, no duplicated objects), kept RLS enabled with zero policies, and granted `anon`/`authenticated` no privilege at all — `SELECT`, `INSERT`, `UPDATE` and `DELETE` were each refused, and the table still returned zero rows when a `SELECT` grant was added deliberately for the test. `anon` has no `USAGE` on `private`, `authenticated` cannot execute `private.set_updated_at()`, and the owner/`service_role` write-and-read path plus the `updated_at` trigger still work. The live `cms` project remains untouched; the harness cluster was discarded.
- Owner created the separate Supabase project for the college system (project name `cms`, connected to Vercel) and supplied only its publishable key; the project URL was not provided and no DDL was applied. Its publishable key is client-safe by design, is not repeated in the repository, and cannot run migrations.
- Drafted CMS migration 1, `cms/supabase/migrations/20261129120000_foundation.sql`: `pgcrypto`/`pg_trgm` extensions, the `private` schema with `anon` locked out, `private.set_updated_at()`, and the append-only `public.audit_log` with RLS enabled and all client grants revoked. Not applied; no table exists in the live project yet.
- Split the Part F step 1 work so `audit_log`'s `people` foreign key, `private.fn_audit_row()` and its admin read policy move into migration 2, where `people` and `profiles` exist. Recorded that the ERP migration folder is `cms/supabase/`, separate from the LMS `supabase/` folder.
- Owner adopted the gap 1–4 recommendations and the nine Part H defaults (single campus; teacher → coordinator → principal chain; invoice-level discounts with a principal threshold; office-verified parents; 7-day teacher attendance window; per-exam marks publishing; batch fee generation; proposed retention periods; biometrics deferred). Recorded in the schema spec adoption record. Plan-only: no schema, migration, provider project or code.
- Completed the Part C table-by-table review and fixed ten consistency defects, including roll numbers moving to `enrollments`, invoice default status `draft`, automatic approval of valid gate scans, removal of non-immutable CHECK constraints, the missing coordinator role, corrected allocation invariants, reversal caps and the marks RLS join.
- Added `docs/COLLEGE-MANAGEMENT-SYSTEM-SCHEMA-SPEC.md`: recommended answers to gaps 1–4 and a field-by-field specification (types, nullability, defaults, constraints, indexes, foreign keys, RLS per table), plus invariants for gaps 5–10, an RLS test plan and open questions. Planning prose only — no migration file, table, policy, function or Supabase change was created.
- Filed the owner's college-management (ERP) blueprint as `docs/COLLEGE-MANAGEMENT-SYSTEM-ERP-BLUEPRINT.md` (moved from the repository root, spaces removed from the filename) with its source ER diagram and gap list preserved, plus repository-specific scope boundaries and open owner decisions.
- Recorded it as planning only and as a separate system from the AIOU LMS: no LMS schema, policy or Supabase project changes; gaps 1–4 block the field-by-field schema spec.
- Linked the blueprint from `README.md` and the AI/model memory cards; added the LMS project-reference inconsistency warning to `lms/README.md`.
- Reviewed repository documentation state and recorded the observed structure, tests, workflows and open documentation issues above. No code, schema, Blogger or deployment change was made.

### 2026-11-02
- Added cross-model project memory and agent operating instructions on a dedicated documentation branch.
- Reaffirmed free student-facing tools as the first priority; Cloudflare paused; LMS not to be expanded without request.
- Standardized Blogger Page/Post source folders and added cross-model theme-compatibility and HTML QA rules.
- Set AdSense readiness and Pakistan-wide student usefulness as the top project mission; added a read-only live audit with critical trust/privacy/content findings and an approval gate.
