// RoleGuardAgent — client-side UX guard only.
// Authoritative admin check is server-side via Supabase RLS (public.is_admin()).
// Never treat this as a security boundary; RLS is the enforcement.
// The Supabase client is created lazily so it reads the persisted session from
// localStorage (a module-level client would cache a stale null session).
(function () {
  'use strict';

  if (!window.supabase || !window.AIOU_SUPABASE_URL || !window.AIOU_SUPABASE_PUBLISHABLE_KEY) {
    // Config not loaded yet; caller must ensure supabase-config.js runs first.
    return;
  }

  let client = null;
  function getClient() {
    if (!client) {
      client = window.supabase.createClient(window.AIOU_SUPABASE_URL, window.AIOU_SUPABASE_PUBLISHABLE_KEY, {
        auth: { autoRefreshToken: true, persistSession: true, detectSessionInUrl: true }
      });
    }
    return client;
  }

  async function getSessionUser() {
    try {
      const supabase = getClient();
      const { data, error } = await supabase.auth.getUser();
      if (error || !data || !data.user) return null;
      return data.user;
    } catch (e) {
      return null;
    }
  }

  // Authoritative check via the server-side is_admin() RPC (RLS function).
  // Falls back to JWT app_metadata.role if the RPC is unavailable.
  async function isAdmin(user) {
    if (!user) user = await getSessionUser();
    if (!user) return false;
    try {
      const supabase = getClient();
      const { data, error } = await supabase.rpc('is_admin');
      if (!error && typeof data === 'boolean') return data;
    } catch (e) {
      // fall through
    }
    const role = user.app_metadata && user.app_metadata.role;
    return role === 'admin' || role === 'teacher';
  }

  function logGuard(userId, inputSummary, outputSummary) {
    if (window.AIOU_AGENT_RUNNER) {
      window.AIOU_AGENT_RUNNER.log({ agentName: 'RoleGuardAgent', action: 'guardAdminPage', userId: userId, status: 'success', inputSummary: inputSummary, outputSummary: outputSummary });
    }
  }

  async function guardAdminPage() {
    const user = await getSessionUser();
    if (!user) {
      window.location.replace('./signin-signup.html');
      return null;
    }
    const admin = await isAdmin(user);
    if (!admin) {
      logGuard(user.id, 'non-admin', 'redirect:dashboard');
      window.location.replace('./dashboard.html');
      return null;
    }
    logGuard(user.id, 'admin', 'allow');
    return user;
  }

  window.AIOU_ROLE_GUARD = {
    getUser: getSessionUser,
    isAdmin: isAdmin,
    requireAdmin: guardAdminPage
  };

  // Auto-guard pages marked with data-requires-role="admin" on <body>.
  function autoGuard() {
    const required = document.body && document.body.getAttribute('data-requires-role');
    if (required === 'admin') {
      guardAdminPage();
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', autoGuard, { once: true });
  } else {
    autoGuard();
  }
})();
