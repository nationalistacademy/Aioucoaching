// Shared helpers for the LMS academic profile (institution, board, level).
//
// The canonical Supabase project needs the education columns from
// supabase/migrations/20261207010000_add_profile_education_fields.sql before
// the full profile can be stored server-side. Until that migration is applied,
// the wizard keeps the extra fields on this device only and says so on screen;
// nothing here is treated as a server record.
(function (root) {
  'use strict';

  var PREFIX = 'aiou-education-profile:';

  function storageKey(userId) {
    return PREFIX + String(userId || '');
  }

  function read(userId) {
    if (!userId) return {};
    try {
      var raw = root.localStorage.getItem(storageKey(userId));
      var parsed = raw ? JSON.parse(raw) : null;
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch (error) {
      return {};
    }
  }

  function write(userId, values) {
    if (!userId) return false;
    try {
      root.localStorage.setItem(storageKey(userId), JSON.stringify(values || {}));
      return true;
    } catch (error) {
      return false;
    }
  }

  function clear(userId) {
    if (!userId) return;
    try {
      root.localStorage.removeItem(storageKey(userId));
    } catch (error) {
      /* storage may be unavailable; nothing to clear */
    }
  }

  // PostgREST answers a write to a column that does not exist with 42703
  // (PostgreSQL) or PGRST204 (schema cache). Both mean "apply the migration".
  function isMissingColumnError(error) {
    if (!error) return false;
    var code = String(error.code || '');
    if (code === '42703' || code === 'PGRST204') return true;
    var message = String(error.message || error.details || '');
    return /column .* does not exist|could not find the .* column|schema cache/i.test(message);
  }

  // Server values win when present; local values fill the gaps left by a
  // database that does not have the education columns yet.
  function merge(profile, userId) {
    var merged = Object.assign({}, read(userId));
    Object.keys(profile || {}).forEach(function (key) {
      var value = profile[key];
      if (value !== null && value !== undefined && value !== '') merged[key] = value;
    });
    return merged;
  }

  root.AIOU_EDUCATION_PROFILE = {
    read: read,
    write: write,
    clear: clear,
    merge: merge,
    isMissingColumnError: isMissingColumnError
  };
})(typeof window !== 'undefined' ? window : globalThis);
