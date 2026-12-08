// StudentOnboardingAgent — ensures a profiles row exists for the signed-in user.
// Server-side enforcement is via Supabase RLS (profiles_insert_own: auth.uid() = id).
// This is a client-side convenience; RLS is the authority.
(function () {
  'use strict';

  if (!window.AIOU_SUPABASE_URL || !window.AIOU_SUPABASE_PUBLISHABLE_KEY || !window.AIOU_SUPABASE_READY) {
    return;
  }

  // Shared client from supabase-config.js (it owns the CDN fallback).
  let sharedClient = null;
  async function getClient() {
    if (window.AIOU_SUPABASE) return window.AIOU_SUPABASE;
    if (!sharedClient) sharedClient = await window.AIOU_SUPABASE_READY;
    return sharedClient;
  }

  function logResult(user, status, inputSummary, outputSummary, errorMessage) {
    if (window.AIOU_AGENT_RUNNER) {
      window.AIOU_AGENT_RUNNER.log({
        agentName: 'StudentOnboardingAgent',
        action: 'ensureProfile',
        userId: user.id,
        status: status,
        inputSummary: inputSummary,
        outputSummary: outputSummary || null,
        errorMessage: errorMessage || null
      });
    }
  }

  async function ensureProfile(user) {
    if (!user || !user.id) return null;
    const supabase = await getClient();
    try {
      const { data: existing, error: selErr } = await supabase
        .from('profiles')
        .select('id')
        .eq('id', user.id)
        .maybeSingle();
      if (selErr) {
        console.warn('StudentOnboarding: profile lookup failed', selErr);
        return null;
      }
      if (existing) {
        logResult(user, 'success', 'existing', 'found');
        return existing;
      }

      const fullName = (user.user_metadata && (user.user_metadata.full_name || user.user_metadata.name)) || '';
      // Imported students must change their temp password first, so their
      // profile keeps password_changed_at = NULL. Self-signup users chose
      // their own password, so mark it as already changed.
      const isImported = user.user_metadata && user.user_metadata.provisioned_by === 'automation/scripts/import-lms-students.js';
      const { data: created, error: insErr } = await supabase
        .from('profiles')
        .insert({
          id: user.id,
          full_name: fullName,
          password_changed_at: isImported ? null : new Date().toISOString()
        })
        .select('id')
        .single();
      if (insErr) {
        // Race: another tab may have created it; re-check.
        if (insErr.code === '23505') {
          const { data: again } = await supabase.from('profiles').select('id').eq('id', user.id).maybeSingle();
          logResult(user, 'success', 'race', 'found-after-conflict');
          return again || null;
        }
        console.warn('StudentOnboarding: profile insert failed', insErr);
        logResult(user, 'error', 'insert', null, insErr.message);
        return null;
      }
      logResult(user, 'success', 'insert', 'created');
      return created;
    } catch (e) {
      console.warn('StudentOnboarding: unexpected error', e);
      return null;
    }
  }

  window.AIOU_STUDENT_ONBOARDING = { ensureProfile };
})();