# AIOU Coaching — Multi-Agent Platform: Agent Registry

**Status:** Documentation-only slice (Slice A). No code, migrations, or Supabase changes.
**Canonical LMS project:** `ktmeipbspavgvgecqzwg` (see `docs/AI-DECISIONS-AND-STATUS.md`).
**Mission context:** See root `AGENTS.md` (AI-agent project rules) and `AI-PROMPT.md`.
**Business target:** 100 crore PKR valuation; AIOU + Pakistani + global universities; Matric → MPhil.

> This file records the **agent definitions** for the planned multi-agent coaching
> platform. It is the single source of truth for agent roles, permissions, and data
> scope. Code scaffolding (Slice C) and DB schema (Slice B) come later and must
> conform to these definitions. Academic integrity: AssignmentAgent produces
> **outlines only**, never full answers.

---

## Architecture (monorepo target)

```
aioucoaching/
├── lms/          # Student-facing LMS (Supabase) — canonical project ktmeipbspavgvgecqzwg
├── cms/          # Coaching Management System (admin/staff) — SEPARATE Supabase project
├── ai-agents/    # Multi-agent orchestration (extend existing ai-agents/)
├── dashboard/    # Unified dashboard (student + teacher + admin)
├── auth/         # Role-based authentication
├── api/          # Backend APIs
├── frontend/     # Public + authenticated frontend
├── data/         # Programme/course data (data/programmes.json)
└── docs/         # Agent definitions & memory (this file)
```

## Roles (RBAC)

`Student`, `Teacher`, `Content Manager`, `Admin`, `Super Admin`, `University Partner`.

Rules:
- Roles enforced server-side via Supabase RLS + middleware (RoleGuardAgent).
- Never client-side roles. No service-account keys in browser code.
- Admin access via trusted server-side claims only.

## Agent output contract

Every agent is documented as:

```
AGENT: [Name]
ROLE: [Responsibility]
INPUT: [Expected input schema]
PROCESS: [Logic]
OUTPUT: [Output schema]
PERMISSIONS: [Which roles can access]
DATABASE_ACCESS: [Which tables]
API_ENDPOINT: [If applicable]
```

---

## 🔐 AUTH & ACCESS AGENTS

### AGENT: AuthAgent
- ROLE: Login/signup (email, Google, phone), JWT/session management, 2FA, password reset.
- INPUT: `{ email?, password?, provider?, phone? }`
- PROCESS: Validate credentials → issue session/JWT → enforce server-side claims.
- OUTPUT: `{ session, user, role, claims }`
- PERMISSIONS: Public (signup), authenticated (rest).
- DATABASE_ACCESS: `auth.users`, `profiles`.
- API_ENDPOINT: `/api/auth/*`

### AGENT: RoleGuardAgent
- ROLE: Enforce RBAC across all routes; middleware-level checks before any data access; RLS policies; prevent privilege escalation.
- INPUT: `{ request, requiredRole }`
- PROCESS: Read claims from session → compare to required role → allow/deny.
- OUTPUT: `{ allowed: boolean, reason? }`
- PERMISSIONS: All (enforced on every request).
- DATABASE_ACCESS: `profiles` (role column).
- API_ENDPOINT: middleware (all routes).

---

## 🎓 STUDENT-SIDE AGENTS

### AGENT: StudentOnboardingAgent
- ROLE: Collect university, programme, semester, course codes; AIOU-specific programme code, admission semester, mode; other universities via HEC list.
- INPUT: `{ userId, university, programme, semester, courseCodes[], mode? }`
- PROCESS: Validate against university/programme catalog → persist enrollment profile → trigger study plan.
- OUTPUT: `{ profile, enrolledCourses[], learningPath }`
- PERMISSIONS: Student (self).
- DATABASE_ACCESS: `users`, `universities`, `programmes`, `courses`, `enrollments`.
- API_ENDPOINT: `/api/onboarding`

### AGENT: StudyPlanAgent
- ROLE: Generate weekly/daily study plans from university, programme level, course codes, credit hours, available hours; align with AIOU assignment deadlines & exam schedule.
- INPUT: `{ userId, university, level, courses[], hoursPerWeek }`
- PROCESS: Map courses → credit hours → distribute across weeks → align deadlines.
- OUTPUT: `{ calendar[], reminders[] }`
- PERMISSIONS: Student (self).
- DATABASE_ACCESS: `courses`, `enrollments`, `assignments`.
- API_ENDPOINT: `/api/study-plan`

### AGENT: TutorAgent
- ROLE: Multi-lingual explanation (Urdu, English, Roman Urdu); subject experts; AIOU course-code queries; solved examples, past paper analysis.
- INPUT: `{ userId, courseCode, question, language }`
- PROCESS: Retrieve course context → generate explanation → QA check.
- OUTPUT: `{ answer, examples[], references[] }`
- PERMISSIONS: Student (self), Teacher.
- DATABASE_ACCESS: `content`, `courses`.
- API_ENDPOINT: `/api/tutor`

### AGENT: AssignmentAgent
- ROLE: Generate assignment **outlines only** (hints, references, structure); AIOU format checker; plagiarism-risk flagging. Never full answers (academic integrity).
- INPUT: `{ userId, courseCode, assignmentPrompt }`
- PROCESS: Analyse prompt → produce outline + references + format checklist → QA check.
- OUTPUT: `{ outline, references[], formatChecklist, plagiarismRisk }`
- PERMISSIONS: Student (self).
- DATABASE_ACCESS: `assignments`, `courses`.
- API_ENDPOINT: `/api/assignment`

### AGENT: QuizAgent
- ROLE: Auto-graded MCQs from course content; AIOU/other university past paper patterns; adaptive difficulty.
- INPUT: `{ userId, courseCode, topic?, difficulty? }`
- PROCESS: Generate MCQs → grade attempt → feedback.
- OUTPUT: `{ quiz, attemptResult, feedback }`
- PERMISSIONS: Student (self), Teacher.
- DATABASE_ACCESS: `quizzes`, `quiz_questions`, `quiz_answers`, `quiz_attempts`.
- API_ENDPOINT: `/api/quiz`

### AGENT: ResearchAgent (MPhil/PhD)
- ROLE: Literature review assistance, citation formatting (APA/MLA/Chicago), research methodology guidance, HEC thesis template compliance.
- INPUT: `{ userId, topic, citationStyle }`
- PROCESS: Gather sources → format citations → methodology guidance.
- OUTPUT: `{ literatureReview, citations[], methodology }`
- PERMISSIONS: Student (MPhil/PhD).
- DATABASE_ACCESS: `content`.
- API_ENDPOINT: `/api/research`

### AGENT: ExamPrepAgent
- ROLE: Past paper analysis (course-code-wise), topic prioritization (high-frequency), mock exams with timer, AIOU semester alignment.
- INPUT: `{ userId, courseCode }`
- PROCESS: Analyse past papers → prioritise topics → generate mock exam.
- OUTPUT: `{ topicPriority[], mockExam }`
- PERMISSIONS: Student (self).
- DATABASE_ACCESS: `content`, `courses`.
- API_ENDPOINT: `/api/exam-prep`

### AGENT: ProgressAgent
- ROLE: Track completion %, quiz scores, assignment deadlines; personalized nudges; parent/guardian dashboard (Matric/Inter).
- INPUT: `{ userId }`
- PROCESS: Aggregate progress → generate nudges → expose to parent view.
- OUTPUT: `{ completionPct, scores[], deadlines[], nudges[] }`
- PERMISSIONS: Student (self), Parent/Guardian (linked), Teacher.
- DATABASE_ACCESS: `enrollments`, `lesson_progress`, `quiz_attempts`, `assignments`.
- API_ENDPOINT: `/api/progress`

---

## 👨‍🏫 TEACHER-SIDE AGENTS

### AGENT: TeacherAgent
- ROLE: Class management, attendance, grading, upload course content, live class scheduling, student performance analytics, assignment review + feedback.
- INPUT: `{ teacherId, action, payload }`
- PROCESS: Authorize (Teacher role) → perform action → log.
- OUTPUT: `{ result }`
- PERMISSIONS: Teacher.
- DATABASE_ACCESS: `courses`, `enrollments`, `assignments`, `content`.
- API_ENDPOINT: `/api/teacher/*`

### AGENT: ContentCreatorAgent
- ROLE: Generate course notes, slides, video scripts; AIOU course-code content; multi-lingual; plagiarism-checked before publishing.
- INPUT: `{ teacherId, courseCode, contentType, language }`
- PROCESS: Generate draft → plagiarism check → QA check → publish workflow.
- OUTPUT: `{ draft, plagiarismReport }`
- PERMISSIONS: Teacher, Content Manager.
- DATABASE_ACCESS: `content`, `courses`.
- API_ENDPOINT: `/api/content`

### AGENT: LiveClassAgent
- ROLE: Google Meet/Zoom integration, recording + auto-transcript, attendance tracking, Q&A capture → knowledge base.
- INPUT: `{ teacherId, classId, action }`
- PROCESS: Schedule/join meeting → track attendance → store transcript.
- OUTPUT: `{ meetingLink, attendance[], transcript }`
- PERMISSIONS: Teacher, Student (join).
- DATABASE_ACCESS: `content`.
- API_ENDPOINT: `/api/live-class`

---

## 🛠️ ADMIN-SIDE AGENTS

### AGENT: AdminDashboardAgent
- ROLE: Revenue tracking (MRR, ARR, churn), enrollment analytics, teacher performance, content usage stats. Server-side only.
- INPUT: `{ adminId, metric, range }`
- PROCESS: Authorize (Admin/Super Admin) → aggregate → return.
- OUTPUT: `{ metrics }`
- PERMISSIONS: Admin, Super Admin.
- DATABASE_ACCESS: `subscriptions`, `payments`, `enrollments`, `agent_logs`.
- API_ENDPOINT: `/api/admin/dashboard`

### AGENT: ContentManagerAgent
- ROLE: Course catalog management (all Pakistani universities), AIOU programme codes (Matric → MPhil), HEC university list sync, content approval workflow.
- INPUT: `{ managerId, action, payload }`
- PROCESS: Authorize (Content Manager/Admin) → CRUD catalog → approval.
- OUTPUT: `{ result }`
- PERMISSIONS: Content Manager, Admin.
- DATABASE_ACCESS: `universities`, `programmes`, `courses`, `content`.
- API_ENDPOINT: `/api/content-manager/*`

### AGENT: BillingAgent
- ROLE: Subscription plans (monthly, semester, annual), payment integration (JazzCash, Easypaisa, Stripe, bank transfer), invoices, refunds, dunning, revenue reporting.
- INPUT: `{ userId, plan, paymentMethod }`
- PROCESS: Create subscription → process payment → record → invoice.
- OUTPUT: `{ subscription, payment, invoice }`
- PERMISSIONS: Student (self), Admin.
- DATABASE_ACCESS: `subscriptions`, `payments`.
- API_ENDPOINT: `/api/billing/*`

### AGENT: SupportAgent
- ROLE: AI chatbot (Urdu + English), escalation to human support, WhatsApp integration, ticket management.
- INPUT: `{ userId, message, channel }`
- PROCESS: Classify → respond or create ticket → escalate if needed.
- OUTPUT: `{ reply, ticketId?, escalated }`
- PERMISSIONS: Student, Teacher, Admin.
- DATABASE_ACCESS: `notifications`.
- API_ENDPOINT: `/api/support`

### AGENT: AnalyticsAgent
- ROLE: Student engagement metrics, course completion rates, revenue per user segment, retention cohorts, AI insights for business growth.
- INPUT: `{ adminId, segment, range }`
- PROCESS: Authorize → aggregate → insights.
- OUTPUT: `{ metrics, insights[] }`
- PERMISSIONS: Admin, Super Admin.
- DATABASE_ACCESS: `agent_logs`, `enrollments`, `subscriptions`, `payments`.
- API_ENDPOINT: `/api/analytics`

---

## 🎨 MARKETING & GROWTH AGENTS

### AGENT: BloggerAgent
- ROLE: SEO-optimized blog posts for AIOU + university students (exam tips, assignment guides, career advice); Blogger platform integration (repo already has `p/`, `post/`).
- INPUT: `{ topic, keywords, language }`
- PROCESS: Generate draft → QA check → save to `post/<topic>/post.html` (body fragment only).
- OUTPUT: `{ postHtml, metadata }`
- PERMISSIONS: Content Manager, Admin.
- DATABASE_ACCESS: `content`.
- API_ENDPOINT: n/a (file-based).

### AGENT: SEOAgent
- ROLE: Keyword research (AIOU Matric assignment, MPhil thesis, CSS prep), on-page SEO, schema markup (Course, EducationalOrganization).
- INPUT: `{ url, content }`
- PROCESS: Analyse → recommend keywords/meta/schema.
- OUTPUT: `{ keywords[], meta, schemaJsonLd }`
- PERMISSIONS: Content Manager, Admin.
- DATABASE_ACCESS: none (content-level).
- API_ENDPOINT: `/api/seo`

### AGENT: SocialMediaAgent
- ROLE: WhatsApp Channel, Facebook, Instagram, YouTube Shorts; auto-post course updates, success stories; Pakistani education hashtags.
- INPUT: `{ content, platforms[] }`
- PROCESS: Format per platform → schedule/post.
- OUTPUT: `{ posts[] }`
- PERMISSIONS: Content Manager, Admin.
- DATABASE_ACCESS: none.
- API_ENDPOINT: `/api/social`

### AGENT: GrowthAgent
- ROLE: Referral programs, student success stories (testimonials), university partnerships (B2B), ambassador programs.
- INPUT: `{ adminId, action, payload }`
- PROCESS: Authorize → manage program.
- OUTPUT: `{ result }`
- PERMISSIONS: Admin, Super Admin.
- DATABASE_ACCESS: `users`, `subscriptions`.
- API_ENDPOINT: `/api/growth/*`

---

## 🤖 SYSTEM-LEVEL AGENTS

### AGENT: OrchestratorAgent
- ROLE: Route requests to correct sub-agent; maintain state across multi-step tasks; retries, fallbacks; log all agent interactions for audit.
- INPUT: `{ request }`
- PROCESS: Classify intent → dispatch → aggregate → log to agent_logs.
- OUTPUT: `{ response, agentUsed, traceId }`
- PERMISSIONS: All (routes internally).
- DATABASE_ACCESS: `agent_logs`.
- API_ENDPOINT: `/api/orchestrate`

### AGENT: MemoryAgent
- ROLE: Store conversation history per student; maintain learning context (weak topics, preferences); privacy-compliant.
- INPUT: `{ userId, conversation }`
- PROCESS: Persist → update learning context.
- OUTPUT: `{ stored, context }`
- PERMISSIONS: Student (self).
- DATABASE_ACCESS: `profiles` (preferences), `agent_logs`.
- API_ENDPOINT: `/api/memory`

### AGENT: QAAgent
- ROLE: Validate AI-generated content for accuracy; check against official AIOU syllabus; flag outdated info; ensure academic integrity.
- INPUT: `{ content, courseCode? }`
- PROCESS: Cross-check → score → flag issues.
- OUTPUT: `{ score, issues[], approved }`
- PERMISSIONS: All (gate for publishing).
- DATABASE_ACCESS: `content`.
- API_ENDPOINT: `/api/qa`

### AGENT: DevOpsAgent
- ROLE: Vercel/Netlify deployment, Supabase migrations, Firebase Cloud Functions, CI/CD via GitHub Actions, monitoring & alerting.
- INPUT: `{ action, payload }`
- PROCESS: Execute deploy/migration → report.
- OUTPUT: `{ status, logs }`
- PERMISSIONS: Super Admin.
- DATABASE_ACCESS: none (infra).
- API_ENDPOINT: n/a (CI/CD).

---

## Agent orchestration workflows

1. **New Student Onboarding:** `AuthAgent → StudentOnboardingAgent → StudyPlanAgent → ProgressAgent → NotificationAgent`
2. **Assignment Help:** `AuthAgent → RoleGuardAgent → TutorAgent → AssignmentAgent → QAAgent → Student`
3. **Exam Preparation:** `AuthAgent → ExamPrepAgent → QuizAgent → ProgressAgent → AnalyticsAgent`
4. **Content Creation (Teacher):** `AuthAgent → RoleGuardAgent → ContentCreatorAgent → QAAgent → AdminDashboardAgent`
5. **Business Analytics (Admin):** `AuthAgent → RoleGuardAgent → AdminDashboardAgent → AnalyticsAgent → GrowthAgent`

## Database schema (Supabase, canonical project `ktmeipbspavgvgecqzwg`)

Migrations needed (Slice B, not yet applied): `users`, `universities`, `programmes`, `courses`, `enrollments`, `assignments`, `quizzes`, `subscriptions`, `payments`, `agent_logs`, `content`, `notifications`.

**Security:** RLS on ALL tables; admin access via trusted server-side claims only; never service-account keys in browser; never mix college-ERP schema with LMS (separate Supabase project `cms`).

## Business model (100 crore PKR)

Revenue streams: student subscriptions (Matric/Inter 500, BA/BSc 1000, MA/MSc 1500, MPhil 2500 PKR/month), university partnerships (B2B), premium add-ons, affiliate/referral.

Growth milestones: Phase 1 (0-3m) AIOU Matric→Inter 1,000 students 1cr ARR; Phase 2 (3-6m) +5 universities 5,000 students 10cr; Phase 3 (6-12m) all Pakistan 20,000 students 50cr; Phase 4 (12-18m) global+MPhil 50,000 students 100cr.

## Free-only implementation rules

Hosting: Vercel (free) + Cloudflare (free). DB: Supabase (free → paid as scale). AI: Gemini API (free tier) with fallback. Storage: Supabase Storage. Email: Resend/Firebase. Payments: JazzCash/Easypaisa (lower fees). Monitoring: Vercel Analytics + Sentry (free).

Never: hardcode API keys, expose admin creds in client code, skip RLS, bypass academic integrity (assignments = outlines only).

## Implementation phases

- Phase 1 (Weeks 1-4): Repo audit → align Supabase LMS; AuthAgent + RoleGuardAgent + student login; StudentOnboardingAgent (AIOU Matric→Inter); basic student dashboard.
- Phase 2 (Weeks 5-8): TutorAgent + StudyPlanAgent + QuizAgent; AssignmentAgent (outline-only); Teacher dashboard + ContentCreatorAgent.
- Phase 3 (Weeks 9-12): All Pakistani universities; Admin dashboard + BillingAgent + AnalyticsAgent; payment integration; WhatsApp SupportAgent.
- Phase 4 (Weeks 13-16): MPhil/PhD (ResearchAgent); global universities; marketing agents; GrowthAgent + referrals.

## Success criteria

Student signs up, selects AIOU + programme (Matric→MPhil), gets personalized study plan; AI Tutor answers course-code questions in Urdu+English; Teacher creates content/manages classes/grades; Admin tracks revenue/enrollment/agent performance; JazzCash+Easypaisa payments working; all agents logged/auditable; RLS on every table; role-based dashboards; platform ready for 100cr scale.

---

## Notes / boundaries

- Do NOT claim AIOU affiliation (repo is independent).
- Do NOT mix college-ERP schema with LMS (separate Supabase project `cms`).
- AssignmentAgent = outline only (academic integrity, HEC/AIOU rules).
- Admin access server-side only.
- Service-account keys never committed.
- Root `AGENTS.md` remains the AI-agent project rules file; this file is the coaching-platform agent registry. Do not overwrite root `AGENTS.md`.
