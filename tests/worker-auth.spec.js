const { test, expect } = require('@playwright/test');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const { webcrypto } = require('node:crypto');

const workerSource = fs.readFileSync(path.resolve(__dirname, '../worker/worker.js'), 'utf8')
  .replace(/^\s*export\s+default\s+/m, 'const worker = ')
  .replace(/^\s*export\s+class\s+/m, 'class ');

function createHarness({ authStatus = 200, subscriptionStatus = 200, rows = [], userId = 'student-test-1', rateAllowed = true } = {}) {
  const calls = [];
  const aiCalls = [];
  const context = {
    Response,
    Headers,
    TextDecoder,
    Uint8Array,
    URL,
    URLSearchParams,
    Request,
    Date,
    Map,
    Math,
    JSON,
    Number,
    String,
    Array,
    Object,
    RegExp,
    Error,
    crypto: webcrypto,
    fetch: async (url, init = {}) => {
      calls.push({ url: String(url), init });
      if (String(url).includes('/auth/v1/user')) {
        return Response.json(
          authStatus === 200 ? { id: userId } : { message: 'Invalid token' },
          { status: authStatus }
        );
      }
      if (String(url).includes('/rest/v1/student_subscriptions')) {
        return Response.json(
          subscriptionStatus === 200
            ? rows
            : subscriptionStatus === 404
              ? { message: 'table not found', code: 'PGRST205' }
              : { message: 'Supabase unavailable' },
          { status: subscriptionStatus }
        );
      }
      throw new Error('Unexpected outbound request: ' + url);
    }
  };
  vm.runInNewContext(workerSource + '\n;globalThis.__worker = worker; globalThis.__RateLimiter = RateLimiter;', context, {
    filename: 'worker.js',
    timeout: 1000
  });
  const worker = context.__worker;
  const RateLimiter = context.__RateLimiter;
  const env = {
    AI: {
      run: async (model, input) => {
        aiCalls.push({ model, input });
        return { response: 'Test AI response' };
      }
    },
    SUPABASE_URL: 'https://project.test.supabase.co',
    SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_test_only',
    ALLOWED_ORIGINS: 'https://aioucoaching.blogspot.com,https://aioucoaching-lms.vercel.app,https://aioun-coaching.vercel.app',
    RATE_LIMITER: {
      idFromName: (name) => name,
      get: () => ({
        fetch: async () => Response.json(rateAllowed
          ? { allowed: true }
          : { allowed: false, retryAfter: 17 })
      })
    }
  };
  return { worker, env, calls, aiCalls, RateLimiter };
}

function postRequest({ token, origin = 'https://aioucoaching.blogspot.com', body = { messages: [{ role: 'user', content: 'Hello' }] } } = {}) {
  const headers = new Headers({ 'Content-Type': 'application/json' });
  if (token) headers.set('Authorization', 'Bearer ' + token);
  if (origin) headers.set('Origin', origin);
  return new Request('https://aioucoaching.learnmaloomat.workers.dev/', {
    method: 'POST',
    headers,
    body: JSON.stringify(body)
  });
}

test.describe('Cloudflare AI Worker authentication and entitlements', () => {
  test('returns a minimal public health response without exposing configuration', async () => {
    const h = createHarness();
    const response = await h.worker.fetch(new Request('https://worker.test/', { method: 'GET' }), h.env);
    const body = await response.json();
    expect(response.status).toBe(200);
    expect(body).toMatchObject({
      ok: true,
      service: 'aioucoaching',
      provider: 'Cloudflare Workers AI',
      model: '@cf/zai-org/glm-4.7-flash',
      authRequired: true
    });
    expect(JSON.stringify(body)).not.toContain('SUPABASE');
    expect(h.calls).toHaveLength(0);
    expect(h.aiCalls).toHaveLength(0);
  });

  test('rejects unsupported HTTP methods without contacting Supabase or AI', async () => {
    const h = createHarness();
    const response = await h.worker.fetch(new Request('https://worker.test/', { method: 'PUT' }), h.env);
    expect(response.status).toBe(405);
    expect((await response.json()).error).toContain('Use POST');
    expect(h.calls).toHaveLength(0);
    expect(h.aiCalls).toHaveLength(0);
  });
  test('rejects requests without a Supabase bearer token before contacting Supabase or AI', async () => {
    const h = createHarness();
    const response = await h.worker.fetch(postRequest(), h.env);
    expect(response.status).toBe(401);
    expect((await response.json()).error).toContain('token missing');
    expect(h.calls).toHaveLength(0);
    expect(h.aiCalls).toHaveLength(0);
  });

  test('rejects an invalid or expired Supabase token', async () => {
    const h = createHarness({ authStatus: 401 });
    const response = await h.worker.fetch(postRequest({ token: 'invalid-test-token' }), h.env);
    expect(response.status).toBe(401);
    expect((await response.json()).error).toContain('Invalid or expired');
    expect(h.calls).toHaveLength(1);
    expect(h.aiCalls).toHaveLength(0);
  });

  test('defaults to Free when the subscription migration/table is not available', async () => {
    const h = createHarness({ subscriptionStatus: 404 });
    const response = await h.worker.fetch(postRequest({ token: 'valid-test-token' }), h.env);
    const body = await response.json();
    expect(response.status).toBe(200);
    expect(body.plan).toBe('free');
    expect(body.limits.maxTokens).toBe(1200);
    expect(h.aiCalls).toHaveLength(1);
    expect(h.calls[1].init.headers.Authorization).toBe('Bearer valid-test-token');
    expect(h.calls[1].url).toContain('user_id=eq.student-test-1');
  });

  test('grants Premium limits only for a currently active Premium subscription', async () => {
    const h = createHarness({
      rows: [{
        plan: 'premium',
        status: 'active',
        starts_at: '2026-01-01T00:00:00.000Z',
        expires_at: '2099-01-01T00:00:00.000Z'
      }]
    });
    const response = await h.worker.fetch(postRequest({
      token: 'valid-premium-test-token',
      body: { messages: [{ role: 'user', content: 'Premium test' }], max_tokens: 4096 }
    }), h.env);
    const body = await response.json();
    expect(response.status).toBe(200);
    expect(body.plan).toBe('premium');
    expect(body.limits.maxTokens).toBe(4096);
    expect(h.aiCalls[0].input.max_tokens).toBe(4096);
  });

  test('downgrades an expired Premium subscription to Free', async () => {
    const h = createHarness({
      rows: [{
        plan: 'premium',
        status: 'active',
        starts_at: '2026-01-01T00:00:00.000Z',
        expires_at: '2026-01-02T00:00:00.000Z'
      }]
    });
    const response = await h.worker.fetch(postRequest({
      token: 'valid-expired-test-token',
      body: { messages: [{ role: 'user', content: 'Expired plan test' }], max_tokens: 4096 }
    }), h.env);
    const body = await response.json();
    expect(response.status).toBe(200);
    expect(body.plan).toBe('free');
    expect(body.limits.maxTokens).toBe(1200);
    expect(h.aiCalls[0].input.max_tokens).toBe(1200);
  });

  test('allows the current standalone LMS origin and its CORS preflight', async () => {
    const h = createHarness();
    const preflight = await h.worker.fetch(new Request('https://worker.test/', {
      method: 'OPTIONS',
      headers: {
        Origin: 'https://aioucoaching-lms.vercel.app',
        'Access-Control-Request-Method': 'POST',
        'Access-Control-Request-Headers': 'authorization,content-type'
      }
    }), h.env);
    expect(preflight.status).toBe(204);
    expect(preflight.headers.get('Access-Control-Allow-Origin')).toBe('https://aioucoaching-lms.vercel.app');

    const response = await h.worker.fetch(postRequest({
      token: 'valid-lms-session-token',
      origin: 'https://aioucoaching-lms.vercel.app'
    }), h.env);
    expect(response.status).toBe(200);
    expect(response.headers.get('Access-Control-Allow-Origin')).toBe('https://aioucoaching-lms.vercel.app');
  });

  test('rejects oversized request bodies before JSON parsing or AI inference', async () => {
    const h = createHarness();
    const body = JSON.stringify({ messages: [{ role: 'user', content: 'x'.repeat(140 * 1024) }] });
    const response = await h.worker.fetch(new Request('https://worker.test/', {
      method: 'POST',
      headers: {
        Origin: 'https://aioucoaching.blogspot.com',
        Authorization: 'Bearer valid-test-token',
        'Content-Type': 'application/json'
      },
      body
    }), h.env);
    expect(response.status).toBe(413);
    expect((await response.json()).error).toContain('too large');
    expect(h.aiCalls).toHaveLength(0);
  });

  test('Durable Object persists and enforces a fixed-window quota', async () => {
    const h = createHarness();
    const values = new Map();
    const state = {
      storage: {
        transaction: async (callback) => callback({
          get: async (key) => values.get(key),
          put: async (key, value) => values.set(key, value)
        })
      }
    };
    const limiter = new h.RateLimiter(state);
    const check = () => limiter.fetch(new Request('https://rate-limiter.internal/check', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ limit: 2 })
    }));
    expect((await (await check()).json()).allowed).toBe(true);
    expect((await (await check()).json()).allowed).toBe(true);
    const blocked = await check();
    const result = await blocked.json();
    expect(result.allowed).toBe(false);
    expect(result.retryAfter).toBeGreaterThan(0);
    expect(values.get('window').count).toBe(2);
  });

  test('enforces the shared Durable Object request limit', async () => {
    const h = createHarness({ rateAllowed: false });
    const response = await h.worker.fetch(postRequest({ token: 'valid-rate-limit-token' }), h.env);
    expect(response.status).toBe(429);
    expect(response.headers.get('Retry-After')).toBe('17');
    expect(h.aiCalls).toHaveLength(0);
  });

  test('fails closed if the Durable Object limiter is unavailable', async () => {
    const h = createHarness();
    delete h.env.RATE_LIMITER;
    const response = await h.worker.fetch(postRequest({ token: 'valid-no-limiter-token' }), h.env);
    expect(response.status).toBe(503);
    expect(h.aiCalls).toHaveLength(0);
  });

  test('rejects an origin outside the explicit allowlist', async () => {
    const h = createHarness();
    const response = await h.worker.fetch(postRequest({
      token: 'valid-test-token',
      origin: 'https://untrusted.example'
    }), h.env);
    expect(response.status).toBe(403);
    expect(h.calls).toHaveLength(0);
    expect(h.aiCalls).toHaveLength(0);
  });

  test('answers allowed CORS preflight and rejects untrusted preflight', async () => {
    const h = createHarness();
    const allowed = await h.worker.fetch(new Request('https://worker.test/', {
      method: 'OPTIONS',
      headers: { Origin: 'https://aioucoaching.blogspot.com' }
    }), h.env);
    expect(allowed.status).toBe(204);
    expect(allowed.headers.get('Access-Control-Allow-Origin')).toBe('https://aioucoaching.blogspot.com');

    const denied = await h.worker.fetch(new Request('https://worker.test/', {
      method: 'OPTIONS',
      headers: { Origin: 'https://untrusted.example' }
    }), h.env);
    expect(denied.status).toBe(403);
  });

  test('rejects malformed chat payloads after authenticating the caller', async () => {
    const h = createHarness();
    const response = await h.worker.fetch(postRequest({
      token: 'valid-test-token',
      body: { messages: [{ role: 'system', content: '' }] }
    }), h.env);
    expect(response.status).toBe(400);
    expect(h.aiCalls).toHaveLength(0);
  });

  test('fails closed when the subscription service is unavailable', async () => {
    const h = createHarness({ subscriptionStatus: 503 });
    const response = await h.worker.fetch(postRequest({ token: 'valid-test-token' }), h.env);
    expect(response.status).toBe(503);
    expect((await response.json()).error).toContain('Subscription service temporarily unavailable');
    expect(h.aiCalls).toHaveLength(0);
  });

  test('does not grant Premium before the subscription start time', async () => {
    const h = createHarness({
      rows: [{
        plan: 'premium',
        status: 'active',
        starts_at: '2099-01-01T00:00:00.000Z',
        expires_at: '2099-02-01T00:00:00.000Z'
      }]
    });
    const response = await h.worker.fetch(postRequest({
      token: 'valid-future-premium-test-token',
      body: { messages: [{ role: 'user', content: 'Future plan test' }], max_tokens: 4096 }
    }), h.env);
    const body = await response.json();
    expect(response.status).toBe(200);
    expect(body.plan).toBe('free');
    expect(body.limits.maxTokens).toBe(1200);
    expect(h.aiCalls[0].input.max_tokens).toBe(1200);
  });

  test("caps a Free user requested token limit at the Free maximum", async () => {
    const h = createHarness();
    const response = await h.worker.fetch(postRequest({
      token: 'valid-free-test-token',
      body: { messages: [{ role: 'user', content: 'Free token cap test' }], max_tokens: 4096 }
    }), h.env);
    const body = await response.json();
    expect(response.status).toBe(200);
    expect(body.plan).toBe('free');
    expect(body.limits.maxTokens).toBe(1200);
    expect(h.aiCalls[0].input.max_tokens).toBe(1200);
  });

  test('returns the expected OpenAI-compatible response and never echoes the bearer token', async () => {
    const h = createHarness();
    const response = await h.worker.fetch(postRequest({ token: 'secret-test-bearer-value' }), h.env);
    const raw = await response.text();
    const body = JSON.parse(raw);
    expect(response.status).toBe(200);
    expect(body.choices[0].message).toEqual({ role: 'assistant', content: 'Test AI response' });
    expect(raw).not.toContain('secret-test-bearer-value');
    expect(h.calls[0].init.headers.Authorization).toBe('Bearer secret-test-bearer-value');
    expect(h.calls[1].init.headers.Authorization).toBe('Bearer secret-test-bearer-value');
  });

  test('uses a user-scoped subscription query and never requests a service-role credential', async () => {
    const h = createHarness({ userId: 'student-isolation-42' });
    await h.worker.fetch(postRequest({ token: 'user-scoped-test-token' }), h.env);
    const subscriptionCall = h.calls[1];
    expect(subscriptionCall.url).toContain('user_id=eq.student-isolation-42');
    expect(subscriptionCall.init.headers.Authorization).toBe('Bearer user-scoped-test-token');
    expect(subscriptionCall.init.headers.apikey).toBe('sb_publishable_test_only');
    expect(subscriptionCall.init.headers.Authorization).not.toContain('service_role');
  });


  test('allows authenticated requests from the legacy canonical Vercel origin', async () => {
    const h = createHarness();
    const response = await h.worker.fetch(postRequest({
      token: 'valid-vercel-session-token',
      origin: 'https://aioun-coaching.vercel.app'
    }), h.env);
    expect(response.status).toBe(200);
    expect(response.headers.get('Access-Control-Allow-Origin')).toBe('https://aioun-coaching.vercel.app');
    expect(h.calls).toHaveLength(2);
    expect(h.aiCalls).toHaveLength(1);
  });

});
