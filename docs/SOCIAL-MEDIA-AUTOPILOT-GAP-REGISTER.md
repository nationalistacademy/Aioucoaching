# Social Media Autopilot — Gap Register

**Scope:** Non-YouTube social workflow only. YouTube is paused and excluded.  
**Implementation branch:** feat/social-media-autopilot  
**Safety mode:** Review-first; live publishing disabled.

## Verified findings (2026-12-31)
1. The repository previously documented Metricool Brand ID 8939050 as Nationalist Academy – AIOU Coaching. The connected Metricool settings currently resolve that ID to a different brand identity. Treat the ID as invalid for AIOU Coaching until the owner independently confirms the correct workspace and brand.
2. The prior inventory of Facebook, TikTok, Pinterest and Google Business Profile accounts is historical reference only. It is not evidence that those accounts are connected to the correct AIOU Coaching brand.
3. The feature branch contains provider-neutral policy/content/publishing gates, but no Metricool adapter or live publishing integration.
4. WhatsApp group/channel links are documented, but private group/channel ingestion and automated WhatsApp publishing are not available through the current workflow.
5. Official AIOU source verification, content safety tests and a fail-closed publishing gate have been added.

## Implementation status
| Area | Status | Boundary |
|---|---|---|
| Official source verification | Foundation added | HTTPS AIOU domain + checked date; community-only leads remain unverified |
| Content quality gates | Foundation added | Platform limits, originality, privacy and human approval |
| Publishing policy | Foundation added | Global switch off by default; no provider call |
| Persistent queue | Core implemented | Atomic JSON-file store for local/single-process persistent disk; no shared/serverless store adapter |
| Retry controls | Implemented | Bounded exponential backoff, attempt cap, terminal failure and manual retry |
| Emergency pause | Implemented | Persistent pause; queue starts paused; explicit authorization required to resume |
| Metricool account binding | Blocked | Correct AIOU brand identity must be confirmed first |
| Live scheduling/publishing | Disabled | No provider adapter, API calls or live posts |
| Analytics normalization | Foundation added | Missing metrics remain null |
| Weekly reports and recommendations | Pending | Requires real, authorized platform metrics |
| WhatsApp ingestion | Pending / unavailable | Do not claim private group access |
| Automated tests | 6 new queue tests passed locally | Existing 17-test suite was previously recorded as passing; no combined run claimed here |
| YouTube | Paused | Excluded from current scope |

## Queue design and limitations
- Queue jobs persist with stable idempotency keys, scheduled time, status, attempt count, next retry time and last error.
- Duplicate idempotency keys are not enqueued twice.
- Retry delay is bounded exponential backoff; automatic retries stop at the configured maximum.
- Failed/cancelled jobs can be manually retried; completed jobs cannot.
- Emergency pause persists and prevents due-job claims. New queue stores start paused.
- Claiming requires all of: queue not paused, global publishing enabled, Metricool brand identity verified, and target account confirmed connected.
- The queue does not call Metricool and cannot publish by itself.
- The JSON file adapter is not safe for multi-process/multi-instance deployments and is unsuitable for ephemeral Vercel serverless storage. A transactional shared-store adapter with atomic claim/lease semantics is required before staging or any production runtime.

## Release gates
- Confirm the exact AIOU Coaching Metricool workspace/brand and each connected network in that brand.
- Keep all credentials in provider secret storage, never in Git.
- Add a provider adapter only after account identity and API capabilities are confirmed.
- Implement and test a transactional shared-store adapter before a serverless or multi-worker deployment.
- Test queue idempotency, retry limits, cancellation and emergency pause before staging.
- Keep factual announcements blocked unless an official AIOU source and check date are recorded.
- Keep publishing disabled until staging dry-run, security review and a separate production approval.
- Do not merge or deploy this branch without owner review.

## Change log
- 2026-12-31: Added the first provider-neutral safety foundation and recorded the Metricool brand-identity blocker. Initial local test evidence: 17 passed, 0 failed.
- 2026-12-31: Added persistent queue core, bounded retry controls, manual retry, cancellation and emergency pause. New queue tests: 7 passed, 0 failed. No Metricool adapter, account changes, live publishing, scheduling, merge or deployment performed.

## Shared database queue checkpoint — 2026-12-31
- Added a server-only Supabase RPC adapter at `automation/social-media/supabase-queue.js`.
- Added adapter contract tests at `tests/social-media-autopilot/supabase-queue.test.js` (6 cases).
- Added a review-only PostgreSQL design at `docs/proposals/social-autopilot-queue-schema.sql`: private queue/control tables, default-paused control row, service-role-only RPCs, idempotency uniqueness, atomic `FOR UPDATE SKIP LOCKED` claims, five-minute leases, bounded retries and lease-token fencing.
- Added a rollback-only staging dry-run proposal at `docs/proposals/social-autopilot-queue-staging-dry-run.sql`. It makes no provider calls and rolls back all fixture/gate changes.
- Preserved existing `private` schema permissions; proposal deliberately does not revoke schema-level access from other application roles.
- Blocker: Supabase connector returned a permission-denied error when reading the intended project `ktmeipbspavgvgecqzwg` (project metadata, tables and migration history). Therefore no schema compatibility claim or database verification is made.
- Blocker: Supabase CLI is unavailable in this working environment. The SQL remains a proposal, not a generated migration and not applied to any database.
- Local focused Node verification of the queue core and Supabase adapter: 13 passed, 0 failed. This was a local test run, not a live database integration test.
- GitHub Actions did not report a run for the latest branch head; hosted CI is therefore unverified.
- Staging dry-run and concurrent multi-session claim test remain pending until an authorized disposable Supabase branch is available.
- Live publishing remains disabled. Metricool identity has not been verified; no production DB, deployment or live social account was changed.
