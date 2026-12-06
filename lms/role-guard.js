// RoleGuardAgent — client-side UX guard only.
// Authoritative admin check is server-side via Supabase RLS (public.is_admin()).
// Never treat this as a security boundary; RLS is the enforcement.
(function () {
  'use strict';

  if (!window.supabase || !window.AIOU_SUPABASE_URL || !window.AIOU_SUPABASE_PUBLISHABLE_KEY) {
    // Config not loaded yet; caller must ensure supabase-config.js runs first.
    return;
  }

  // Prefer the shared client created by supabase-config.js; fall back to a
  // lazily-created one so this module still works if config runs later.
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

  // Cache the resolved user for the page lifetime to avoid repeated getUser
  // round-trips (role-guard, dashboard admin-link, etc.).
  let cachedUser = null;
  let userPromise = null;
  async function getSessionUser() {
    if (cachedUser) return cachedUser;
    if (userPromise) return userPromise;
    userPromise = (async () => {
      try {
        const supabase = getClient();
        const { data, error } = await supabase.auth.getUser();
        if (error || !data || !data.user) return null;
        cachedUser = data.user;
        window.AIOU_CURRENT_USER = cachedUser;
        return cachedUser;
      } catch (e) {
        return null;
      } finally {
        userPromise = null;
      }
    })();
    return userPromise;
  }

  // Cache admin status per user id for the page lifetime.
  const adminCache = new Map();
  async function isAdmin(user) {
    if (!user) user = await getSessionUser();
    if (!user) return false;
    if (adminCache.has(user.id)) return adminCache.get(user.id);
    let result = false;
    try {
      const supabase = getClient();
      const { data, error } = await supabase.rpc('is_admin');
      if (!error && typeof data === 'boolean') result = data;
      else {
        const role = user.app_metadata && user.app_metadata.role;
        result = role === 'admin' || role === 'teacher';
      }
    } catch (e) {
      const role = user.app_metadata && user.app_metadata.role;
      result = role === 'admin' || role === 'teacher';
    }
    adminCache.set(user.id, result);
    return result;
  }

  function logGuard(userId, inputSummary, outputSummary) {
    if (window.AIOU_AGENT_RUNNER) {
      window.AIOU_AGENT_RUNNER.log({ agentName: 'RoleGuardAgent', action: 'guardAdminPage', userId: userId, status: 'success', inputSummary: inputSummary, outputSummary: outputSummary });
    }
  }

  function revealAdminContent() {
    document.body.classList.add('guard-ok');
    const loading = document.getElementById('guardLoading');
    if (loading) loading.remove();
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
    revealAdminContent();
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