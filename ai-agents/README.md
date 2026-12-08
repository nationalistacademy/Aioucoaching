# AIOU Coaching — Multi-Agent Framework (Phases 1-3)

## Overview
Multi-agent system for AIOU Coaching across three phases:

**Phase 1**: Auth, Roles, Onboarding — users, RBAC, university/programme/course management, audit logging
**Phase 2** (from earlier): Live classes, research guidance, WhatsApp support, analytics, referrals, SEO
**Phase 3**: LiveClassAgent, ResearchAgent, SupportAgent, AnalyticsAgent, GrowthAgent, SEOAgent, BloggerAgent, NotificationAgent

All agents extend `BaseAgent` and must implement `process(ctx, payload)`:
- `AgentContext` carries: `user_id`, `role`, `jwt`, `request_id`
- `AgentResult` envelope: `{ok, data, error, agent, duration_ms, request_id}`
- Every agent call logs to `public.agent_logs` table (actor, action, input, output, status)
- RBAC via `RoleGuardAgent.REQUIRED` dict — action → allowed roles mapping

## Agent Inventory (Phases 1-3)

### Phase 1 Agents
- **AuthAgent** (signup, login, bootstrap_profile) — `allowed_roles: anonymous, student, teacher, admin, super_admin`
- **RoleGuardAgent** (RBAC enforcement) — REQUIRED dict maps actions → allowed roles
- **StudentOnboardingAgent** (university + programme selection + 4-week study plan) — `allowed_roles: student, admin, super_admin`
- **Orchestrator** (single entrypoint routing intent → agent + injecting auth context)

### Phase 2 Agents
- **LiveClassAgent** — schedule/join/live classes, attendance tracking, transcript summarisation
- **ResearchAgent** — thesis guidance, lit review outlines, citation formatting (APA/MLA/Chicago), methodology suggestions
- **SupportAgent** — AI chatbot for WhatsApp/web, FAQ-based replies, auto-escalation to human support
- **AnalyticsAgent** — 30-day business overview, cohort tracking, top courses by attempts
- **GrowthAgent** — referral codes, conversion tracking, ambassador leaderboard
- **SEOAgent** — keyword research + meta title/description generation
- **NotificationAgent** — in-app + WhatsApp + email notifications, read/unread tracking

### Phase 3 Agents
- **BloggerAgent** — generates Blogger-ready HTML posts (Urdu+English), publishes via OAuth
- **SEOAgent** — keyword research + on-page SEO suggestions (keywords + meta)

## Setup

### Python
```bash
cd ai-agents
python -m venv .venv && source .venv/bin/activate
pip install supabase python-dotenv httpx
export SUPABASE_URL=https://YOUR_PROJECT.supabase.co
export SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
export GEMINI_API_KEY=your_gemini_key
```

### Test the orchestrator
```bash
python -c "
from orchestrator import get_service_client, Orchestrator
from agents.base_agent import AgentContext
db = get_service_client()
o = Orchestrator(db)
# Live class schedule
print(o.dispatch('live_class.schedule', AgentContext(role='teacher', user_id='teacher-1'), {
    'course_id': 'course-1', 'title': 'Lecture 1', 'scheduled_at': '2026-12-15T14:00:00Z', 'meeting_url': 'zoom.us/123'
}))
# Support reply
print(o.dispatch('support.reply', AgentContext(role='student', user_id='student-1'), {
    'message': 'How do I reset my password?', 'language': 'ur'
}))
# Analytics overview
print(o.dispatch('analytics.overview', AgentContext(role='admin'), {}))
"
```

### Run the FastAPI server
```bash
cd ai-agents
export SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=...
export SUPABASE_JWT_SECRET=...
export GEMINI_API_KEY=...
uvicorn api.server:app --host 0.0.0.0 --port 8001 --reload
```

### LMS Frontend
```bash
cd lms
cp .env.local.example .env.local
npm install
npm run dev
```

## Security Checklist (matches repo rules)
- [x] Service role key server-only (`SUPABASE_SERVICE_ROLE_KEY`)
- [x] RBAC enforced server-side — no client-side role assignment
- [x] `is_admin()` server function — never trust client role claim
- [x] JWT verified server-side (`api/auth_middleware.py`)
- [x] agent_logs audit on every agent call
- [x] `.env.local` ignored in git
- [x] Gemini: free-tier models only (`gemini-2.0-flash`, `gemini-1.5-flash`)
- [x] Blogger tokens in env only, never in repo
- [x] WhatsApp: stubbed in sandbox; wire with Meta Cloud API later

## Gemini Free-Tier Guardrails
Only these model IDs are accepted: `gemini-2.0-flash`, `gemini-1.5-flash`, `gemini-1.5-flash-lite`
Any other model name (including paid) will be rejected with `ValueError`.
Actual free quota, regional availability and rate limits are controlled by Google.

## Next (Phase 4 preview)
- University partnership agent (B2B licensing)
- Parent/guardian dashboard (Matric/Inter)
- Mobile app (React Native / PWA upgrade)
- VoiceAgent (Urdu TTS for lectures)
- AssessmentAgent (auto-graded outline feedback)
- 24/7 WhatsApp bot (Cloud API full rollout)

## File Map
- `ai-agents/agents/` — all agent Python modules
- `ai-agents/gemini_client.py` — text/JSON generation wrapper
- `ai-agents/orchestrator.py` — single dispatch entrypoint
- `ai-agents/api/` — FastAPI server + auth middleware + routes
- `ai-agents/requirements.txt` — deps: fastapi, uvicorn, pyjwt, httpx, supabase, python-dotenv
- `ai-agents/README.md` — this file