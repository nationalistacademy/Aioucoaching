// AIOU Coaching AI — Cloudflare Workers AI (GLM-4.7-Flash)
// Browser clients authenticate with a Supabase access token.
// Never put a shared Worker token, Supabase secret key, or service-role key in Blogger.
//
// Required Cloudflare binding: AI (Workers AI)
// Public configuration: SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, ALLOWED_ORIGINS
//
// IMPORTANT: student_subscriptions is queried with the user's JWT and its own-row
// RLS policy. If the migration has not been applied yet, every user stays Free.

const MODEL = '@cf/zai-org/glm-4.7-flash';
const DEFAULT_ALLOWED_ORIGINS = ['https://aioucoaching.blogspot.com'];
const FREE_REQUESTS_PER_MINUTE = 10;
const PREMIUM_REQUESTS_PER_MINUTE = 30;
const MAX_MESSAGES = 40;
const MAX_INPUT_CHARS = 24_000;
const MAX_BODY_BYTES = 128 * 1024;

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin');
    const allowedOrigins = getAllowedOrigins(env);
    const originAllowed = !origin || allowedOrigins.has(origin);

    if (request.method === 'OPTIONS') {
      if (!originAllowed) return new Response(null, { status: 403 });
      return new Response(null, { status: 204, headers: corsHeaders(origin) });
    }

    if (!originAllowed) return json({ error: 'Origin not allowed' }, 403, origin);

    if (request.method === 'GET') {
      return json({
        ok: true,
        service: 'aioucoaching',
        provider: 'Cloudflare Workers AI',
        model: MODEL,
        authRequired: true
      }, 200, origin);
    }

    if (request.method !== 'POST') {
      return json({ error: 'Method not allowed. Use POST.' }, 405, origin);
    }

    if (!env.AI || typeof env.AI.run !== 'function') {
      return json({ error: 'Workers AI binding is not configured' }, 503, origin);
    }

    if (!env.SUPABASE_URL || !env.SUPABASE_PUBLISHABLE_KEY) {
      return json({ error: 'Supabase public configuration is missing' }, 503, origin);
    }

    const accessToken = readBearerToken(request);
    if (!accessToken) {
      return json({ error: 'Sign in required. Supabase access token missing.' }, 401, origin);
    }

    // Validate the token against Supabase Auth; do not trust decoded JWT claims alone.
    const authResult = await verifySupabaseUser(env, accessToken);
    if (!authResult.ok) {
      return json({ error: authResult.error }, authResult.status, origin);
    }

    // Read entitlement through the user's own RLS-scoped session.
    // Missing migration/table means Free, never Premium.
    const entitlement = await getEntitlement(env, accessToken, authResult.user.id);
    if (!entitlement.ok) {
      return json({ error: 'Subscription service temporarily unavailable. Please try again.' }, 503, origin);
    }

    const plan = entitlement.plan;
    const rate = await enforceRateLimit(env, request, authResult.user.id, plan);
    if (rate.unavailable) {
      return json({ error: 'Rate limit service temporarily unavailable. Please try again.' }, 503, origin);
    }
    if (!rate.allowed) {
      return json(
        { error: 'Request limit reached. Please wait and try again.', plan, retryAfter: rate.retryAfter },
        429,
        origin,
        { 'Retry-After': String(rate.retryAfter) }
      );
    }

    const parsedBody = await readBoundedJson(request);
    if (!parsedBody.ok) {
      return json({ error: parsedBody.error }, parsedBody.status, origin);
    }
    const body = parsedBody.value;

    const validation = validateMessages(body && body.messages);
    if (!validation.ok) return json({ error: validation.error }, 400, origin);

    const maxTokens = clampInteger(
      body.max_tokens,
      plan === 'premium' ? 4096 : 1200,
      64,
      plan === 'premium' ? 4096 : 1200
    );
    const temperature = clampNumber(body.temperature, 0.7, 0, 1.5);

    try {
      const output = await env.AI.run(MODEL, {
        messages: validation.messages,
        max_tokens: maxTokens,
        temperature
      });

      const content = extractResponseText(output);
      if (!content) {
        return json({ error: 'AI model returned an empty response' }, 502, origin);
      }

      // OpenAI-compatible shape keeps existing chat clients easy to migrate.
      return json({
        id: 'aiou-' + crypto.randomUUID(),
        object: 'chat.completion',
        created: Math.floor(Date.now() / 1000),
        model: MODEL,
        choices: [{
          index: 0,
          message: { role: 'assistant', content },
          finish_reason: 'stop'
        }],
        usage: null,
        plan,
        limits: {
          requestsPerMinute: plan === 'premium' ? PREMIUM_REQUESTS_PER_MINUTE : FREE_REQUESTS_PER_MINUTE,
          maxTokens
        }
      }, 200, origin);
    } catch (error) {
      // Avoid returning provider internals or user prompts in error responses.
      return json({ error: 'AI service error. Please try again shortly.' }, 502, origin);
    }
  }
};

function getAllowedOrigins(env) {
  const configured = String(env.ALLOWED_ORIGINS || '')
    .split(',')
    .map((value) => value.trim())
    .filter(Boolean);
  return new Set([...DEFAULT_ALLOWED_ORIGINS, ...configured]);
}

function corsHeaders(origin) {
  const headers = {
    'Access-Control-Allow-Methods': 'POST, OPTIONS, GET',
    'Access-Control-Allow-Headers': 'Authorization, Content-Type',
    'Access-Control-Max-Age': '86400',
    'Vary': 'Origin'
  };
  if (origin) headers['Access-Control-Allow-Origin'] = origin;
  return headers;
}

function json(payload, status = 200, origin = null, extraHeaders = {}) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      ...corsHeaders(origin),
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...extraHeaders
    }
  });
}

function readBearerToken(request) {
  const header = request.headers.get('Authorization') || '';
  const match = header.match(/^Bearer\s+(.+)$/i);
  return match ? match[1].trim() : '';
}

async function verifySupabaseUser(env, accessToken) {
  const base = String(env.SUPABASE_URL).replace(/\/+$/, '');
  try {
    const response = await fetch(base + '/auth/v1/user', {
      method: 'GET',
      headers: {
        apikey: env.SUPABASE_PUBLISHABLE_KEY,
        Authorization: 'Bearer ' + accessToken
      }
    });

    if (!response.ok) {
      return {
        ok: false,
        status: response.status === 429 || response.status >= 500 ? 503 : 401,
        error: response.status === 429 || response.status >= 500
          ? 'Authentication service temporarily unavailable'
          : 'Invalid or expired session. Please sign in again.'
      };
    }

    const user = await response.json();
    if (!user || typeof user.id !== 'string' || !user.id) {
      return { ok: false, status: 401, error: 'Invalid Supabase user session' };
    }
    return { ok: true, user };
  } catch {
    return { ok: false, status: 503, error: 'Authentication service temporarily unavailable' };
  }
}

async function getEntitlement(env, accessToken, userId) {
  const base = String(env.SUPABASE_URL).replace(/\/+$/, '');
  const params = new URLSearchParams({
    select: 'plan,status,starts_at,expires_at',
    user_id: 'eq.' + userId,
    status: 'eq.active',
    limit: '1'
  });

  try {
    const response = await fetch(base + '/rest/v1/student_subscriptions?' + params.toString(), {
      method: 'GET',
      headers: {
        apikey: env.SUPABASE_PUBLISHABLE_KEY,
        Authorization: 'Bearer ' + accessToken,
        Accept: 'application/json'
      }
    });

    if (!response.ok) {
      const detail = await response.clone().text();
      // Migration/table not yet applied: safe default is Free. Do not fail open to Premium.
      if (response.status === 404 || /PGRST205|42P01|student_subscriptions/i.test(detail)) {
        return { ok: true, plan: 'free', source: 'migration-not-applied' };
      }
      return { ok: false };
    }

    const rows = await response.json();
    if (!Array.isArray(rows) || rows.length === 0) return { ok: true, plan: 'free' };

    const row = rows[0];
    const now = Date.now();
    const startsAt = row.starts_at ? Date.parse(row.starts_at) : 0;
    const expiresAt = row.expires_at ? Date.parse(row.expires_at) : null;
    const activeNow = row.status === 'active' &&
      Number.isFinite(startsAt) && startsAt <= now &&
      (expiresAt === null || (Number.isFinite(expiresAt) && expiresAt > now));

    return {
      ok: true,
      plan: activeNow && row.plan === 'premium' ? 'premium' : 'free'
    };
  } catch {
    return { ok: false };
  }
}

function validateMessages(messages) {
  if (!Array.isArray(messages) || messages.length === 0 || messages.length > MAX_MESSAGES) {
    return { ok: false, error: 'messages must be a non-empty array with no more than 40 items' };
  }

  let totalChars = 0;
  const safeMessages = [];
  for (const item of messages) {
    if (!item || !['system', 'user', 'assistant'].includes(item.role) ||
        typeof item.content !== 'string' || !item.content.trim()) {
      return { ok: false, error: 'Each message needs a valid role and non-empty text content' };
    }
    totalChars += item.content.length;
    if (totalChars > MAX_INPUT_CHARS) {
      return { ok: false, error: 'Conversation is too long. Please shorten the messages.' };
    }
    safeMessages.push({ role: item.role, content: item.content });
  }
  return { ok: true, messages: safeMessages };
}

function extractResponseText(output) {
  if (typeof output === 'string') return output.trim();
  if (output && Array.isArray(output.choices)) {
    const message = output.choices[0] && output.choices[0].message;
    if (message && typeof message.content === 'string') return message.content.trim();
  }
  if (output && typeof output.response === 'string') return output.response.trim();
  if (output && typeof output.result?.response === 'string') return output.result.response.trim();
  if (output && typeof output.output_text === 'string') return output.output_text.trim();
  return '';
}

async function enforceRateLimit(env, request, userId, plan) {
  if (!env.RATE_LIMITER || typeof env.RATE_LIMITER.idFromName !== 'function') {
    return { unavailable: true };
  }
  const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
  const key = userId + ':' + ip;
  const id = env.RATE_LIMITER.idFromName(key);
  const stub = env.RATE_LIMITER.get(id);
  const limit = plan === 'premium' ? PREMIUM_REQUESTS_PER_MINUTE : FREE_REQUESTS_PER_MINUTE;
  try {
    const response = await stub.fetch('https://rate-limiter.internal/check', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ limit })
    });
    if (!response.ok) return { unavailable: true };
    const result = await response.json();
    return result && typeof result.allowed === 'boolean'
      ? result
      : { unavailable: true };
  } catch {
    return { unavailable: true };
  }
}

async function readBoundedJson(request) {
  const declaredLength = Number(request.headers.get('Content-Length'));
  if (Number.isFinite(declaredLength) && declaredLength > MAX_BODY_BYTES) {
    return { ok: false, status: 413, error: 'Request body is too large' };
  }
  if (!request.body) return { ok: false, status: 400, error: 'Invalid JSON body' };

  const reader = request.body.getReader();
  const chunks = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > MAX_BODY_BYTES) {
        await reader.cancel();
        return { ok: false, status: 413, error: 'Request body is too large' };
      }
      chunks.push(value);
    }
    const bytes = new Uint8Array(total);
    let offset = 0;
    for (const chunk of chunks) {
      bytes.set(chunk, offset);
      offset += chunk.byteLength;
    }
    const decoded = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    return { ok: true, value: JSON.parse(decoded) };
  } catch {
    return { ok: false, status: 400, error: 'Invalid JSON body' };
  } finally {
    reader.releaseLock();
  }
}

// Durable Object storage gives each user/IP pair a shared, persistent fixed-window
// counter across Worker isolates. The namespace is provisioned by wrangler.toml.
export class RateLimiter {
  constructor(state) {
    this.state = state;
  }

  async fetch(request) {
    if (request.method !== 'POST') return new Response('Method not allowed', { status: 405 });
    let payload;
    try {
      payload = await request.json();
    } catch {
      return Response.json({ error: 'Invalid limiter request' }, { status: 400 });
    }
    const limit = Math.max(1, Math.min(100, Math.floor(Number(payload.limit) || FREE_REQUESTS_PER_MINUTE)));
    const now = Date.now();
    const result = await this.state.storage.transaction(async (txn) => {
      const current = await txn.get('window');
      if (!current || now - current.start >= 60_000) {
        const next = { start: now, count: 1 };
        await txn.put('window', next);
        return { allowed: true };
      }
      if (current.count >= limit) {
        return {
          allowed: false,
          retryAfter: Math.max(1, Math.ceil((60_000 - (now - current.start)) / 1000))
        };
      }
      current.count += 1;
      await txn.put('window', current);
      return { allowed: true };
    });
    return Response.json(result, { headers: { 'Cache-Control': 'no-store' } });
  }
}

function clampInteger(value, fallback, min, max) {
  const number = Number(value);
  if (!Number.isFinite(number)) return fallback;
  return Math.min(max, Math.max(min, Math.floor(number)));
}

function clampNumber(value, fallback, min, max) {
  const number = Number(value);
  if (!Number.isFinite(number)) return fallback;
  return Math.min(max, Math.max(min, number));
}
