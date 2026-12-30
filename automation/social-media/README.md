# AIOU Coaching Social Media Autopilot

This directory contains a provider-neutral, fail-closed foundation for the non-YouTube social workflow.

## Current scope
- Research/source verification for AIOU-related factual claims.
- Platform content quality gates for Facebook, TikTok, Pinterest and Google Business Profile.
- A disabled-by-default publication gate with account/brand identity checks and idempotency keys.
- A persistent queue core with retry controls, manual retry, cancellation and emergency pause.
- Null-safe analytics normalization.

YouTube is deliberately excluded from this implementation slice and remains paused.

## Queue behaviour
- `PersistentSocialQueue` stores scheduled jobs, idempotency keys, attempts, retry times and pause state through an injected read/write store.
- `FileQueueStore` is an atomic JSON-file adapter for local development or a single process on a genuinely persistent disk.
- New stores start paused. Resuming requires an explicit authorization flag.
- Claims are refused while paused or unless the global publishing flag, brand identity and target account checks are all true.
- Retry delay uses bounded exponential backoff; jobs stop after the configured attempt limit and can be manually retried.
- Processing claims have expiring leases so abandoned jobs can return to the queue after a worker restart; the retry cap still applies.
- Emergency pause blocks new claims; it cannot cancel a provider request already in flight. Any future adapter must re-check the pause immediately before its provider call.
- The queue has no Metricool/provider adapter and never sends posts itself.

**Production storage limitation:** the JSON file adapter is not suitable for ephemeral serverless filesystems, multiple concurrent instances or horizontally scaled workers. Before staging on Vercel or another serverless host, implement and test a transactional shared-store adapter (for example, the existing approved database layer) with atomic claim/lease semantics. Do not point the file adapter at a deployment's temporary filesystem.

## Safety boundaries
- Community/WhatsApp messages are research leads, never official verification.
- Factual content needs a dated HTTPS source on an AIOU-owned domain.
- Conflicting, expired, unverified or personal-data-containing content is blocked.
- Human approval and originality confirmation are required.
- Publishing remains disabled unless SOCIAL_AUTOPILOT_PUBLISHING_ENABLED=true is explicitly configured and the request confirms the exact brand identity, connected account, verified source and human approval.
- This code does not connect to Metricool or publish/schedule posts.
- Do not configure the Metricool adapter until the correct AIOU Coaching brand is independently confirmed in the provider dashboard. The previously recorded brand identifier did not match the expected project identity during the 2026-12-31 audit.
- No credentials, student data, private WhatsApp content or access tokens belong in this repository.

## Tests
Run without installing dependencies:
```sh
node --test tests/social-media-autopilot/*.test.js
```
The tests use Node.js built-in test runner and do not call external services.
