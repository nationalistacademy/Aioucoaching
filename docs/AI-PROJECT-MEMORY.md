# AIOU Coaching — persistent project memory for AI models

_Last reviewed: 2026-11-29. This is a maintained project brief, not a claim that every remembered item has been re-verified against the live product._

## 1. What this project is
AIOU Coaching is an independent educational support website and tools project for learners associated with Allama Iqbal Open University (AIOU), Pakistan. Its purpose is to help students understand course questions, practise, organize study work, improve their own drafts, and create clean study documents.

**Public website:** https://aioucoaching.blogspot.com/  
**GitHub repository:** https://github.com/nationalistacademy/AIOUN-Coaching  
**Public product name:** AIOU Coaching  
**Repository owner/organization:** nationalistacademy  
**Affiliation:** Independent; not an official AIOU website and not endorsed by AIOU.

## 2. Current top-level mission: AdSense readiness and national reach
- Immediate priority: make the public Blogger site genuinely AdSense-ready with original, accurate, helpful content; truthful identity and legal/privacy disclosures; clear navigation; excellent mobile UX; accessible working tools; and clean SEO/technical foundations.
- Long-term objective: become a trusted, widely useful independent AIOU student resource across Pakistan, growing from actual student needs and measured search demand.
- Approval, rankings and traffic are never guaranteed. Do not manufacture trust signals, publish thin mass-generated pages, buy traffic, use click exchanges, or encourage ad clicks.
- Use `docs/ADSENSE-READINESS-AUDIT.md` as the current evidence-based checklist. Public Blogger content and repository source files can differ; verify both.
- No AdSense review request, live Blogger publication, or live XML upload without explicit owner approval.

## 2. Owner's product philosophy
- Build useful tools for students first, not infrastructure for its own sake.
- Keep the essential student-facing experience free wherever practical.
- Avoid paid APIs and recurring hosting costs unless the owner approves them first.
- Make the experience feel like a polished mobile app while remaining responsive on desktop.
- Prefer practical, working features over promises, mock buttons, or decorative UI.
- Explain technical decisions in accessible Roman Urdu when communicating with the owner.
- Keep a long-term strategy: trust, academic integrity, privacy, quality, accessibility, and sustainable operations.

## 3. Audience and learning needs
The intended audience includes Pakistani distance learners and working students across AIOU programmes and levels. Historical content planning covered Matric/SSC through higher education (including BS and postgraduate learners). Do not assume every programme/course is currently supported; verify coverage before advertising it.

Typical needs:
- Understand an assignment question and its command words.
- Find reliable course-related study resources and past/practice papers.
- Practise MCQs and mock questions with explanations.
- Check spelling, clarity, structure, and formatting in their own writing.
- Produce a readable document in Urdu, English, or mixed Urdu/English.
- Export or print study notes and student-authored drafts.
- Understand deadlines, workshops, books, roll-number slips, and student processes using official/current sources.

## 4. Main product areas
### Student-facing tools (current priority)
The owner has repeatedly prioritized free tools over LMS development. The envisioned assignment/study document builder should support:
- Urdu and English writing, with RTL/LTR-aware editing.
- Headings, bold/italic, lists, tables, and mathematical notation where feasible.
- Student-added images/diagrams.
- Clean print layout and export (DOCX/PDF only when implemented and tested).
- Copy/paste-friendly output and a mobile-first editor.
- Clear distinction between a student's own work and AI-generated suggestions.

A prior path discussed for a tool prototype was `tools/Aiou-solved-assignment-builder.html`; inspect the current repository before assuming this path exists or is active.

### AI Content Studio
A content/study drafting experience exists or has been planned in `tools/studio.html` (verify current implementation). It should be a supervised assistant, not an automatic submission or publishing system. The user must review, fact-check, edit, and approve outputs.

### Educational content and Blogger
The Blogger site is a key public distribution channel. Content areas discussed include solved/practice assignment guidance, guess/practice papers, past papers, notes, course-code resources, workshop and admission guidance, and student process explainers. Content must be accurate, genuinely useful, current-dated where necessary, and not mass-produced filler.

### LMS and authentication
An LMS and quiz roadmap has existed, including student progress and authorization requirements. The owner has explicitly deprioritized LMS work in favour of free student-facing tools. Do not expand, migrate, deploy, or alter LMS/auth/quiz/enrollment/score/student-data systems unless asked.

What exists in the repository at last review: `lms/` holds sign-in, dashboard, course, lesson, quiz, quiz-result, reset-password and admin pages backed by Supabase Auth and RLS through `lms/supabase-config.js`; migrations live in `supabase/migrations/` (enrollment/quiz hardening, and a Phase 1 profile-preferences and least-privilege hardening). As of 2026-12-06 the canonical LMS Supabase project is `ktmeipbspavgvgecqzwg` (eu-west-1): `lms/supabase-config.js` and `p/student-login.html` both point at it, the Vercel preview is configured against it, and its Auth Site URL + redirect allow list include the preview origin. The legacy project `tjfqkawhojobdartjoki` is no longer used. The missing repo migrations (`20261126115928` and `20261205000000`) were applied to `ktmeipbspavgvgecqzwg` on 2026-12-06 (the Phase 1 migration adapted to that project's narrower schema: profiles preference columns + profiles RLS only; `private.is_admin()` references changed to `public.is_admin()`). The richer academic-record/student-portal tables (`academic_records`, `semesters`, `question_bank`, `study_plans`, `attendance_logs`, `assignment_submissions`) and the richer profile columns (`role`, `programme`, `phone_number`, `postal_address`, `guardian_*`, `nic_number`, `avatar_path`) are not present in `ktmeipbspavgvgecqzwg` and remain a follow-up if the student-portal features are needed.

### College management system / ERP (planning only)
`docs/COLLEGE-MANAGEMENT-SYSTEM-ERP-BLUEPRINT.md` holds the owner's college-management blueprint: people and ID cards, gate/QR and per-class attendance, fee structures, invoices, payments, allocations and expenses, plus result/exam/academic-change approval workflows. It is a **planning artifact only** — no schema, migration, provider project or code exists. It is a separate product from the AIOU student LMS: different users, money data and retention rules, so it must not be implemented inside the LMS Supabase project. Its documented gaps (attendance granularity, missing core tables, parent links, redundant payment link, reversals, approval invalidation, DB-enforced rules, QR token design, money uniqueness, audit/consent) must be resolved before schema work, and `AGENTS.md` priority still keeps the Blogger/AdSense mission first.

`docs/COLLEGE-MANAGEMENT-SYSTEM-SCHEMA-SPEC.md` holds the draft field-level specification: recommended answers to gaps 1–4 (three attendance tables, a `people` identity spine with student/staff profiles and roles, a verified `parent_student_links` table, and allocations as the only payment-to-invoice link), plus every table's types, constraints, indexes, foreign keys and RLS policy, the database invariants for gaps 5–10, an RLS test plan and open questions. The owner adopted the gap 1–4 recommendations and the Part H defaults on 2026-11-29, and the table-by-table review of Part C was completed in the same revision. The owner then created the isolated Supabase project (`cms`) on 2026-11-29 and connected it to Vercel. Migration 1, `cms/supabase/migrations/20261129120000_foundation.sql` (extensions, `private` schema, `set_updated_at`, append-only `audit_log`), is applied to that live project as of 2026-11-29 and its RLS/grants were verified there. Migration 2, `20261129130000_identity_and_access.sql`, followed the same day: `people`, `profiles`, `person_roles`, `parent_student_links`, the RLS helpers (`current_person_id`, `has_role`, `is_any_role`, `is_staff`, `is_admin_or_principal`, `parent_of`, admin-only `grant_role`), `private.fn_audit_row()` with its triggers, the `audit_log.actor_person_id` foreign key and the admin read policy. `student_profiles`/`staff_profiles` moved to step 3 because they need the academic tables, and `can_view_person`/`teaches_*` had to wait for enrollments. Migration 3, `20261129140000_academic_structure.sql`, is applied the same day: the academic structure (`academic_sessions` with at most one active session, `classes`, `sections`, `subjects`, `class_subjects`, `timetable_slots`, `enrollments`), the deferred `student_profiles`/`staff_profiles`, the `teaches_subject`/`teaches_student`/`can_view_person` helpers, and guard triggers for section-belongs-to-class, teacher-role assignment, one booking per teacher per day/period, roll-number uniqueness and the `student_profiles.current_*` mirror. `people` SELECT now uses `can_view_person`, so a teacher reads the students they teach instead of only their own row. Migration 4, `20261129150000_attendance.sql`, adds attendance the same day: `id_cards` (hashed QR token only), `attendance_devices`, append-only `attendance_gate_events`, `attendance_daily` (one row per person per calendar day) and `attendance_class_records`, plus `private.rebuild_attendance_daily()` and its date-window/append-only/7-day-edit guards; the day boundary is the documented `Asia/Karachi` constant. Migration 5, `20261129160000_attendance_scan_and_summary.sql`, completes that step the same day: `private.record_gate_scan()` (hashed device token, an active and unexpired card for an active person, a 120-scan-per-minute device limit, 60-second duplicate suppression, automatic `approved` review and a daily rebuild), its `public` wrapper for the scanner (`anon`/`authenticated` execute; the private function is refused to both), the relaxed approval CHECK that lets an automatic QR row carry `reviewed_at` without a human reviewer while manual approvals still need one, and `public.attendance_class_summary` (`security_invoker = true`, month-wise per `class_subject`, `attendance_percent` = present + late). No client can write a `qr` event directly. Migration 6, `20261129170000_policy_settings.sql`, adds typed, effective-dated institution policy: `setting_definitions` (key, value type, unit, range, allowed values, public flag) and `setting_values` (one version per key with inclusive `effective_from`, exclusive `effective_to`, required reason and author), a per-key overlap refusal under an advisory lock, an append-only guard that only allows a value/reason/end-date change, `private.set_policy_setting()` (admin/principal only, no past start date, closes the previous open version) with its public wrapper, the typed `private.setting_value()`/`setting_int`/`setting_numeric`/`setting_boolean`/`setting_text` resolvers, `public.current_policy_settings` (`security_invoker = true`), and the Karachi `private.business_timezone()`/`business_date()` helpers. The gate scan now reads its rate limit and duplicate window from policy (the old `cms.gate_scan_rate_limit` GUC is gone) and rebuilds through `business_date()`. Seeded: timezone, scan rate 120/min, duplicate window 60 s, late grace 15 min, grading scale A+..F, invoice due 14 days, default due day 10, discount ceiling 10%. RLS: `anon` has no privilege; a student or parent sees only `is_public` keys; no client write grant. Migration 7 (`20261129180000_fees.sql`) adds the fees increment: `fee_categories`, `fee_structures`, `student_invoices`, `invoice_items`, `payments`, `payment_allocations`, `payment_reversals`, `expense_categories`, `expenses`, plus `private.invoice_balance()`, `private.recalc_invoice_status()`, `private.issue_invoice()`, `private.void_invoice()`, `private.allocate_payment()` and `private.approve_reversal()`, consuming `fees.invoice_due_days`, `fees.default_due_day` and `fees.discount_limit_percent`. Exam tables do not exist. Note that `supabase link` is unusable here: the direct database host is IPv6-only and the `SUPABASE_ACCESS_TOKEN` secret holds an `sb_secret_…` API key rather than an `sbp_…` personal access token, so pushes go through `supabase db push --db-url … --yes` against the IPv4 session pooler. ERP migrations live only under `cms/supabase/`, never in the LMS `/supabase/migrations`.

## 5. Technical context (verify before changing)
The repository README describes:
- Blogger resources and a separate Supabase-backed LMS.
- A Firebase non-LMS starter with Auth/profile documents, password reset, private uploads, notification reads, FCM token registration, and callable Cloud Function.
- Firebase rules and functions in the repository.
- A Blogger theme XML that must be uploaded manually by the owner.
- A separate PWA/Cloudflare companion-app guide.

This describes repository documentation, not a guarantee that any service is configured, secure, or deployed. Inspect source, GitHub Actions, provider dashboards (only through authorized integrations), and current deployment state before making claims.

Known prior owner direction:
- Cloudflare Worker/AI work is paused.
- Do not change DNS, Cloudflare routes, Blogger live theme, Firebase/Supabase production configuration, or deploy without explicit approval.
- Do not assume an old PR or branch is merged or current; verify live GitHub state.

## 6. Blogger source structure and theme compatibility
- Canonical Blogger Page body files are in repository-root `p/`; `p/tool.html` is the source for Blogger `/p/tool.html` after manual publication.
- Canonical Blogger Post sources are in repository-root `post/`; individual topics may use `post/<topic>/post.html`. Blogger controls each public permalink.
- Standalone browser application pages remain in `tools/`; do not mix full app documents with Blogger body fragments.
- The theme is `theme/Blogger XML/aioucoaching.xml`, a JetTheme 2.9-derived Blogger XML theme. Its page/post body is rendered inside `.entry-text` / `#page-content` (posts also use `#post-body`).
- Reuse theme tokens such as `--jt-primary`, `--jt-heading-color`, `--jt-bg-light`, `--jt-border-light`, `--glass-bg`, `--glass-bg-soft`, `--glass-border`, `--glass-shadow`, and `--glass-radius` only after rechecking the current XML.
- Blogger HTML must be body fragments only; no `html/head/body` wrappers. Scope CSS under unique root classes; avoid duplicate `h1`, global resets, broken IDs, unverified scripts and duplicated JSON-LD.
- Read `docs/BLOGGER-THEME-COMPATIBILITY.md` and `docs/BLOGGER-HTML-CODING-RULES.md` before creating or editing Blogger page/post code.
- Repository commits do not publish Blogger content. Manual Blogger publishing and live URL QA remain separate steps.

## 7. Content and SEO principles
- Helpful-first, human-readable Urdu/English mix where appropriate.
- Accurate titles and descriptions; clear headings; useful navigation; internal links that genuinely help.
- Explain source, date, and uncertainty for time-sensitive AIOU information.
- Prefer official AIOU sources for policies, dates, course codes, forms, and procedures.
- Do not invent official notices, tutor details, course outlines, deadlines, marks, or success rates.
- Avoid keyword stuffing, doorway pages, thin pages, copied content, fake reviews, fabricated author expertise, or guaranteed ranking claims.
- AdSense compliance is a goal, not a guaranteed outcome. No ads should obstruct navigation or essential learning content.

## 8. Privacy and data minimization
- Collect only information needed for a clearly stated student-facing purpose.
- Do not expose student records, marks, enrollment status, contact details, or uploads publicly.
- Do not put personal contact information into public repository documentation unless the owner explicitly approves that exact information for publication.
- Do not put inbox contents, legal case details, account identifiers, tokens, or credentials in project memory files.
- Provide clear privacy notice, retention/deletion process, contact channel, and third-party AI disclosure before collecting personal data.

## 9. How another AI should begin
1. Read `AGENTS.md`, this file, and `docs/AI-DECISIONS-AND-STATUS.md`.
2. Read the current task-specific code and recent commits/PRs. These memory notes can be stale.
3. Restate the goal, boundaries, and assumptions briefly.
4. Make a scoped change on a branch; do not deploy or merge.
5. Test and report evidence, including limitations.
6. Update these memory/decision files when a meaningful decision changes.

## 10. What success looks like
A student can open the site on an ordinary phone and quickly find a free, understandable, trustworthy tool that helps them learn and improve their own work—without misleading claims, hidden costs, privacy surprises, or academic misconduct.
