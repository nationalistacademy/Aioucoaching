# AIOU Coaching — Multi-Agent Platform: Decisions & Deltas

**Status:** Documentation-only (Slice A). No code, migrations, or Supabase changes.
**Authority:** Root `AGENTS.md` (AI-agent project rules) remains authoritative for how work is done in this repo. This file records **decisions and deltas** versus the master prompt, not a copy of it.
**Canonical LMS project:** `ktmeipbspavgvgecqzwg` (see `docs/AI-DECISIONS-AND-STATUS.md`).
**Master prompt:** pasted by owner in chat (2026-12-06). Treat that message as the source spec; this file only records what we decided to do with it.

---

## 1. Decisions made

1. **Agent registry lives in `docs/COACHING-AGENTS.md` (this file), not root `AGENTS.md`.**
   Root `AGENTS.md` is the AI-agent project-rules file (Blogger/AdSense mission, security, academic integrity). Overwriting it would destroy those rules. The coaching-platform agent definitions are a separate concern and live here.

2. **No code or schema work in Slice A.** Only documentation. Code scaffolding = Slice C, DB schema = Slice B, each a separate authorized step.

3. **Canonical LMS project is `ktmeipbspavgvgecqzwg`** (already decided; see `docs/AI-DECISIONS-AND-STATUS.md`). Any new agent that touches student data uses this project, never the legacy `tjfqkawhojobdartjoki`.

4. **College ERP/CMS stays separate.** Its Supabase project (`cms`) and schema under `cms/supabase/` must never be mixed into the LMS project or `/supabase/migrations` (root `AGENTS.md` rule).

5. **Academic integrity preserved.** AssignmentAgent produces **outlines only**, never full answers (HEC/AIOU rules; root `AGENTS.md` + `docs/ACADEMIC-INTEGRITY-AND-LEGAL-GUARDRAILS.md`).

6. **Admin access is server-side only.** Roles are enforced via Supabase RLS + middleware (RoleGuardAgent), never client-side claims. No service-account keys in browser code.

7. **Free-only.** No paid APIs/hosting/recurring costs without prior approval (root `AGENTS.md`). AI uses Gemini free tier with fallback; payments start with JazzCash/Easypaisa.

8. **No AIOU affiliation claims.** Platform is independent (root `AGENTS.md`).

9. **No production-impacting actions** (deploy, publish, DNS, auth config, data) without explicit owner authorization. Root `AGENTS.md`.

---

## 2. Deltas vs. the master prompt

| Master prompt assumption | Actual repo state | Delta / decision |
|---|---|---|
| Create a new `AGENTS.md` with 26 agent definitions. | Root `AGENTS.md` already exists and is the AI-agent project-rules file (must not be overwritten). | Registry placed here (`docs/COACHING-AGENTS.md`) instead. Root stays authoritative. |
| 26 agents to build. | `ai-agents/` already implements **5** agents (Notes, MCQ, Assignment Checker, WhatsApp Content, Admission Helper) as a Gemini-CLI wrapper. | 5 of 26 done (CLI form). The remaining 21 are web-platform agents (Auth, RoleGuard, Onboarding, StudyPlan, Tutor, Assignment, Quiz, Research, ExamPrep, Progress, Teacher, ContentCreator, LiveClass, AdminDashboard, ContentManager, Billing, Support, Analytics, Blogger, SEO, Social, Growth, Orchestrator, Memory, QA, DevOps). Scope them in Slices B/C, not all at once. |
| Master prompt lists `ai-agents/` as "Multi-agent orchestration" with Gemini CLI. | `ai-agents/` is a Python CLI wrapping the official `gemini-api` executable (no direct SDK/HTTP). Model allowlist: `gemini-3.8-flash`, `gemini-3.5-flash-lite` only. | Keep this constraint. New web agents must not bypass the allowlist or call paid models. |
| Monorepo folders `lms/`, `cms/`, `ai-agents/`, `dashboard/`, `auth/`, `api/`, `frontend/`, `data/`, `docs/`. | `lms/`, `cms/`, `ai-agents/`, `data/`, `docs/` exist. `dashboard/`, `auth/`, `api/`, `frontend/` do **not** exist yet. | Create only when a slice needs them (Slice C). Do not scaffold empty folders speculatively. |
| Database schema list (users, universities, programmes, courses, enrollments, assignments, quizzes, subscriptions, payments, agent_logs, content, notifications). | LMS canonical project has 11 core tables + `private.quiz_question_keys` + `student_subscriptions` (applied 2026-12-06). Missing: universities, programmes, assignments, payments, agent_logs, content, notifications. | Slice B = migrations for the missing tables with RLS, adapted to existing schema. Do not duplicate existing tables. |
| Auth roles: Student, Teacher, Content Manager, Admin, Super Admin, University Partner. | LMS auth uses Supabase email/password; roles stored in `profiles` (preference columns added 2026-12-06; richer role/programme columns **not** present in canonical project). | Role column gap is a Slice B item. Do not assume `profiles.role` exists today. |
| Payments: JazzCash, Easypaisa, Stripe, bank transfer. | No payment integration exists yet. | Phase 3 (Weeks 9-12) per master prompt. Not in scope now. |
| WhatsApp SupportAgent. | No WhatsApp integration exists yet. | Phase 3. |
| Admin dashboard with revenue tracking. | No admin dashboard exists. | Phase 3. |
| 100 crore PKR valuation / growth milestones. | Aspirational business target, not an engineering requirement. | No code changes needed; tracked in docs only. |

---

## 3. Existing ai-agents code (link, do not duplicate)

- `ai-agents/README.md` — install/run guide for the Gemini CLI toolkit.
- `ai-agents/agents.py` — five agent workflows: `run_notes_agent`, `run_mcq_agent`, `run_assignment_checker`, `run_whatsapp_agent`, `run_admission_agent`.
- `ai-agents/common.py` — env loading, safe filename, prompt loader, `call_gemini` (CLI subprocess wrapper, allowlisted models).
- `ai-agents/main.py` — CLI orchestrator/router.
- `ai-agents/test_agents.py` — helper tests (`_extract_json`, `ALLOWED_MODELS`, `safe_filename`).
- `ai-agents/prompts/` — editable prompts for all five agents.

These 5 agents map to master-prompt agents roughly as:
- Notes Agent → TutorAgent (partial, notes only)
- MCQ Agent → QuizAgent (partial, MCQ generation only)
- Assignment Checker → AssignmentAgent (feedback, not outline generation)
- WhatsApp Content Agent → SocialMediaAgent (partial)
- Admission Helper → SupportAgent (partial)

They are **CLI drafting aids**, not the web-platform agents. Reuse their prompts/patterns when building Slice C; do not rewrite them.

---

## 4. What is deliberately NOT in this file

- Full agent definitions (AGENT/ROLE/INPUT/PROCESS/OUTPUT/etc.) — those are in the master prompt message. This file records only decisions and deltas. If a definition changes, update the master prompt source and note the delta here.
- Code, migrations, or Supabase changes (Slices B/C).
- Business narrative (revenue, milestones) beyond the delta table.

---

## 5. Next slices (owner to authorize)

- **Slice B (database):** Supabase migrations for missing Phase 1 tables (universities, programmes, courses, enrollments, assignments, payments, agent_logs, content, notifications) with RLS, adapted to canonical project `ktmeipbspavgvgecqzwg`. One migration per step, RLS in same file, negative tests before next step.
- **Slice C (code):** `auth/` + `ai-agents/` web agent scaffolding (AuthAgent, RoleGuardAgent, StudentOnboardingAgent) following root `AGENTS.md` rules.
- **Slice D (dashboard):** minimal student dashboard on Slice B data.

**Immediate blocker unrelated to slices:** LMS auth test (sign-in + password recovery) still pending test credentials.

---

## Notes / boundaries (inherited, do not relax)

- Do NOT claim AIOU affiliation.
- Do NOT mix college-ERP schema with LMS.
- AssignmentAgent = outline only.
- Admin access server-side only.
- Service-account keys never committed.
- Root `AGENTS.md` remains authoritative for all work in this repo.
