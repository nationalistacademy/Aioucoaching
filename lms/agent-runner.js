// AgentRunner — lightweight client-side runner that records agent actions to
// public.agent_logs (admin-only via RLS). Non-admin users silently no-op.
// Usage:
//   await window.AIOU_AGENT_RUNNER.run('StudentOnboardingAgent', 'ensureProfile', async () => {...}, { userId, inputSummary });
//   await window.AIOU_AGENT_RUNNER.log({ agentName, action, userId, status, ... });
(function () {
  'use strict';

  if (!window.supabase || !window.AIOU_SUPABASE_URL || !window.AIOU_SUPABASE_PUBLISHABLE_KEY) {
    return;
  }

  function getClient() {
    return window.supabase.createClient(window.AIOU_SUPABASE_URL, window.AIOU_SUPABASE_PUBLISHABLE_KEY, {
      auth: { autoRefreshToken: true, persistSession: true, detectSessionInUrl: true }
    });
  }

  async function isAdmin(supabase) {
    try {
      const { data, error } = await supabase.rpc('is_admin');
      if (!error && typeof data === 'boolean') return data;
    } catch (e) {
      // fall through
    }
    return false;
  }

  async function log(entry) {
    entry = entry || {};
    const supabase = getClient();
    try {
      if (!(await isAdmin(supabase))) return;
      await supabase.from('agent_logs').insert({
        user_id: entry.userId || null,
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
      if (typeof result === 'string') {
        outputSummary = result;
      } else if (result && typeof result === 'object' && result.summary) {
        outputSummary = String(result.summary);
      }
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
