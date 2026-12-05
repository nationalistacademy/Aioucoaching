/* AIOU Coaching — AI profile and settings store. Auth tokens are never stored here. */
(function (w) {
  'use strict';

  var KEYS = {
    ids: 'aiou_ids_v2',
    settings: 'aiou_settings_v2',
    legacyUrl: 'aw_worker',      // written by the older single-worker tools
    legacyToken: 'aw_token'
  };

  var MODELS = [
    { value: '@cf/zai-org/glm-4.7-flash', label: 'GLM-4.7-Flash (Cloudflare Workers AI)' }
  ];

  var DEFAULT_SYSTEM =
    'You are a study assistant for AIOU (Allama Iqbal Open University, Pakistan) students. ' +
    'Answer in simple English and add a short Roman Urdu summary at the end. ' +
    'Never invent facts, statistics, quotes, page numbers or URLs — say "verify karein" when unsure.';

  var DEFAULT_SETTINGS = {
    system: DEFAULT_SYSTEM,
    temperature: 0.7,
    maxTokens: 4000,
    json: false,
    timeoutMs: 120000
  };

  /* --- low level --------------------------------------------------------- */
  function read(key, fallback) {
    try {
      var raw = w.localStorage.getItem(key);
      if (!raw) return fallback;
      var val = JSON.parse(raw);
      return val === null || val === undefined ? fallback : val;
    } catch (e) { return fallback; }
  }

  function write(key, val) {
    try { w.localStorage.setItem(key, JSON.stringify(val)); return true; }
    catch (e) { return false; }
  }

  function uid() {
    return 'id_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }

  function validUrl(u) {
    if (!u) return false;
    try {
      var p = new w.URL(String(u).trim());
      return p.protocol === 'https:' && p.hostname === 'aioucoaching.learnmaloomat.workers.dev';
    } catch (e) { return false; }
  }

  function host(u) {
    try { return new w.URL(String(u).trim()).host; } catch (e) { return String(u || ''); }
  }

  function isModel(m) {
    for (var i = 0; i < MODELS.length; i++) { if (MODELS[i].value === m) return true; }
    return false;
  }

  function normalizeId(o) {
    o = o || {};
    var candidateUrl = String(o.url || '').trim();
    var url = validUrl(candidateUrl) ? candidateUrl : 'https://aioucoaching.learnmaloomat.workers.dev/';
    var name = String(o.name || '').trim();
    if (!name) name = validUrl(url) ? host(url).split('.')[0] : 'AIOU AI';
    return {
      id: String(o.id || uid()),
      name: name.slice(0, 40),
      url: url,
      model: '@cf/zai-org/glm-4.7-flash',
      enabled: o.enabled !== false
    };
  }

  /* --- ids --------------------------------------------------------------- */
  function migrate() {
    var url = '';
    try {
      url = (w.localStorage.getItem(KEYS.legacyUrl) || '').trim();
      w.localStorage.removeItem(KEYS.legacyToken);
    } catch (e) { /* ignore */ }
    if (!validUrl(url)) return [];
    var list = [normalizeId({ name: 'AIOU GLM Worker', url: url })];
    write(KEYS.ids, list);
    return list;
  }

  function getIds() {
    var list = read(KEYS.ids, null);
    if (!Array.isArray(list)) list = migrate();
    list = (list || []).map(normalizeId);
    // GLM is one authenticated shared Worker; never fan out duplicate calls.
    var selected = list.find(function (item) { return item.enabled; }) || list[0];
    list = selected ? [selected] : [];
    write(KEYS.ids, list);
    return list;
  }

  function setIds(list) {
    var clean = (list || []).map(normalizeId);
    var selected = clean.find(function (item) { return item.enabled; }) || clean[0];
    clean = selected ? [selected] : [];
    write(KEYS.ids, clean);
    return clean;
  }

  function addId(partial) {
    var list = getIds();
    if (list.length) return list[0];
    var item = normalizeId(partial || {});
    item.name = item.name === 'ID' ? 'AIOU GLM AI' : item.name;
    setIds([item]);
    return item;
  }

  function updateId(id, patch) {
    var list = getIds();
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === id) list[i] = normalizeId(Object.assign({}, list[i], patch, { id: id }));
    }
    return setIds(list);
  }

  function removeId(id) {
    return setIds(getIds().filter(function (x) { return x.id !== id; }));
  }

  function enabledIds() {
    return getIds().filter(function (x) { return x.enabled && validUrl(x.url); });
  }

  function exportIds() {
    return JSON.stringify({ version: 2, ids: getIds() }, null, 2);
  }

  function importIds(text) {
    var data = JSON.parse(text);
    var list = Array.isArray(data) ? data : (data && data.ids);
    if (!Array.isArray(list)) throw new Error('File me "ids" array nahi mila');
    return setIds(list);
  }

  /* --- settings ---------------------------------------------------------- */
  function getSettings() {
    var s = read(KEYS.settings, {}) || {};
    return Object.assign({}, DEFAULT_SETTINGS, s);
  }

  function setSettings(patch) {
    var s = Object.assign({}, getSettings(), patch || {});
    write(KEYS.settings, s);
    return s;
  }

  w.AIOU = w.AIOU || {};
  w.AIOU.store = {
    KEYS: KEYS,
    MODELS: MODELS,
    DEFAULT_SYSTEM: DEFAULT_SYSTEM,
    uid: uid,
    validUrl: validUrl,
    host: host,
    getIds: getIds,
    setIds: setIds,
    addId: addId,
    updateId: updateId,
    removeId: removeId,
    enabledIds: enabledIds,
    exportIds: exportIds,
    importIds: importIds,
    getSettings: getSettings,
    setSettings: setSettings
  };
})(window);
