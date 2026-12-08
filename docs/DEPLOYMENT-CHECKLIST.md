# Deployment Checklist — AIOU Coaching

## Pre-flight (local)
- [ ] `scripts/preflight.sh` passes (no secrets, lint ok, migrations valid)
- [ ] `supabase db push` applies phases 1–4 without errors
- [ ] `uvicorn api.server:app` boots; `/health` returns `{status:"ok"}`
- [ ] `lms/` builds (`npm run build`), no console errors
- [ ] Browser QA passes on Chromium + Firefox + mobile

### Headless Chromium crashes on text inputs when no fonts exist
In a minimal container with no fonts or fontconfig, Playwright's Chromium **crashes its
renderer (`page.goto: Page crashed`) on any page containing a text-ish form control**
(`input[type=text]`, `textarea`, `button`, `select`). It is not a page or test bug: with
zero resolvable fonts, form-control text layout segfaults. Pages without form controls
still load, so the failure looks random.

Workaround when the fonts already exist somewhere on the box (e.g. extracted deps):
```bash
LD_LIBRARY_PATH=/path/to/deps/usr/lib/x86_64-linux-gnu \
FONTCONFIG_PATH=/path/to/deps/etc/fonts \
XDG_DATA_DIRS=/path/to/deps/usr/share \
npx playwright test tests/tool-exports.spec.js
```
CI (preferred): `npx playwright install --with-deps chromium` — installs fontconfig plus
DejaVu/Liberation/Noto fonts, so `tests/tool-exports.spec.js` (including the Urdu
guess-paper Word/PDF/JPG export test) runs without env overrides.

## Supabase — LMS project
- [ ] Project created (region: `ap-south-1` / Mumbai — closest to PK)
- [ ] Migration applied: `supabase db push`
- [ ] Seed run: universities + AIOU programmes + plans
- [ ] RLS verified: `select * from pg_policies where schemaname='public';`
- [ ] Auth providers: email ON, Google ON (optional), phone ON (optional)
- [ ] Email template customized (Urdu + English)
- [ ] Storage buckets: `voice-lectures` (public read), `assignment-uploads` (private)
- [ ] Backups enabled (daily, 7-day retention)

## Supabase — CMS project (separate)
- [ ] Second Supabase project created
- [ ] CMS migration applied
- [ ] **Never** shared with LMS project

## Vercel — 3 projects
### `aioucoaching-api` (FastAPI)
- [ ] Root: `ai-agents/`
- [ ] Runtime: Python 3.11
- [ ] Env vars set (server-side only): SUPABASE_*, GEMINI_API_KEY, JAZZCASH_*, EASYPAISA_*, BLOGGER_*, WHATSAPP_*
- [ ] `vercel.json` includes `/api/*` rewrite
- [ ] Health check: `GET /health` → 200

### `aioucoaching-lms` (React)
- [ ] Root: `lms/`
- [ ] Build: `npm run build`
- [ ] Env: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` (public)
- [ ] `VITE_AGENT_API_URL` → deployed API URL
- [ ] Domain: `aioucoaching.vercel.app`

### `aioucoaching-cms` (React/admin)
- [ ] Root: `cms/`
- [ ] Separate Supabase project env
- [ ] Protected by Vercel password + admin claim
- [ ] Domain: `admin.aioucoaching.pk` (optional)

## Firebase
- [ ] `firebase deploy --only functions:jazzcashCallback,functions:whatsappBot`
- [ ] Env: `firebase functions:config:set agent.api_url="..."`
- [ ] `AGENT_API_URL` points to deployed Vercel API
- [ ] Webhook URLs registered:
  - JazzCash → `https://<region>-<project>.cloudfunctions.net/jazzcashCallback`
  - WhatsApp → `https://<region>-<project>.cloudfunctions.net/whatsappBot`

## Domain + DNS
- [ ] Custom domain on Vercel (`aioucoaching.pk`)
- [ ] SSL auto (Vercel Let's Encrypt)
- [ ] Subdomain: `api.aioucoaching.pk` → Vercel API project
- [ ] WhatsApp webhook URL uses HTTPS
- [ ] Search Console verified
- [ ] Analytics: Vercel Speed Insights + GA4

## Payments
- [ ] JazzCash sandbox tested
- [ ] Easypaisa sandbox tested
- [ ] Live keys switched (after 10 test transactions)
- [ ] Refund flow tested (7-day policy)
- [ ] Invoice PDFs generated

## Security
- [ ] `docs/SECURITY-AUDIT.md` all green
- [ ] No `.env` in git history (`git log --all -- .env`)
- [ ] Service role key **never** in `VITE_*`
- [ ] RLS: all 28 tables enabled
- [ ] Admin check via `is_admin()` (not client)
- [ ] Rate limiting on `/api/agents/*` (Vercel edge config)

## PWA
- [ ] `manifest.webmanifest` linked in `index.html`
- [ ] Service worker registered
- [ ] Lighthouse PWA score ≥ 90
- [ ] Offline page works
- [ ] Auth routes **excluded** from cache (verified)

## Monitoring
- [ ] Vercel Analytics ON
- [ ] Sentry (or Vercel logs) for API errors
- [ ] Supabase logs reviewed (auth failures, slow queries)
- [ ] `agent_logs` table monitored for `status='error'` daily
- [ ] Uptime check: `healthchecks.io` free tier on `/health`

## Go-live (T-0)
- [ ] Announcement scheduled (WhatsApp Channel + Facebook)
- [ ] First 100 course items seeded (Matric + Inter)
- [ ] Support inbox monitored
- [ ] Rollback plan: `vercel rollback` + `supabase db reset` documented

## Post-launch (T+7)
- [ ] 100 signups target
- [ ] 20 paying students
- [ ] 5 partner demos booked
- [ ] NPS survey live