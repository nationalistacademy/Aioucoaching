# Social Media Autopilot — Gap Register

**Scope:** Non-YouTube social workflow only. YouTube is paused and excluded.  
**Implementation branch:** feat/social-media-autopilot  
**Safety mode:** Review-first; live publishing disabled.

## Verified findings (2026-12-31)
1. The repository previously documented Metricool Brand ID 8939050 as Nationalist Academy – AIOU Coaching. The connected Metricool settings currently resolve that ID to a different brand identity. Treat the ID as invalid for AIOU Coaching until the owner independently confirms the correct workspace and brand.
2. The prior inventory of Facebook, TikTok, Pinterest and Google Business Profile accounts is historical reference only. It is not evidence that those accounts are connected to the correct AIOU Coaching brand.
3. No current social publishing adapter, account-identity guard, content queue or analytics pipeline was found in the inspected feature branch.
4. WhatsApp group/channel links are documented, but private group/channel ingestion and automated WhatsApp publishing are not available through the current workflow.
5. Official AIOU source verification, content safety tests and a fail-closed publishing gate were missing.

## Implementation status
| Area | Status | Boundary |
|---|---|---|
| Official source verification | Foundation added | HTTPS AIOU domain + checked date; community-only leads remain unverified |
| Content quality gates | Foundation added | Platform limits, originality, privacy and human approval |
| Publishing policy | Foundation added | Global switch off by default; no provider call |
| Metricool account binding | Blocked | Correct AIOU brand identity must be confirmed first |
| Queue persistence and retries | Pending | Requires a reviewed storage design and provider contract |
| Live scheduling/publishing | Disabled | No API calls or live posts |
| Analytics normalization | Foundation added | Missing metrics remain null |
| Weekly reports and recommendations | Pending | Requires real, authorized platform metrics |
| WhatsApp ingestion | Pending / unavailable | Do not claim private group access |
| Automated tests | 17/17 passed locally | Node built-in test runner; hosted GitHub Actions result not yet visible in commit checks |
| YouTube | Paused | Excluded from current scope |

## Release gates
- Confirm the exact AIOU Coaching Metricool workspace/brand and each connected network in that brand.
- Keep all credentials in provider secret storage, never in Git.
- Add provider adapter only after account identity and API capabilities are confirmed.
- Test queue idempotency, retry limits, cancellation and emergency pause before staging.
- Keep factual announcements blocked unless an official AIOU source and check date are recorded.
- Keep publishing disabled until staging dry-run, security review and a separate production approval.
- Do not merge or deploy this branch without owner review.

## Change log
- 2026-12-31: Added the first provider-neutral safety foundation and recorded the Metricool brand-identity blocker. Local isolated Node test run: 17 passed, 0 failed. Vercel/Netlify checks shown on the draft PR are preview checks; no production deployment was performed. GitHub Actions test status is not yet confirmed. No publishing, scheduling or account changes performed.
