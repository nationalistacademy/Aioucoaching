// AIOU Coaching AI Worker — Cloudflare Workers AI (GLM-4.7-Flash)
// Deploy from the worker/ folder. Configure the AI binding and AUTH_TOKEN secret.
//
// Required:
//   Workers AI binding: AI
//   Secret: AUTH_TOKEN (one token, or comma-separated tokens)
//
// No third-party model API key is required. The browser sends X-Auth-Token;
// the token is checked here and never used as a provider credential.

const MODEL_ID = '@cf/zai-org/glm-4.7-flash';

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS, GET',
  'Access-Control-Allow-Headers': 'Content-Type, X-Auth-Token',
  'Access-Control-Max-Age': '86400'
};

export default {
  async fetch(request, env) {
    if (request.method === 'OPTIONS') {
      return new Response(null, { headers: cors });
    }

    if (request.method === 'GET') {
      return json({
        ok: true,
        service: 'aioucoaching',
        provider: 'Cloudflare Workers AI',
        model: MODEL_ID,
        authRequired: true,
        tokens: countTokens(env),
        aiBinding: !!env.AI
      });
    }

    if (request.method !== 'POST') {
      return json({ error: 'Method not allowed. Use POST.' }, 405);
    }

    if (!env.AI || typeof env.AI.run !== 'function') {
      return json({ error: 'Workers AI binding missing. Configure the AI binding named AI.' }, 503);
    }

    if (!hasAuthTokens(env)) {
      return json({ error: 'AUTH_TOKEN secret missing. Set it in Cloudflare Worker secrets.' }, 503);
    }

    if (!authorized(request, env)) {
      return json({ error: 'Unauthorized — X-Auth-Token galat hai ya missing' }, 401);
    }

    const limit = rateLimited(request);
    if (limit.blocked) {
      return new Response(JSON.stringify({ error: 'Bohat zyada requests — ek minute baad try karein' }), {
        status: 429,
        headers: {
          ...cors,
          'Content-Type': 'application/json',
          'Cache-Control': 'no-store',
          'Retry-After': String(limit.retryAfter)
        }
      });
    }

    let body;
    try {
      body = await request.json();
    } catch {
      return json({ error: 'Invalid JSON body' }, 400);
    }

    if (!Array.isArray(body.messages) || body.messages.length === 0) {
      return json({ error: 'messages[] array is required' }, 400);
    }

    const payload = {
      messages: body.messages,
      max_completion_tokens: clamp(
        num(body.max_completion_tokens, num(body.max_tokens, 4000)),
        16,
        8192
      ),
      temperature: clamp(num(body.temperature, 0.7), 0, 2),
      stream: false
    };

    if (body.json === true) {
      payload.response_format = { type: 'json_object' };
    }
    if (Array.isArray(body.tools)) payload.tools = body.tools;
    if (body.tool_choice !== undefined) payload.tool_choice = body.tool_choice;

    try {
      const result = await env.AI.run(MODEL_ID, payload);
      if (result && Array.isArray(result.choices) && result.choices.length) {
        return json({ ...result, model: MODEL_ID });
      }

      const text = extractText(result);
      if (!text) {
        return json({ error: 'GLM ne khali ya unsupported response diya', model: MODEL_ID }, 502);
      }

      // Keep the OpenAI chat-completions shape expected by the existing tools.
      return json({
        id: 'glm-' + Date.now().toString(36),
        object: 'chat.completion',
        created: Math.floor(Date.now() / 1000),
        model: MODEL_ID,
        choices: [{
          index: 0,
          message: { role: 'assistant', content: text },
          finish_reason: 'stop'
        }],
        usage: result && result.usage ? result.usage : {}
      });
    } catch (error) {
      const message = error && error.message ? error.message : 'Unknown Workers AI error';
      return json({ error: 'Cloudflare Workers AI error: ' + message, model: MODEL_ID }, 502);
    }
  }
};

function extractText(result) {
  if (!result || typeof result !== 'object') return '';
  if (typeof result.response === 'string') return result.response.trim();
  if (typeof result.result === 'string') return result.result.trim();
  if (typeof result.text === 'string') return result.text.trim();
  return '';
}

const HITS = new Map();
const WINDOW_MS = 60000;
const MAX_PER_WINDOW = 40;

function rateLimited(request) {
  const ip = request.headers.get('CF-Connecting-IP') ||
    request.headers.get('X-Forwarded-For') || 'unknown';
  const now = Date.now();
  const entry = HITS.get(ip);

  if (!entry || now - entry.start > WINDOW_MS) {
    HITS.set(ip, { start: now, count: 1 });
    if (HITS.size > 5000) HITS.clear();
    return { blocked: false };
  }

  entry.count += 1;
  if (entry.count > MAX_PER_WINDOW) {
    return {
      blocked: true,
      retryAfter: Math.ceil((WINDOW_MS - (now - entry.start)) / 1000)
    };
  }
  return { blocked: false };
}

function configuredTokens(env) {
  return String(env.AUTH_TOKEN || '')
    .split(',')
    .map((token) => token.trim())
    .filter(Boolean);
}

function hasAuthTokens(env) {
  return configuredTokens(env).length > 0;
}

function authorized(request, env) {
  const sent = String(request.headers.get('X-Auth-Token') || '').trim();
  return !!sent && configuredTokens(env).includes(sent);
}

function countTokens(env) {
  return configuredTokens(env).length;
}

function num(value, fallback) {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function json(obj, status) {
  return new Response(JSON.stringify(obj), {
    status: status || 200,
    headers: {
      ...cors,
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store'
    }
  });
}
