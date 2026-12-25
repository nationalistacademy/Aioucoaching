/* AIOU Coaching — Study App
   Vanilla JS. All content comes from app/data.js; no network calls. */
(function () {
  'use strict';

  var DATA = window.AIOU_APP || { tools: [], library: [], portals: [], quick: [], groups: [] };
  var KEY = 'aiou-study-app-v1';
  var views = ['home', 'tools', 'library', 'saved'];
  var state = { view: 'home', query: '', group: 'all' };
  var store = load();
  var favorites = new Set(store.favorites || []);
  var recents = Array.isArray(store.recents) ? store.recents : [];

  function load() {
    try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; }
  }
  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify({ favorites: Array.from(favorites), recents: recents.slice(0, 12) }));
    } catch (e) { /* storage may be disabled */ }
  }
  function $(sel, root) { return (root || document).querySelector(sel); }
  function el(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined) node.textContent = text;
    return node;
  }
  function findTool(id) {
    for (var i = 0; i < DATA.tools.length; i++) if (DATA.tools[i].id === id) return DATA.tools[i];
    return null;
  }
  function findLibrary(id) {
    for (var i = 0; i < DATA.library.length; i++) if (DATA.library[i].id === id) return DATA.library[i];
    return null;
  }
  function toolHref(tool) { return tool.href; }

  /* ---------- card builders ---------- */
  function starButton(tool) {
    var on = favorites.has(tool.id);
    var b = el('button', 'star', on ? '★' : '☆');
    b.type = 'button';
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
    b.setAttribute('aria-label', (on ? 'Remove ' : 'Star ') + tool.name);
    b.addEventListener('click', function (event) {
      event.preventDefault();
      event.stopPropagation();
      if (favorites.has(tool.id)) favorites.delete(tool.id);
      else favorites.add(tool.id);
      save();
      renderAll();
    });
    return b;
  }

  function toolCard(tool) {
    var card = el('article', 'tool-card');
    var link = el('a', 'tool-main');
    link.href = toolHref(tool);
    link.setAttribute('data-track', 'tool');
    link.setAttribute('data-id', tool.id);
    link.appendChild(el('span', 'tool-ico', tool.icon));
    link.appendChild(el('h3', '', tool.name));
    link.appendChild(el('p', '', tool.desc));
    var tags = el('div', 'tool-tags');
    (tool.tags || []).slice(0, 2).forEach(function (t) { tags.appendChild(el('span', '', t)); });
    link.appendChild(tags);
    card.appendChild(link);
    card.appendChild(starButton(tool));
    return card;
  }

  function libCard(item) {
    var a = el('a', 'lib-card');
    a.href = item.href;
    a.setAttribute('data-track', 'library');
    a.setAttribute('data-id', item.id);
    var top = el('div', 'lib-top');
    top.appendChild(el('span', 'lib-ico', item.icon));
    top.appendChild(el('span', 'lib-tag', item.tag));
    a.appendChild(top);
    a.appendChild(el('h3', '', item.name));
    a.appendChild(el('p', '', item.desc));
    return a;
  }

  function quickCard(item) {
    var a = el('a');
    a.href = item.href;
    a.setAttribute('data-track', 'tool');
    a.setAttribute('data-id', item.id);
    a.appendChild(el('span', '', item.icon));
    a.appendChild(el('span', '', item.label));
    return a;
  }

  function portalRow(item) {
    var a = el('a');
    a.href = item.href;
    if (item.external) { a.target = '_blank'; a.rel = 'noopener'; }
    a.appendChild(el('span', 'p-ico', item.icon));
    var text = el('span');
    text.appendChild(el('b', '', item.name));
    text.appendChild(el('small', '', item.desc));
    a.appendChild(text);
    return a;
  }

  function recentRow(entry) {
    var item = entry.type === 'library' ? findLibrary(entry.id) : findTool(entry.id);
    if (!item) return null;
    var a = el('a');
    a.href = item.href;
    a.setAttribute('data-track', entry.type);
    a.setAttribute('data-id', item.id);
    a.appendChild(el('span', '', item.icon || '↗'));
    a.appendChild(el('span', '', item.name));
    return a;
  }

  function mount(id, nodes) {
    var box = document.getElementById(id);
    if (!box) return;
    box.textContent = '';
    nodes.forEach(function (n) { if (n) box.appendChild(n); });
    decorate(box);
  }

  /* ---------- motion ---------- */
  var reduceMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var revealObserver = null;
  if ('IntersectionObserver' in window && !reduceMotion) {
    revealObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in');
          revealObserver.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.06 });
  }
  var REVEAL = '.block-head, .page-head, .tool-card, .lib-card, .quick a, .portal-list a, .recent a, .callout, .guess-block';
  var SPOT = '.tool-card, .lib-card, .quick a, .portal-list a, .recent a';

  function decorate(root) {
    var scope = root || document;
    Array.prototype.forEach.call(scope.querySelectorAll(SPOT), function (node) {
      node.classList.add('spotlight');
    });
    if (!revealObserver) return;
    Array.prototype.forEach.call(scope.querySelectorAll(REVEAL), function (node, i) {
      if (node.classList.contains('reveal')) return;
      node.classList.add('reveal');
      node.style.setProperty('--d', String(i % 6));
      revealObserver.observe(node);
    });
  }

  function bindSpotlight() {
    if (reduceMotion) return;
    var frame = null;
    var target = null;
    var px = 0;
    var py = 0;
    document.addEventListener('pointermove', function (event) {
      if (event.pointerType === 'touch') return;
      var card = event.target && event.target.closest ? event.target.closest('.spotlight') : null;
      if (!card) return;
      target = card; px = event.clientX; py = event.clientY;
      if (frame) return;
      frame = requestAnimationFrame(function () {
        frame = null;
        if (!target) return;
        var rect = target.getBoundingClientRect();
        target.style.setProperty('--mx', (px - rect.left) + 'px');
        target.style.setProperty('--my', (py - rect.top) + 'px');
      });
    }, { passive: true });
  }

  function bindProgress() {
    var ticking = false;
    function paint() {
      ticking = false;
      var doc = document.documentElement;
      var max = doc.scrollHeight - window.innerHeight;
      var value = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      doc.style.setProperty('--scroll-progress', value.toFixed(3));
    }
    window.addEventListener('scroll', function () {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(paint);
    }, { passive: true });
    window.addEventListener('resize', paint, { passive: true });
    paint();
  }

  function renderStats() {
    var box = document.getElementById('hero-stats');
    if (!box) return;
    box.textContent = '';
    [
      [DATA.tools.length, 'free study tools'],
      [DATA.library.length, 'library guides'],
      ['No login', 'open and use']
    ].forEach(function (item) {
      var stat = el('div', 'stat');
      stat.appendChild(el('b', '', String(item[0])));
      stat.appendChild(el('span', '', item[1]));
      box.appendChild(stat);
    });
  }

  /* ---------- render ---------- */
  function renderQuick() { mount('quick', DATA.quick.map(quickCard)); }
  function renderPortals() { mount('portals', DATA.portals.map(portalRow)); }
  function renderToolsPreview() { mount('tools-preview', DATA.tools.slice(0, 6).map(toolCard)); }
  function renderLibraryPreview() { mount('library-preview', DATA.library.slice(0, 6).map(libCard)); }

  function renderTools() {
    var q = state.query.toLowerCase().trim();
    var list = DATA.tools.filter(function (tool) {
      if (state.group !== 'all' && tool.group !== state.group) return false;
      if (!q) return true;
      var hay = [tool.name, tool.desc, tool.id, (tool.tags || []).join(' ')].join(' ').toLowerCase();
      return q.split(/\s+/).every(function (part) { return hay.indexOf(part) > -1; });
    });
    mount('tools-all', list.map(toolCard));
    var count = document.getElementById('tool-count');
    if (count) count.textContent = list.length + ' of ' + DATA.tools.length + ' tools';
    if (!list.length) mount('tools-all', [el('p', 'empty', 'Kuch nahi mila — doosra lafz try karein.')]);
  }

  function renderLibrary() { mount('library-all', DATA.library.map(libCard)); }

  function renderRecents() {
    var entries = recents.map(recentRow).filter(Boolean);
    mount('recent', entries.slice(0, 5));
    mount('saved-recent', entries);
    var block = document.getElementById('recent-block');
    if (block) block.hidden = entries.length === 0;
    var empty = document.getElementById('recent-empty');
    if (empty) empty.hidden = entries.length > 0;
  }

  function renderFavorites() {
    var tools = Array.from(favorites).map(findTool).filter(Boolean);
    mount('saved-favorites', tools.map(toolCard));
    var empty = document.getElementById('fav-empty');
    if (empty) empty.hidden = tools.length > 0;
  }

  function renderChips() {
    var box = document.getElementById('group-chips');
    if (!box) return;
    box.textContent = '';
    DATA.groups.forEach(function (group) {
      var b = el('button', 'chip', group.label);
      b.type = 'button';
      b.setAttribute('aria-pressed', group.id === state.group ? 'true' : 'false');
      b.addEventListener('click', function () {
        state.group = group.id;
        renderChips();
        renderTools();
      });
      box.appendChild(b);
    });
  }

  function renderAll() {
    renderQuick();
    renderPortals();
    renderToolsPreview();
    renderLibraryPreview();
    renderLibrary();
    renderChips();
    renderTools();
    renderRecents();
    renderFavorites();
  }

  /* ---------- routing ---------- */
  function route() {
    var hash = (location.hash || '').replace(/^#\/?/, '');
    var view = views.indexOf(hash) > -1 ? hash : 'home';
    state.view = view;
    views.forEach(function (name) {
      var panel = document.querySelector('[data-panel="' + name + '"]');
      if (panel) panel.hidden = name !== view;
    });
    Array.prototype.forEach.call(document.querySelectorAll('.tabs a'), function (a) {
      if (a.getAttribute('data-view') === view) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });
    if (view === 'tools') {
      var input = document.getElementById('tool-search');
      if (input && state.query && input.value !== state.query) input.value = state.query;
    }
    var panel = document.querySelector('[data-panel="' + view + '"]');
    if (panel) {
      if (!reduceMotion) {
        panel.classList.remove('view-enter');
        void panel.offsetWidth;
        panel.classList.add('view-enter');
      }
      decorate(panel);
    }
    window.scrollTo(0, 0);
  }

  /* ---------- recents ---------- */
  function record(type, id) {
    recents = recents.filter(function (entry) { return !(entry.type === type && entry.id === id); });
    recents.unshift({ type: type, id: id, at: Date.now() });
    recents = recents.slice(0, 12);
    save();
    renderRecents();
  }
  document.addEventListener('click', function (event) {
    var link = event.target.closest ? event.target.closest('[data-track]') : null;
    if (!link) return;
    record(link.getAttribute('data-track'), link.getAttribute('data-id'));
  });

  function clearRecents() { recents = []; save(); renderRecents(); }

  /* ---------- search ---------- */
  function bindSearch() {
    var home = document.getElementById('home-search');
    if (home) {
      home.addEventListener('input', function () {
        state.query = home.value;
        state.group = 'all';
        if (state.query.trim()) {
          if (state.view !== 'tools') location.hash = '#tools';
          var input = document.getElementById('tool-search');
          if (input && input.value !== state.query) input.value = state.query;
        }
        renderChips();
        renderTools();
      });
    }
    var tools = document.getElementById('tool-search');
    if (tools) {
      tools.addEventListener('input', function () {
        state.query = tools.value;
        renderTools();
      });
    }
  }

  /* ---------- install + network ---------- */
  function bindInstall() {
    var button = document.getElementById('install');
    var prompt = null;
    window.addEventListener('beforeinstallprompt', function (event) {
      event.preventDefault();
      prompt = event;
      if (button) button.hidden = false;
    });
    if (button) {
      button.addEventListener('click', function () {
        if (!prompt) return;
        prompt.prompt();
        prompt.userChoice.then(function () { prompt = null; button.hidden = true; });
      });
    }
    window.addEventListener('appinstalled', function () { if (button) button.hidden = true; });
  }

  function bindNetwork() {
    var net = document.getElementById('net');
    function paint() {
      if (!net) return;
      net.textContent = navigator.onLine ? '' : 'Offline';
    }
    window.addEventListener('online', paint);
    window.addEventListener('offline', paint);
    paint();
  }

  function registerSW() {
    if (!('serviceWorker' in navigator)) return;
    if (!/^https?:$/.test(location.protocol)) return;
    navigator.serviceWorker.register('./sw.js', { scope: './' }).catch(function () { /* offline is optional */ });
  }

  function setDate() {
    var node = document.getElementById('today');
    if (!node) return;
    try {
      node.textContent = new Intl.DateTimeFormat('en-PK', {
        weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Asia/Karachi'
      }).format(new Date());
    } catch (e) {
      node.textContent = new Date().toDateString();
    }
  }

  /* ---------- boot ---------- */
  document.documentElement.classList.add('motion');
  setDate();
  renderAll();
  renderStats();
  decorate(document);
  bindSpotlight();
  bindProgress();
  bindSearch();
  bindInstall();
  bindNetwork();
  registerSW();
  var c1 = document.getElementById('clear-recent');
  var c2 = document.getElementById('clear-recent-2');
  if (c1) c1.addEventListener('click', clearRecents);
  if (c2) c2.addEventListener('click', clearRecents);
  window.addEventListener('hashchange', route);
  window.addEventListener('load', function () { decorate(document); bindProgress(); });
  route();
})();
