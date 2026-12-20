/* Documents & Resources panel for the Coaching Management System.
   Reads and writes public.documents through the browser Supabase client.
   Database RLS remains the authorization boundary. The panel fails closed
   with a clear message when the documents migration has not been applied. */
(function () {
  'use strict';
  var cfg = { url: window.AIOU_CMS_SUPABASE_URL, key: window.AIOU_CMS_SUPABASE_PUBLISHABLE_KEY };
  if (!window.supabase || !cfg.url || !cfg.key) return;
  var client = window.supabase.createClient(cfg.url, cfg.key);
  var bound = false;
  var rows = [];

  function $(id) { return document.getElementById(id); }
  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function canWrite() {
    var ctx = window.AIOU_CMS_ACCESS_CONTEXT || null;
    if (!ctx) return true; // the form is still protected by RLS on the server
    if (ctx.is_super_admin === true) return true;
    var roles = Array.isArray(ctx.roles) ? ctx.roles : [];
    return roles.some(function (r) {
      return ['admin', 'principal', 'vice_principal', 'coordinator', 'teacher'].indexOf(r) !== -1;
    });
  }

  function render() {
    var box = $('documentsList');
    if (!box) return;
    if (!rows.length) {
      box.innerHTML = '<div class="empty">No documents added yet. Add a course resource or link above.</div>';
      return;
    }
    box.innerHTML = '<table><thead><tr><th>Title</th><th>Category</th><th>Course / programme</th><th>Visibility</th><th>Status</th><th>Link / path</th><th>Updated</th>' +
      '<th>Actions</th></tr></thead><tbody>' + rows.map(function (r) {
        var location = r.external_url
          ? '<a href="' + esc(r.external_url) + '" target="_blank" rel="noopener noreferrer">Open link</a>'
          : esc(r.storage_path || '—');
        var canPublish = r.status !== 'published';
        return '<tr><td><strong>' + esc(r.title) + '</strong>' + (r.description ? '<br><small class="muted">' + esc(r.description) + '</small>' : '') + '</td>' +
          '<td>' + esc(String(r.category || '').replaceAll('_', ' ')) + '</td>' +
          '<td>' + esc([r.course_code, r.programme].filter(Boolean).join(' · ') || '—') + '</td>' +
          '<td>' + esc(r.visibility) + '</td>' +
          '<td><span class="status">' + esc(r.status) + '</span></td>' +
          '<td>' + location + '</td>' +
          '<td>' + esc(r.updated_at ? new Date(r.updated_at).toLocaleDateString() : '—') + '</td>' +
          '<td><div style="display:flex;gap:6px;flex-wrap:wrap">' +
          '<button class="logout" type="button" data-doc-status="' + esc(r.id) + '" data-next="' + (canPublish ? 'published' : 'archived') + '">' + (canPublish ? 'Publish' : 'Archive') + '</button>' +
          '</div></td></tr>';
      }).join('') + '</tbody></table>';
    box.querySelectorAll('[data-doc-status]').forEach(function (btn) {
      btn.addEventListener('click', async function () {
        btn.disabled = true;
        var next = btn.dataset.next;
        var patch = { status: next };
        var res = await client.from('documents').update(patch).eq('id', btn.dataset.docStatus);
        if (res.error) {
          $('documentsStatus').textContent = 'Could not update document: ' + res.error.message;
          btn.disabled = false;
          return;
        }
        $('documentsStatus').textContent = 'Document marked ' + next + '.';
        await load();
      });
    });
  }

  async function load() {
    var box = $('documentsList');
    if (!box) return;
    box.innerHTML = '<div class="empty">Loading documents…</div>';
    $('documentsStatus').textContent = '';
    var res = await client.from('documents')
      .select('id,title,description,category,course_code,programme,storage_path,external_url,visibility,status,updated_at')
      .order('updated_at', { ascending: false }).limit(200);
    if (res.error) {
      var msg = res.error.message || 'Unknown error';
      if (/does not exist|schema cache|relation/i.test(msg)) {
        box.innerHTML = '<div class="empty">The documents table is not available in this database yet. The migration cms/supabase/migrations/20261220000000_documents.sql is prepared and waits for owner approval before it is applied.</div>';
      } else {
        box.innerHTML = '<div class="empty">Documents unavailable: ' + esc(msg) + '</div>';
      }
      return;
    }
    rows = res.data || [];
    render();
  }

  async function submit(event) {
    event.preventDefault();
    var status = $('documentsStatus');
    var btn = $('documentSave');
    var externalUrl = $('documentExternalUrl').value.trim();
    var storagePath = $('documentStoragePath').value.trim();
    if (!externalUrl && !storagePath) {
      status.textContent = 'Add an HTTPS link or a private storage path.';
      return;
    }
    if (externalUrl && !/^https:\/\//.test(externalUrl)) {
      status.textContent = 'External link must start with https://';
      return;
    }
    btn.disabled = true;
    status.textContent = 'Saving document…';
    var userRes = await client.auth.getUser();
    var personId = null;
    if (userRes.data && userRes.data.user) {
      var p = await client.from('profiles').select('person_id').eq('id', userRes.data.user.id).maybeSingle();
      personId = p.data ? p.data.person_id : null;
    }
    var payload = {
      title: $('documentTitle').value.trim(),
      description: $('documentDescription').value.trim() || null,
      category: $('documentCategory').value,
      course_code: $('documentCourseCode').value.trim() || null,
      programme: $('documentProgramme').value.trim() || null,
      visibility: $('documentVisibility').value,
      status: $('documentStatusSelect').value,
      external_url: externalUrl || null,
      storage_path: storagePath || null,
      uploaded_by: personId
    };
    var res = await client.from('documents').insert(payload);
    btn.disabled = false;
    if (res.error) {
      status.textContent = 'Save failed: ' + res.error.message + (personId ? '' : ' (No staff profile link found for this account.)');
      return;
    }
    $('documentForm').reset();
    status.textContent = 'Document saved.';
    await load();
  }

  function bind() {
    if (bound) return;
    bound = true;
    var nav = $('documentsNav');
    if (nav) nav.addEventListener('click', load);
    var form = $('documentForm');
    if (form) form.addEventListener('submit', submit);
    var refresh = $('documentsRefresh');
    if (refresh) refresh.addEventListener('click', load);
    load();
  }

  document.addEventListener('DOMContentLoaded', bind);
  if (document.readyState !== 'loading') bind();
})();
