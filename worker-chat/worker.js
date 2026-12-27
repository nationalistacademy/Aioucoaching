const MODEL = '@cf/zai-org/glm-4.7-flash';
const LIMIT_PER_MINUTE = 10;
const SYSTEM = `You are the study assistant of AIOU Coaching, an independent service not affiliated with AIOU.
Reply briefly in the student's language (Roman Urdu, Urdu or English).
Explain concepts and guide planning; do not write assignments for submission.
Never invent dates, fees or results: tell the student to check the official AIOU website.
For human help: WhatsApp 03702388998.`;

// Shared rate limit: one Durable Object per IP keeps a durable per-minute counter.
// Every worker isolate uses the same object, so the limit is shared and survives restarts.
export class RateLimiter {
  constructor(state) {
    this.storage = state.storage;
  }

  async fetch() {
    const minute = Math.floor(Date.now() / 60000);
    const saved = await this.storage.get('window');
    const count = saved && saved.minute === minute ? saved.count + 1 : 1;
    await this.storage.put('window', { minute, count });
    return Response.json({ count });
  }
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin') || '';
    const allowed = String(env.ALLOWED_ORIGINS || '').split(',').includes(origin);
    const headers = { 'Access-Control-Allow-Origin': allowed ? origin : 'null', 'Access-Control-Allow-Headers': 'Content-Type', Vary: 'Origin' };
    const reply = (body, status = 200) => Response.json(body, { status, headers });
    if (!allowed) return reply({ error: 'Origin not allowed' }, 403);
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers });
    if (request.method !== 'POST') return reply({ error: 'POST only' }, 405);

    const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
    let count;
    try {
      if (!env.RATE_LIMITER) throw new Error('RATE_LIMITER binding missing');
      const stub = env.RATE_LIMITER.get(env.RATE_LIMITER.idFromName(ip));
      const limitRes = await stub.fetch('https://rate-limit/check', { method: 'POST' });
      if (!limitRes.ok) throw new Error('Rate limiter status ' + limitRes.status);
      count = (await limitRes.json()).count;
    } catch (e) {
      console.error(e);
      return reply({ error: 'Service abhi dastyab nahi.' }, 503);
    }
    if (count > LIMIT_PER_MINUTE) return reply({ error: 'Thori der baad try karein.' }, 429);

    try {
      const { messages } = await request.json();
      const history = (Array.isArray(messages) ? messages : []).slice(-6)
        .filter((m) => m && ['user', 'assistant'].includes(m.role) && typeof m.content === 'string')
        .map((m) => ({ role: m.role, content: m.content.slice(0, 1000) }));
      if (!history.length) return reply({ error: 'Sawal likhein.' }, 400);
      const out = await env.AI.run(MODEL, {
        messages: [{ role: 'system', content: SYSTEM }, ...history],
        max_tokens: 600,
        chat_template_kwargs: { enable_thinking: false }
      });
      const text = out.choices?.[0]?.message?.content || out.response;
      return text ? reply({ text }) : reply({ error: 'Jawab nahi mila.' }, 502);
    } catch (e) {
      console.error(e);
      return reply({ error: 'Service abhi dastyab nahi.' }, 502);
    }
  }
};
