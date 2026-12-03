/* AIOU Coaching — reusable pagination system
   Supports numbered, minimal, dots, pill, load-more, jump, progress, squares,
   tabs and stepper controls. Filtered items use data-filtered-out="true".
*/
(function (w, d) {
  'use strict';
  var STYLE_ID = 'aiou-pagination-style';
  var SCRIPT_SRC = d.currentScript && d.currentScript.src;
  function addStyle() {
    if (d.getElementById(STYLE_ID)) return;
    var link = d.createElement('link');
    link.id = STYLE_ID;
    link.rel = 'stylesheet';
    link.href = (SCRIPT_SRC ? SCRIPT_SRC.replace(/js\/pagination\.js(?:\?.*)?$/, 'css/pagination.css') : 'css/pagination.css');
    d.head.appendChild(link);
  }
  function range(current, total) {
    var out = [], last = 0;
    for (var i = 1; i <= total; i++) {
      if (i === 1 || i === total || (i >= current - 1 && i <= current + 1)) {
        if (last && i - last === 2) out.push(last + 1);
        else if (last && i - last > 2) out.push('…');
        out.push(i); last = i;
      }
    }
    return out;
  }
  function mount(container, options) {
    if (!container) return null;
    addStyle();
    options = options || {};
    var pageSize = Math.max(1, Number(options.pageSize || container.getAttribute('data-aiou-page-size') || 8));
    var mode = options.mode || container.getAttribute('data-aiou-pagination') || 'numbered';
    var current = 1, visibleCount = pageSize;
    var nav = container._aiouPaginationNav;
    if (!nav) {
      nav = d.createElement('nav');
      nav.className = 'aiou-pagination';
      nav.setAttribute('aria-label', 'Results pagination');
      nav.setAttribute('data-mode', mode);
      container.insertAdjacentElement('afterend', nav);
      container._aiouPaginationNav = nav;
    }
    function items() {
      return Array.prototype.filter.call(container.children, function (el) {
        return el.hasAttribute('data-page-item');
      });
    }
    function eligible() {
      return items().filter(function (el) { return el.getAttribute('data-filtered-out') !== 'true'; });
    }
    function button(label, action, active, disabled, aria) {
      var b = d.createElement('button');
      b.type = 'button'; b.className = 'aiou-page-btn' + (active ? ' is-active' : '');
      b.textContent = label; b.disabled = !!disabled;
      if (aria) b.setAttribute('aria-label', aria);
      if (active) b.setAttribute('aria-current', 'page');
      b.addEventListener('click', action);
      return b;
    }
    function renderNav(totalPages, totalItems, showing) {
      nav.setAttribute('data-mode', mode);
      nav.innerHTML = '';
      if (totalPages <= 1 && mode !== 'progress') { nav.hidden = true; return; }
      nav.hidden = false;
      var start = (current - 1) * pageSize;
      var prev = function () { current = Math.max(1, current - 1); render(); };
      var next = function () { current = Math.min(totalPages, current + 1); render(); };
      if (mode === 'load-more') {
        if (showing < totalItems) nav.appendChild(button('Load more results ↓', function () { visibleCount = Math.min(totalItems, visibleCount + pageSize); render(); }, false, false, 'Load more results'));
        else { var done = d.createElement('span'); done.className = 'aiou-page-note'; done.textContent = 'All results loaded'; nav.appendChild(done); }
        var meter = d.createElement('span'); meter.className = 'aiou-page-meter';
        var fill = d.createElement('span'); fill.style.width = (totalItems ? showing / totalItems * 100 : 100) + '%'; meter.appendChild(fill); nav.appendChild(meter);
        var cap = d.createElement('span'); cap.className = 'aiou-page-note'; cap.textContent = showing + ' of ' + totalItems + ' loaded'; nav.appendChild(cap);
        return;
      }
      if (mode === 'minimal') {
        nav.appendChild(button('← Previous', prev, false, current === 1));
        var label = d.createElement('span'); label.className = 'aiou-page-note'; label.textContent = 'Page ' + current + ' of ' + totalPages; nav.appendChild(label);
        nav.appendChild(button('Next →', next, false, current === totalPages)); return;
      }
      if (mode === 'progress') {
        var bar = d.createElement('span'); bar.className = 'aiou-page-meter'; var fill2 = d.createElement('span'); fill2.style.width = (current / totalPages * 100) + '%'; bar.appendChild(fill2); nav.appendChild(bar);
        nav.appendChild(button('← Prev', prev, false, current === 1));
        var label2 = d.createElement('span'); label2.className = 'aiou-page-note'; label2.textContent = 'Page ' + current + ' of ' + totalPages; nav.appendChild(label2);
        nav.appendChild(button('Next →', next, false, current === totalPages)); return;
      }
      if (mode === 'jump') {
        nav.appendChild(button('‹', prev, false, current === 1, 'Previous page'));
        var wrap = d.createElement('label'); wrap.className = 'aiou-page-jump'; wrap.appendChild(d.createTextNode('Page '));
        var input = d.createElement('input'); input.type = 'number'; input.min = '1'; input.max = String(totalPages); input.value = String(current); input.setAttribute('aria-label', 'Jump to page');
        input.addEventListener('change', function () { current = Math.min(totalPages, Math.max(1, Number(input.value) || 1)); render(); });
        input.addEventListener('keydown', function (e) { if (e.key === 'Enter') { current = Math.min(totalPages, Math.max(1, Number(input.value) || 1)); render(); } });
        wrap.appendChild(input); wrap.appendChild(d.createTextNode(' of ' + totalPages)); nav.appendChild(wrap);
        nav.appendChild(button('›', next, false, current === totalPages, 'Next page')); return;
      }
      if (mode === 'dots') {
        for (var k = 1; k <= totalPages; k++) (function (p) {
          nav.appendChild(button(' ', function () { current = p; render(); }, p === current, false, 'Page ' + p));
        })(k);
        return;
      }
      if (mode === 'stepper') {
        var labels = options.labels || [];
        for (var z = 1; z <= totalPages; z++) (function (p) {
          nav.appendChild(button(labels[p - 1] || String(p), function () { current = p; render(); }, p === current, false, 'Go to ' + (labels[p - 1] || ('page ' + p))));
        })(z);
        return;
      }
      if (totalPages > 1) nav.appendChild(button('‹', prev, false, current === 1, 'Previous page'));
      var pages = mode === 'squares' ? range(current, totalPages) : range(current, totalPages);
      pages.forEach(function (p) {
        if (p === '…') { var dots = d.createElement('span'); dots.className = 'aiou-page-ellipsis'; dots.textContent = '…'; nav.appendChild(dots); }
        else nav.appendChild(button(String(p), function () { current = p; render(); }, p === current, false, 'Page ' + p));
      });
      if (totalPages > 1) nav.appendChild(button('›', next, false, current === totalPages, 'Next page'));
    }
    function render() {
      var all = items(), filtered = eligible(), totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
      current = Math.min(current, totalPages);
      if (mode === 'load-more') visibleCount = Math.min(Math.max(pageSize, visibleCount), filtered.length);
      var start = mode === 'load-more' ? 0 : (current - 1) * pageSize;
      var end = mode === 'load-more' ? visibleCount : start + pageSize;
      all.forEach(function (el) {
        var index = filtered.indexOf(el);
        el.hidden = index < 0 || index < start || index >= end;
      });
      var showing = Math.min(filtered.length, end);
      renderNav(totalPages, filtered.length, showing);
      container.setAttribute('data-aiou-current-page', String(current));
    }
    var api = { refresh: function (reset) { if (reset) { current = 1; visibleCount = pageSize; } render(); }, goTo: function (p) { current = Math.max(1, Number(p) || 1); render(); } };
    container._aiouPagination = api;
    render();
    return api;
  }
  function mountAll(root) {
    (root || d).querySelectorAll('[data-aiou-pagination]').forEach(function (node) { mount(node); });
  }
  w.AIOU = w.AIOU || {};
  w.AIOU.pagination = { mount: mount, mountAll: mountAll };
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', function () { mountAll(); });
  else mountAll();
})(window, document);
