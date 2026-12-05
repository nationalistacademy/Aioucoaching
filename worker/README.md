# AIOU Coaching GLM Worker

This Worker uses Cloudflare Workers AI with `@cf/zai-org/glm-4.7-flash`.
It no longer accepts the legacy shared `X-Auth-Token`.

## Hybrid hosting architecture

- Blogger (`https://aioucoaching.blogspot.com`) is the public portal for content, announcements, SEO, and links to student services.
- Vercel (`https://aioun-coaching.vercel.app`) is the canonical LMS, sign-in, and authenticated AI-tools origin.
- Keep LMS sign-in and AI tools on the same Vercel origin so they share the same browser Supabase Auth session. Blogger should link students to the Vercel tools rather than embedding protected tools on Blogger.
- Cloudflare Worker remains the server-side AI endpoint; Supabase Auth validates user sessions.

The canonical Vercel origin is included in the PR-branch CORS allowlist. The existing Blogger and known preview origins remain for compatibility/testing. This source change does not deploy the Worker.

## Required bindings and variables

The checked-in Wrangler configuration provisions a SQLite-backed Durable Object named `RateLimiter`. Keep its migration declaration when deploying this Worker; requests fail closed with HTTP 503 if the binding is missing or unavailable.

The checked-in `wrangler.toml` configures the Workers AI binding and the public
Supabase project URL/publishable key. The publishable key is intentionally
public; it is not an authorization credential.

Before deploying, confirm the Cloudflare Worker has the Workers AI binding
enabled and that the configured Supabase project is the intended project.

## Client request

The caller must obtain the current Supabase Auth access token from the signed-in
user's session and send it as a Bearer token:

```http
POST /
Authorization: Bearer <SUPABASE_ACCESS_TOKEN>
Content-Type: application/json
Origin: https://aioun-coaching.vercel.app
```

```json
{
  "messages": [
    { "role": "system", "content": "You are AIOU Coaching AI." },
    { "role": "user", "content": "Assalam o Alaikum." }
  ],
  "max_tokens": 1200,
  "temperature": 0.7
}
```

Never put a Supabase secret/service-role key or a reusable Worker token in
Blogger HTML, JavaScript, localStorage, or a public repository.

## Free and Premium entitlement

1. The Worker validates the Bearer token against Supabase Auth's
   `/auth/v1/user` endpoint.
2. It reads `student_subscriptions` with the same user token, so the table's
   own-row RLS policy applies.
3. Missing subscription row, inactive plan, or expired plan means Free.
4. Premium is granted only for an active Premium row whose start time has
   arrived and whose expiry time has not passed.
5. If the entitlement service is unavailable, the Worker fails closed with
   HTTP 503 rather than granting Premium.

The `student_subscriptions` migration is source-controlled but has NOT been
applied to the production Supabase database. Until the table exists, users
receive Free entitlements. Do not apply that migration without owner approval.

## Existing client compatibility

Repository AI clients now share `js/ai-client.js`, which reads the current Supabase session and sends `Authorization: Bearer ...`. The AI Studio, Humanizer, Diagram Generator, Assignment Writer, and SEO Generator have been migrated on this branch. LMS pages pin the same Supabase JS SDK version, and the LMS auth page exposes its client instance for shared authenticated modules. The client only sends the token to the official Worker hostname. Deploy only after the PR is reviewed and the Worker URL, CORS origins, and LMS sign-in flow are verified end to end.

A legacy static token value was also found in `tools/generator.html`. Because
that file is in a public repository, treat the value as compromised if it was
ever active: rotate/revoke the corresponding legacy Cloudflare token. This PR
does not modify or deploy the old Worker, and does not rotate Cloudflare secrets.

## CORS and rate limiting

The explicit allowlist includes the Blogger public portal origin, standalone LMS origin `https://aioucoaching-lms.vercel.app`, legacy canonical Vercel origin `https://aioun-coaching.vercel.app`, and previously known Vercel preview origins. No wildcard origin is used. Keep authenticated AI requests on the canonical Vercel origin; Blogger pages should link to the LMS/tools rather than assume a Supabase session can be shared across origins.

Current rate limits are 10 requests/minute for Free and 30 requests/minute for
Premium. A Durable Object stores a fixed-window counter per authenticated user, shared
across Worker isolates. This is stronger than an in-memory counter, but it is
still an abuse-control layer rather than a billing guarantee. Monitor Workers AI
usage and account limits separately.

## Deployment and cost

No Cloudflare deployment is performed by this repository change. Workers AI
usage is subject to the account's current included allocation and pricing;
check Cloudflare billing/usage before enabling public traffic. GLM-4.7-Flash
is listed in Cloudflare's Workers AI model catalog.

## Manual verification checklist

- [ ] GET health endpoint returns the GLM model and `authRequired: true`.
- [ ] POST without Authorization returns 401.
- [ ] Invalid/expired Supabase token returns 401.
- [ ] Valid signed-in user with no subscription row gets Free.
- [ ] Expired Premium row gets Free.
- [ ] Active, unexpired Premium row gets Premium only for that user.
- [ ] Origin outside the allowlist receives 403.
- [ ] A valid request returns OpenAI-compatible `choices[0].message.content`.
- [ ] Existing clients are updated before Worker deployment.

## Pre-deployment QA checklist

Run these checks on the exact PR head before deployment:
- Open each migrated tool on the canonical Vercel origin and confirm the pinned Supabase SDK, project config, and shared client load.
- Sign in through the Vercel LMS and verify the session is available to each AI tool on that same origin; separate origins do not share browser sessions.
- Confirm Blogger links navigate students to the canonical Vercel LMS/tools instead of embedding protected AI tools on Blogger.
- Confirm AI Studio labels describe one official GLM connection and do not imply that shared tokens or multi-provider fan-out are supported.
- Signed out: submit an AI request and confirm the UI displays the sign-in guidance without making an unauthenticated inference request.
- Signed in: submit a short prompt and confirm the request reaches the Worker with a Supabase Bearer access token and returns the OpenAI-compatible `choices[0].message.content` shape.
- Confirm the browser request is sent only to `aioucoaching.learnmaloomat.workers.dev` and that no `X-Auth-Token` or static token is stored or transmitted.
- Verify the canonical Vercel origin and allowed Blogger origin pass CORS and an unlisted origin is rejected.
- Verify no subscription row, an expired subscription, and an active Premium subscription resolve to the intended Free/Premium limits.
- Check each tool's primary action, error state, and mobile layout; inspect the browser console and network panel.
- Do not consider CI or static syntax checks a substitute for authenticated end-to-end Worker testing.
- The public GET health response intentionally exposes only service/provider/model/auth-required metadata; it must not include Supabase URLs, keys, user data, or secrets.

## Free-tier local/mock staging workflow

Supabase development branches are unavailable on the current Free organization plan, and the organization has reached its two-project Free limit. A separate hosted staging Supabase project therefore has not been created. No production database, Cloudflare Worker, or Blogger deployment is changed by this workflow.

### Run isolated Worker staging tests locally

```bash
npm install
npm run test:staging-mock
```

This runs the Worker in an isolated Node VM with mocked Supabase Auth, mocked subscription REST responses, and mocked Workers AI. It covers missing/invalid sessions, Free/Premium/expired/future entitlements, fail-closed subscription outages, CORS, malformed input, token caps, response shape, and user-scoped subscription requests. It does not contact real Supabase or Cloudflare and does not prove live credentials, RLS, or model availability.

You can also run the suite directly with `npm run test:worker-auth`.

### Separate Cloudflare staging configuration template

`wrangler.staging.example.toml` is a non-deployable template for a future isolated staging Worker. When a separate staging Supabase project becomes available:

1. Copy `worker/wrangler.staging.example.toml` to `worker/wrangler.staging.toml`.
2. Replace the staging project URL and publishable key with values from the dedicated staging project only.
3. Set explicit staging app origins in `ALLOWED_ORIGINS`.
4. Confirm the template placeholders are gone and that no production project ref or production key is present.
5. Only then, after separate approval, deploy with `npx wrangler deploy --config worker/wrangler.staging.toml`.

The local `wrangler.staging.toml` and `worker/.dev.vars` are ignored by Git. Do not commit credentials. The checked-in example intentionally contains placeholders and must never be deployed as-is.

### Current boundary

- No hosted staging Supabase project exists yet; Free plan limits prevented its creation.
- No real Supabase login/RLS or live GLM inference test has been performed.
- No Cloudflare staging deployment, production deployment, migration application, PR merge, or Blogger publication has been performed.
