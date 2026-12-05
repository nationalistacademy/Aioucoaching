/* AIOU Coaching — public announcement publisher (CMS side).
   Private role notifications remain in the existing notifications table. */
(() => {
  const $ = id => document.getElementById(id);
  const root = $('publicAnnouncementsManager');
  if (!root || !window.supabase || !window.AIOU_CMS_SUPABASE_URL || !window.AIOU_CMS_SUPABASE_PUBLISHABLE_KEY) return;
  const client = window.AIOU_CMS_CLIENT || window.supabase.createClient(window.AIOU_CMS_SUPABASE_URL, window.AIOU_CMS_SUPABASE_PUBLISHABLE_KEY);
  const form = $('publicAnnouncementForm');
  const list = $('publicAnnouncementsAdminList');
  const status = $('publicAnnouncementStatus');
  const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  let canManage = false;
  let currentPersonId = null;
  let activeUserId = null;
  let rows = [];

  function safeActionUrl(value) {
    if (!value) return null;
    const trimmed = String(value).trim();
    if (/^https:\/\//i.test(trimmed)) {
      try { const url = new URL(trimmed); return url.protocol === 'https:' ? url.href : null; } catch (_) { return null; }
    }
    return /^\/(?!\/)[a-zA-Z0-9/_#?=&.%+-]*$/.test(trimmed) ? trimmed : null;
  }

  function toLocalDateTime(value) { const date = new Date(value); if (Number.isNaN(date.getTime())) return ''; return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0,16); }

  function resetForm() {
    form.reset();
    $('publicAnnouncementId').value = '';
    $('publicAnnouncementStatusSelect').value = 'draft';
    $('publicAnnouncementFormTitle').textContent = 'Create a public announcement';
    $('publicAnnouncementCancel').classList.add('hidden');
  }

  function render() {
    if (!rows.length) {
      list.innerHTML = '<div class="empty">No announcements yet. Publish an official update here and it will appear in the student LMS.</div>';
      return;
    }
    list.innerHTML = rows.map(row => {
      const published = row.is_published && row.published_at && new Date(row.published_at) <= new Date() && (!row.expires_at || new Date(row.expires_at) > new Date());
      return '<article class="public-announcement-admin-item"><div><div class="notification-meta"><span class="notification-category">'+escapeHtml(row.category)+'</span><span class="notification-priority priority-'+escapeHtml(row.severity)+'">'+(published?'Published':(row.is_published?'Scheduled':'Draft'))+'</span><time>'+escapeHtml(new Date(row.updated_at || row.created_at).toLocaleString())+'</time></div><h3>'+escapeHtml(row.title)+'</h3><p>'+escapeHtml(row.summary || row.body.slice(0,180))+'</p></div><div class="notification-actions"><button class="btn btn-sm btn-outline-primary" type="button" data-edit-announcement="'+row.id+'">Edit</button><button class="btn btn-sm '+(row.is_published?'btn-outline-secondary':'btn-primary')+'" type="button" data-toggle-announcement="'+row.id+'">'+(row.is_published?'Unpublish':'Publish')+'</button></div></article>';
    }).join('');
    list.querySelectorAll('[data-edit-announcement]').forEach(button => button.addEventListener('click', () => {
      const row = rows.find(item => item.id === button.dataset.editAnnouncement);
      if (!row) return;
      $('publicAnnouncementId').value = row.id;
      $('publicAnnouncementTitle').value = row.title;
      $('publicAnnouncementSummary').value = row.summary || '';
      $('publicAnnouncementBody').value = row.body;
      $('publicAnnouncementCategory').value = row.category;
      $('publicAnnouncementSeverity').value = row.severity;
      $('publicAnnouncementActionUrl').value = row.action_url || '';
      $('publicAnnouncementExpiry').value = row.expires_at ? toLocalDateTime(row.expires_at) : '';
      $('publicAnnouncementStatusSelect').value = row.is_published ? 'published' : 'draft';
      $('publicAnnouncementFormTitle').textContent = 'Edit announcement';
      $('publicAnnouncementCancel').classList.remove('hidden');
      form.scrollIntoView({behavior:'smooth',block:'center'});
    }));
    list.querySelectorAll('[data-toggle-announcement]').forEach(button => button.addEventListener('click', async () => {
      const row = rows.find(item => item.id === button.dataset.toggleAnnouncement);
      if (!row) return;
      button.disabled = true;
      const publish = !row.is_published;
      const {error} = await client.from('public_announcements').update({
        is_published: publish,
        published_at: publish ? (row.published_at || new Date().toISOString()) : null,
        updated_at: new Date().toISOString()
      }).eq('id', row.id);
      if (error) { status.textContent = 'Could not update announcement: ' + error.message; button.disabled = false; return; }
      status.textContent = publish ? 'Announcement published to the LMS feed.' : 'Announcement moved back to draft.';
      await load();
    }));
  }

  async function load() {
    list.innerHTML = '<div class="empty">Loading announcements…</div>';
    const {data,error} = await client.from('public_announcements')
      .select('id,title,summary,body,category,severity,action_url,is_published,published_at,expires_at,created_at,updated_at')
      .order('created_at',{ascending:false}).limit(100);
    if (error) {
      list.innerHTML = '<div class="empty">Public announcements are not ready yet. Apply the CMS migration file <code>cms/migrations/20261206000000_create_public_announcements.sql</code> to enable this module. Details: '+escapeHtml(error.message)+'</div>';
      return;
    }
    rows = data || [];
    render();
  }

  async function initialize(session) {
    root.classList.add('hidden');
    if (!session) { activeUserId = null; currentPersonId = null; canManage = false; return; }
    if (activeUserId === session.user.id && canManage) { root.classList.remove('hidden'); return; }
    activeUserId = session.user.id;
    const {data,error} = await client.rpc('get_my_access_context');
    let context = Array.isArray(data) ? data[0] : data;
    if (typeof context === 'string') { try { context = JSON.parse(context); } catch (_) { context = null; } }
    currentPersonId = context?.person_id || null;
    const roles = Array.isArray(context?.roles) ? context.roles : [];
    canManage = !error && !!context && (context.is_super_admin === true || roles.includes('admin') || roles.includes('principal'));
    if (!canManage) return;
    root.classList.remove('hidden');
    await load();
  }

  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (!canManage) { status.textContent = 'Admin or Principal access is required.'; return; }
    const button = $('publicAnnouncementSave');
    const title = $('publicAnnouncementTitle').value.trim();
    const body = $('publicAnnouncementBody').value.trim();
    const actionInput = $('publicAnnouncementActionUrl').value.trim();
    const actionUrl = safeActionUrl(actionInput);
    if (actionInput && !actionUrl) { status.textContent = 'Action link must be a relative path or a valid HTTPS URL.'; return; }
    if (title.length < 3 || body.length < 3) { status.textContent = 'Please enter a title and announcement details.'; return; }
    button.disabled = true;
    status.textContent = 'Saving announcement…';
    const publish = $('publicAnnouncementStatusSelect').value === 'published';
    const existing = rows.find(row => row.id === $('publicAnnouncementId').value);
    const expiryValue = $('publicAnnouncementExpiry').value;
    const payload = {
      title, summary: $('publicAnnouncementSummary').value.trim() || null, body,
      category: $('publicAnnouncementCategory').value, severity: $('publicAnnouncementSeverity').value,
      action_url: actionUrl, is_published: publish,
      published_at: publish ? (existing?.published_at || new Date().toISOString()) : null,
      expires_at: expiryValue ? new Date(expiryValue).toISOString() : null,
      updated_at: new Date().toISOString()
    };
    let result;
    if (existing) result = await client.from('public_announcements').update(payload).eq('id', existing.id);
    else result = await client.from('public_announcements').insert({...payload,created_by:currentPersonId});
    button.disabled = false;
    if (result.error) { status.textContent = 'Save failed: ' + result.error.message; return; }
    status.textContent = publish ? 'Announcement published. It is now available in the LMS.' : 'Draft saved.';
    resetForm();
    await load();
  });

  $('publicAnnouncementCancel').addEventListener('click', resetForm);
  $('publicAnnouncementRefresh').addEventListener('click', load);
  client.auth.getSession().then(({data}) => initialize(data?.session || null));
  client.auth.onAuthStateChange((_event, session) => { Promise.resolve().then(() => initialize(session)); });
})();
