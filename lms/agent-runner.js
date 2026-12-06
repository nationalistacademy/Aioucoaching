// AgentRunner — records agent actions to public.agent_logs.
// RLS allows each user to insert/select their own rows (admins keep full
// access via agent_logs_admin_all), so no client-side admin gate is needed.
// Usage:
//   await window.AIOU_AGENT_RUNNER.run('Agent', 'action', async () => {...}, { userId, inputSummary });
//   await window.AIOU_AGENT_RUNNER.log({ agentName, action, userId, status, ... });
(function () {
  'use strict';

  if (!window.supabase || !window.AIOU_SUPABASE_URL || !window.AIOU_SUPABASE_PUBLISHABLE_KEY) {
    return;
  }

  let client = null;
  function getClient() {
    if (window.AIOU_SUPABASE) return window.AIOU_SUPABASE;
    if (!client) {
      client = window.supabase.createClient(window.AIOU_SUPABASE_URL, window.AIOU_SUPABASE_PUBLISHABLE_KEY, {
        auth: { autoRefreshToken: true, persistSession: true, detectSessionInUrl: true }
      });
      window.AIOU_SUPABASE = client;
    }
    return client;
  }

  async function log(entry) {
    entry = entry || {};
    if (!entry.userId) return; // RLS requires an owner; skip anonymous attempts.
    const supabase = getClient();
    try {
      await supabase.from('agent_logs').insert({
        user_id: entry.userId,
        agent_name: entry.agentName || 'unknown',
        action: entry.action || 'run',
        input_summary: entry.inputSummary || null,
        output_summary: entry.outputSummary || null,
        status: entry.status || 'success',
        error_message: entry.errorMessage || null,
        duration_ms: (typeof entry.durationMs === 'number') ? entry.durationMs : null
      });
    } catch (e) {
      console.warn('AgentRunner: log failed', e);
    }
  }

  async function run(agentName, action, fn, opts) {
    opts = opts || {};
    const start = Date.now();
    let status = 'success';
    let outputSummary = null;
    let errorMessage = null;
    let result = null;
    try {
      result = await fn();
      if (typeof result === 'string') outputSummary = result;
      else if (result && result.summary) outputSummary = String(result.summary);
    } catch (e) {
      status = 'error';
      errorMessage = (e && e.message) ? e.message : String(e);
      throw e;
    } finally {
      log({
        agentName: agentName,
        action: action,
        userId: opts.userId,
        status: status,
        inputSummary: opts.inputSummary || null,
        outputSummary: outputSummary,
        errorMessage: errorMessage,
        durationMs: Date.now() - start
      });
    }
    return result;
  }

  window.AIOU_AGENT_RUNNER = { run: run, log: log };
})();