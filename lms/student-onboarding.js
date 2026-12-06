// StudentOnboardingAgent — ensures a profiles row exists for the signed-in user.
// Server-side enforcement is via Supabase RLS (profiles_insert_own: auth.uid() = id).
// This is a client-side convenience; RLS is the authority.
(function () {
  'use strict';

  if (!window.supabase || !window.AIOU_SUPABASE_URL || !window.AIOU_SUPABASE_PUBLISHABLE_KEY) {
    return;
  }

  // Create the client lazily inside ensureProfile so it reads the persisted
  // session from localStorage (the module-level client is created before sign-in
  // and would otherwise hold a stale null session).
  async function ensureProfile(user) {
    if (!user || !user.id) return null;
    const supabase = window.supabase.createClient(window.AIOU_SUPABASE_URL, window.AIOU_SUPABASE_PUBLISHABLE_KEY, {
      auth: { autoRefreshToken: true, persistSession: true, detectSessionInUrl: true }
    });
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
        if (window.AIOU_AGENT_RUNNER) {
          window.AIOU_AGENT_RUNNER.log({ agentName: 'StudentOnboardingAgent', action: 'ensureProfile', userId: user.id, status: 'success', inputSummary: 'existing', outputSummary: 'found' });
        }
        return existing;
      }

      const fullName = (user.user_metadata && (user.user_metadata.full_name || user.user_metadata.name)) || '';
      const { data: created, error: insErr } = await supabase
        .from('profiles')
        .insert({ id: user.id, full_name: fullName })
        .select('id')
        .single();
      if (insErr) {
        // Race: another tab may have created it; re-check.
        if (insErr.code === '23505') {
          const { data: again } = await supabase.from('profiles').select('id').eq('id', user.id).maybeSingle();
          if (window.AIOU_AGENT_RUNNER) {
            window.AIOU_AGENT_RUNNER.log({ agentName: 'StudentOnboardingAgent', action: 'ensureProfile', userId: user.id, status: 'success', inputSummary: 'race', outputSummary: 'found-after-conflict' });
          }
          return again || null;
        }
        console.warn('StudentOnboarding: profile insert failed', insErr);
        if (window.AIOU_AGENT_RUNNER) {
          window.AIOU_AGENT_RUNNER.log({ agentName: 'StudentOnboardingAgent', action: 'ensureProfile', userId: user.id, status: 'error', inputSummary: 'insert', errorMessage: insErr.message, outputSummary: null });
        }
        return null;
      }
      if (window.AIOU_AGENT_RUNNER) {
        window.AIOU_AGENT_RUNNER.log({ agentName: 'StudentOnboardingAgent', action: 'ensureProfile', userId: user.id, status: 'success', inputSummary: 'insert', outputSummary: 'created' });
      }
      return created;
    } catch (e) {
      console.warn('StudentOnboarding: unexpected error', e);
      return null;
    }
  }

  window.AIOU_STUDENT_ONBOARDING = { ensureProfile };
})();
