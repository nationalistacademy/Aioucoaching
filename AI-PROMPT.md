# AI Handoff Prompt — AIOU Coaching

## Read order
1. `AGENTS.md` — 30 agents, safety rules
2. `docs/DEPLOYMENT-CHECKLIST.md` — go-live steps
3. `docs/SECURITY-AUDIT.md` — non-negotiables
4. `supabase/migrations/2026120*.sql` — schema
5. `ai-agents/orchestrator.py` + `agents/` — agent code

## Environment (server-side only)
```
SUPABASE_URL=
SUPABASE_ANON_KEY= (public)
SUPABASE_SERVICE_ROLE_KEY= (secret)
SUPABASE_JWT_SECRET= (secret)
GEMINI_API_KEY= (secret)
JAZZCASH_SECRET= (secret)
JAZZCASH_CHECKOUT_URL=
EASYPAISA_SECRET= (secret)
EASYPAISA_CHECKOUT_URL=
BLOGGER_BLOG_ID=
BLOGGER_OAUTH_TOKEN= (secret)
WHATSAPP_TOKEN= (secret)
WHATSAPP_PHONE_ID=
WA_VERIFY_TOKEN= (secret)
AGENT_API_URL=
```

## Current status
- Phase 1–4 shipped: 30 agents, 28 tables, FastAPI backend, React LMS, Firebase functions, PWA.
- Deployment target: Vercel (lms + cms + api), Supabase (2 projects), Firebase (functions + hosting).

## Non-negotiables
- RLS on every table
- Admin server-side only
- Outline-only assignments
- No secrets in repo
- Free-tier first

## Immediate next tasks
1. Run `scripts/preflight.sh`
2. Deploy `api/` → Vercel
3. Deploy `lms/` → Vercel
4. Connect Stripe→JazzCash sandbox
5. Seed first 100 AIOU Matric/Inter courses