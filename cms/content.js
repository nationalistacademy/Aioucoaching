/* SEO Content Schedule panel for the Coaching Management System.
   Reads the generated snapshot cms/content-schedule.json, written by
   automation/content/pipeline.js. It is a read-only view: edit the briefs
   in automation/content/queue.json and let the workflow publish. */
(function () {
  'use strict';
  function $(id) { return document.getElementById(id); }
  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function table(rows, columns) {
    if (!rows.length) return '<div class="empty">Nothing here yet.</div>';
    return '<table><thead><tr>' + columns.map(function (c) { return '<th>' + esc(c.label) + '</th>'; }).join('') +
      '</tr></thead><tbody>' + rows.map(function (r) {
        return '<tr>' + columns.map(function (c) { return '<td>' + (c.html ? c.html(r) : esc(r[c.key] || '—')) + '</td>'; }).join('') + '</tr>';
      }).join('') + '</tbody></table>';
  }
  async function load() {
    var status = $('contentStatus');
    var publishedBox = $('contentPublished');
    var scheduledBox = $('contentScheduled');
    if (!publishedBox || !scheduledBox) return;
    status.textContent = 'Loading schedule…';
    try {
      var res = await fetch('./content-schedule.json', { cache: 'no-store' });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      var data = await res.json();
      var published = data.published || [];
      var scheduled = data.scheduled || [];
      publishedBox.innerHTML = table(published, [
        { label: 'Title', key: 'title' },
        { label: 'Keyword', key: 'keyword' },
        { label: 'Category', key: 'category' },
        { label: 'Published', key: 'published_at' },
        { label: 'Page', html: function (r) { var href = r.url || ('https://nationalistacademy.github.io/AIOUN-Coaching/' + (r.path || '')); return '<a href="' + esc(href) + '" target="_blank" rel="noopener noreferrer">Open guide</a>'; } }
      ]);
      scheduledBox.innerHTML = table(scheduled, [
        { label: 'Title', key: 'title' },
        { label: 'Keyword', key: 'keyword' },
        { label: 'Category', key: 'category' },
        { label: 'Scheduled for', key: 'scheduled_for' },
        { label: 'Status', key: 'status' }
      ]);
      status.textContent = published.length + ' published · ' + scheduled.length + ' scheduled (Pakistan time).';
    } catch (error) {
      status.textContent = 'Schedule unavailable: ' + error.message;
      publishedBox.innerHTML = '<div class="empty">Run npm run content:generate to create cms/content-schedule.json.</div>';
      scheduledBox.innerHTML = '<div class="empty">No schedule data.</div>';
    }
  }
  function bind() {
    var nav = $('contentNav');
    if (nav) nav.addEventListener('click', load);
    var refresh = $('contentRefresh');
    if (refresh) refresh.addEventListener('click', load);
    load();
  }
  document.addEventListener('DOMContentLoaded', bind);
  if (document.readyState !== 'loading') bind();
})();
