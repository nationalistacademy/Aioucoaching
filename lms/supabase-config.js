// Public Supabase configuration for AIOU Coaching LMS.
// Never put service_role or secret keys in this file.
window.AIOU_SUPABASE_URL = 'https://ktmeipbspavgvgecqzwg.supabase.co';
window.AIOU_SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_00dzPH2n-GoZmD-Z-A0QCg_jwZprO7D';
window.AIOU_SUPABASE_ERROR = null;

// This file is the only place that talks to the Supabase SDK.
//
// Why it is written this way:
//  - The CDN's UMD bundle declares a top-level `var supabase`. A page script that
//    also declares `supabase` is rejected with "Identifier 'supabase' has already
//    been declared", which silently kills the whole page. Pages therefore never
//    create clients; they await window.AIOU_SUPABASE_READY.
//  - If the CDN global ever disappears or is renamed, we fall back to the ES
//    module build, so a CDN change costs one extra request instead of a dead page.
//  - A load-time watchdog reports loudly when a page's own script never ran
//    (SyntaxError, blocked script, missing file) instead of leaving the page
//    stuck on "Loading…" with nothing in the UI and no clue in the console.
(function () {
  'use strict';

  var ES_MODULE_URL = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.0/+esm';
  var CLIENT_OPTIONS = {
    auth: { autoRefreshToken: true, persistSession: true, detectSessionInUrl: true }
  };

  function sdkFromGlobal() {
    var globalSdk = window.supabase;
    return globalSdk && typeof globalSdk.createClient === 'function' ? globalSdk : null;
  }

  async function sdkFromModule() {
    var mod = await import(ES_MODULE_URL);
    return mod && typeof mod.createClient === 'function' ? { createClient: mod.createClient } : null;
  }

  async function createSharedClient() {
    var sdk = sdkFromGlobal() || await sdkFromModule();
    if (!sdk) throw new Error('Supabase SDK could not be loaded from the CDN or its ES module build.');
    // Exposed so other modules (e.g. the CMS announcements feed) can reuse it
    // instead of depending on the CDN global existing.
    window.AIOU_SUPABASE_SDK = sdk;
    if (!window.AIOU_SUPABASE) {
      window.AIOU_SUPABASE = sdk.createClient(
        window.AIOU_SUPABASE_URL,
        window.AIOU_SUPABASE_PUBLISHABLE_KEY,
        CLIENT_OPTIONS
      );
    }
    return window.AIOU_SUPABASE;
  }

  function showBanner(message) {
    if (document.getElementById('aiouBootBanner')) return;
    var banner = document.createElement('div');
    banner.id = 'aiouBootBanner';
    banner.setAttribute('role', 'alert');
    banner.textContent = message;
    banner.style.cssText = 'position:fixed;left:0;right:0;bottom:0;z-index:2147483647;' +
      'background:#b91c1c;color:#fff;font:600 14px/1.5 Inter,system-ui,sans-serif;' +
      'padding:12px 16px;text-align:center;box-shadow:0 -4px 18px rgba(0,0,0,.25)';
    (document.body || document.documentElement).appendChild(banner);
  }

  window.AIOU_SHOW_BANNER = showBanner;

  // Resolves to the shared client, or null when the SDK is unavailable (the
  // banner and AIOU_SUPABASE_ERROR then explain why, and pages show their own
  // "login service load nahi hui" message instead of hanging).
  window.AIOU_SUPABASE_READY = createSharedClient().catch(function (error) {
    window.AIOU_SUPABASE_ERROR = error;
    console.error('AIOU: Supabase client could not be created.', error);
    showBanner('LMS ka login service load nahi hua. Internet check karke page refresh karein.');
    return null;
  });

  // Load-time check: every page sets window.AIOU_PAGE_READY = true at the end of
  // its own script. If that flag is still missing a few seconds after the page
  // loads, the page script was rejected or never executed.
  function watchdog() {
    window.setTimeout(function () {
      if (window.AIOU_PAGE_READY) return;
      console.error(
        'AIOU: the script for ' + window.location.pathname + ' did not run. ' +
        'Look for a SyntaxError or a blocked script in the console; the page cannot work until that is fixed.'
      );
      showBanner('Is page ka script start nahi hua — page adhoora hai. Refresh karein; masla rahe to console error check karein.');
    }, 4000);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', watchdog, { once: true });
  } else {
    watchdog();
  }
})();
