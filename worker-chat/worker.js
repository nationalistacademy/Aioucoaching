const MODEL = '@cf/zai-org/glm-4.7-flash';
const SYSTEM = `You are the study assistant of AIOU Coaching, an independent service not affiliated with AIOU.
Reply briefly in the student's language (Roman Urdu, Urdu or English).
Explain concepts and guide planning; do not write assignments for submission.
Never invent dates, fees or results: tell the student to check the official AIOU website.
For human help: WhatsApp 03702388998.`;
const hits = new Map(); // best effort, per isolate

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
    const minute = Math.floor(Date.now() / 60000);
    const hit = hits.get(ip);
    const count = hit && hit.minute === minute ? hit.count + 1 : 1;
    if (hits.size > 5000) hits.clear();
    hits.set(ip, { minute, count });
    if (count > 10) return reply({ error: 'Thori der baad try karein.' }, 429);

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
