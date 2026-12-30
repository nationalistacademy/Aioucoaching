# AIOU Coaching Social Media Autopilot

This directory contains a provider-neutral, fail-closed foundation for the non-YouTube social workflow.

## Current scope
- Research/source verification for AIOU-related factual claims.
- Platform content quality gates for Facebook, TikTok, Pinterest and Google Business Profile.
- A disabled-by-default publication gate with account/brand identity checks and idempotency keys.
- Null-safe analytics normalization.

YouTube is deliberately excluded from this implementation slice and remains paused.

## Safety boundaries
- Community/WhatsApp messages are research leads, never official verification.
- Factual content needs a dated HTTPS source on an AIOU-owned domain.
- Conflicting, expired, unverified or personal-data-containing content is blocked.
- Human approval and originality confirmation are required.
- Publishing remains disabled unless SOCIAL_AUTOPILOT_PUBLISHING_ENABLED=true is explicitly configured and the request confirms the exact brand identity, connected account, verified source and human approval.
- This code does not connect to Metricool or publish/schedule posts.
- Do not configure the Metricool adapter until the correct AIOU Coaching brand is independently confirmed in the provider dashboard. The currently recorded brand identifier did not match the expected project identity during the 2026-12-31 audit.
- No credentials, student data, private WhatsApp content or access tokens belong in this repository.

## Tests
Run without installing dependencies:
```sh
node --test tests/social-media-autopilot/*.test.js
```
The tests use Node.js built-in test runner and do not call external services.
