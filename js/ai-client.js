/* AIOU Coaching — authenticated Cloudflare AI client.
 * Uses the Supabase session belonging to the current site origin.
 * Never accepts or stores shared Worker tokens.
 */
(function (w) {
  'use strict';

  var WORKER_URL = 'https://aioucoaching.learnmaloomat.workers.dev/';
  var TRUSTED_WORKER_HOST = 'aioucoaching.learnmaloomat.workers.dev';
  var clientPromise = null;

  function getClient() {
    if (w.aiouSupabase && w.aiouSupabase.auth) return Promise.resolve(w.aiouSupabase);
    if (!w.supabase || typeof w.supabase.createClient !== 'function' ||
        !w.AIOU_SUPABASE_URL || !w.AIOU_SUPABASE_PUBLISHABLE_KEY) {
      return Promise.reject(new Error('Supabase login service load nahi hui. Page refresh karein.'));
    }
    if (!clientPromise) {
      try {
        var client = w.supabase.createClient(
          w.AIOU_SUPABASE_URL,
          w.AIOU_SUPABASE_PUBLISHABLE_KEY,
          { auth: { autoRefreshToken: true, persistSession: true, detectSessionInUrl: true } }
        );
        w.aiouSupabase = client;
        clientPromise = Promise.resolve(client);
      } catch (error) {
        clientPromise = Promise.reject(error);
      }
    }
    return clientPromise;
  }

  async function accessToken() {
    var client = await getClient();
    var result = await client.auth.getSession();
    if (result.error) throw new Error('Supabase session read nahi ho saki: ' + result.error.message);
    var session = result.data && result.data.session;
    if (!session || !session.access_token) {
      throw new Error('AI use karne ke liye AIOU Coaching LMS mein isi browser/origin par sign in karein.');
    }
    return session.access_token;
  }

  async function authenticatedFetch(url, init) {
    var parsed;
    try { parsed = new URL(url, w.location.href); }
    catch (_) { throw new Error('AI Worker URL valid nahi hai.'); }
    if (parsed.protocol !== 'https:' || parsed.hostname !== TRUSTED_WORKER_HOST) {
      throw new Error('Security ke liye sirf official AIOU Coaching AI Worker allowed hai.');
    }

    var token = await accessToken();
    var options = Object.assign({}, init || {});
    var headers = new Headers(options.headers || {});
    headers.delete('X-Auth-Token');
    headers.set('Authorization', 'Bearer ' + token);
    if (!headers.has('Content-Type') && options.body) headers.set('Content-Type', 'application/json');
    options.headers = headers;
    options.credentials = 'omit';
    return w.fetch(parsed.toString(), options);
  }

  // Remove obsolete browser-stored shared tokens from older tool versions.
  try {
    w.localStorage.removeItem('aw_token');
    var saved = JSON.parse(w.localStorage.getItem('aiou_ids_v2') || 'null');
    if (Array.isArray(saved)) {
      saved.forEach(function (item) { if (item && Object.prototype.hasOwnProperty.call(item, 'token')) delete item.token; });
      w.localStorage.setItem('aiou_ids_v2', JSON.stringify(saved));
    }
  } catch (_) { /* storage may be unavailable */ }

  w.AIOUAI = Object.freeze({
    workerUrl: WORKER_URL,
    getAccessToken: accessToken,
    fetch: authenticatedFetch
  });
})(window);
