# Free-only implementation plan — Phase 1

Brand: **Nationalist Academy – AIOU Coaching**  
Audience: AIOU learners, including BS English and B.Ed support.  
Languages: simple Urdu + English.  
Tagline: **AIOU me Fail hone ka dar khatam**.

## Cost boundary

This phase uses only services that can be used at no charge:
- Existing GitHub repositories and GitHub Actions within their free limits.
- Existing Vercel Hobby project for preview builds, subject to current account limits and terms.
- Existing Supabase project only if its dashboard confirms the Free plan and available quota.
- Existing AI workflow only with a provider/model confirmed free at the time of use and within its quota.
- XAMPP for local PHP/MySQL development.

Do not enable paid plans, paid add-ons, usage-based billing, paid domains, paid email delivery, paid AI models, or paid hosting. If a feature cannot run reliably on a free allowance, leave it disabled and document the limitation. Free quotas and terms can change; check the provider dashboard before enabling a service. No paid usage is authorized by this plan.

## Existing application map

This repository already contains separate applications and should not be replaced with a duplicate framework:
- `cms/`: existing staff-facing Coaching Management System, deployed as a static app with Supabase Auth and RLS.
- `lms/`: existing learner-facing LMS.
- `ai-agents/`: existing command-line learning helpers.
- `tools/` and the Blogger source folders: public study tools and Blogger resources.

The existing CMS README identifies a dedicated Supabase project and a Vercel project whose root directory is `cms`. This phase does not rotate keys, alter production configuration, change DNS, or move the Vercel root directory. Do not expose service-role keys in browser code.

## Phase 1 — safe foundation

1. Preserve all current Blogger pages, theme XML, public study tools, LMS routes, and existing production configuration.
2. Keep the staff CMS and learner LMS separate, with role-based access enforced by Supabase RLS.
3. Keep the current transcript workflow as a review-first process: extract a preview, match a learner, require human review, then approve the academic-record insert. Never silently overwrite a profile or academic history.
4. Use the current AI workflow only after explicit per-request consent. Never send a learner's personal data by default.
5. Keep assessment feedback formative. Do not claim an official plagiarism verdict, official marks, or an AI-authored final submission.
6. Use Pakistan time (Asia/Karachi) for coaching schedules and records.
7. Build and test on feature branches. Open pull requests for review. Do not merge or promote a production deployment automatically.

## Phase 2 — Coaching operations

- Coaching batches and subject/course offerings.
- Learner and tutor profiles with controlled role assignment.
- Attendance, marks/results, notices, timetable, and fee records.
- Notes and course resources with access checks.
- CSV/PDF import with preview, duplicate detection, and approval before writes.

## Phase 3 — learner support

- Course-wise notes and study plans.
- Practice MCQs with answer explanations.
- Assignment feedback with rubric-aligned suggestions and learner-controlled revisions.
- Capstone and internship report checklist/feedback.
- Basic similarity review only where a free, privacy-appropriate method is available; otherwise provide citation and originality guidance without claiming a similarity score.

## Data and security rules

- Enable RLS on every exposed Supabase table.
- Use authenticated ownership and role/scope checks; `TO authenticated` alone is not authorization.
- Keep authorization roles in trusted server-managed metadata/tables, not user-editable profile metadata.
- Never put a service-role or secret key in `NEXT_PUBLIC_*`, HTML, JavaScript, or committed files.
- Use environment placeholders only. Never commit live keys, passwords, learner records, or private documents.
- Use real testimonials only with permission; otherwise omit testimonials.
- Do not invent fees, contact numbers, tutor credentials, outcomes, or official affiliation. The service is independent and is not affiliated with any university.

## Free-only release checklist

- [ ] Confirm Vercel project remains on a free-eligible plan and preview build is within quota.
- [ ] Confirm Supabase project is on the Free plan and has sufficient database/storage/auth quota.
- [ ] Confirm the selected AI model is currently free and has remaining quota; keep AI disabled if not.
- [ ] Keep Laravel on local XAMPP unless a genuinely free and suitable host is verified.
- [ ] Run security and browser checks on the feature branch.
- [ ] Review the pull request before merging.
- [ ] Production release requires a separate explicit approval.

## Phase 1 deliverables in this change

- A free-only implementation and security boundary document.
- A local XAMPP setup guide and safe initial Coaching branding for the Laravel application.
- No production data, credentials, database schema, or deployment settings are changed.
