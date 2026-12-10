/* Read-only public announcements feed from the CMS Supabase project. */
(() => {
  const list = document.getElementById('cmsAnnouncementsList');
  if (!list || !window.AIOU_CMS_ANNOUNCEMENTS_URL || !window.AIOU_CMS_ANNOUNCEMENTS_KEY) return;

  // No request is made while the feed is disabled: querying a relation the CMS
  // project does not have yet only produces a 404 in every student's console.
  // The panel is hidden instead of shown empty.
  if (!window.AIOU_CMS_ANNOUNCEMENTS_ENABLED) {
    const panel = document.getElementById('announcements');
    if (panel) panel.style.display = 'none';
    return;
  }
  // Reuse the SDK booted by supabase-config.js (it has a CDN fallback), so this
  // feed does not depend on the CDN's browser global existing.
  let client = null;
  async function getCmsClient() {
    if (client) return client;
    if (window.AIOU_SUPABASE_READY) await window.AIOU_SUPABASE_READY;
    const sdk = window.AIOU_SUPABASE_SDK || window.supabase;
    if (!sdk || typeof sdk.createClient !== 'function') return null;
    client = sdk.createClient(window.AIOU_CMS_ANNOUNCEMENTS_URL, window.AIOU_CMS_ANNOUNCEMENTS_KEY, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false }
    });
    return client;
  }
  const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const safeUrl = value => {
    if (!value) return '';
    const text = String(value).trim();
    if (/^https:\/\//i.test(text)) { try { const u = new URL(text); return u.protocol === 'https:' ? u.href : ''; } catch (_) { return ''; } }
    return /^\/(?!\/)[a-zA-Z0-9/_#?=&.%+-]*$/.test(text) ? text : '';
  };
  const setStatus = (message, error = false) => {
    list.innerHTML = '<div class="cms-announcement-state'+(error?' is-error':'')+'">'+esc(message)+(error?' <button type="button" id="retryCmsAnnouncements">Retry</button>':'')+'</div>';
    document.getElementById('retryCmsAnnouncements')?.addEventListener('click', load);
  };
  function render(rows) {
    const count = document.getElementById('announcementCount');
    if (count) count.textContent = String(rows.length); const stat = document.getElementById('announcementStat'); if (stat) stat.textContent = String(rows.length);
    if (!rows.length) { setStatus('There are no published announcements right now. Please check again later.'); return; }
    list.innerHTML = rows.map(row => {
      const action = safeUrl(row.action_url);
      const external = action.startsWith('https://');
      return '<article class="cms-announcement-card"><div class="cms-announcement-meta"><span class="cms-announcement-category">'+esc(row.category)+'</span><span class="cms-announcement-priority priority-'+esc(row.severity)+'">'+esc(row.severity)+'</span><time>'+esc(new Date(row.published_at).toLocaleDateString(undefined,{day:'numeric',month:'short',year:'numeric'}))+'</time></div><h3>'+esc(row.title)+'</h3>'+(row.summary?'<p class="cms-announcement-summary">'+esc(row.summary)+'</p>':'')+'<details><summary>Read announcement</summary><p class="cms-announcement-body">'+esc(row.body)+'</p></details>'+(action?'<a class="cms-announcement-link" href="'+esc(action)+'" '+(external?'target="_blank" rel="noopener noreferrer"':'')+'>Open related resource <span aria-hidden="true">→</span></a>':'')+'</article>';
    }).join('');
  }
  async function load() {
    setStatus('Loading latest CMS announcements…');
    const cms = await getCmsClient();
    if (!cms) { setStatus('CMS announcements are temporarily unavailable. Please try again.', true); return; }
    const now = new Date().toISOString();
    const {data,error} = await cms.from('public_announcements')
      .select('id,title,summary,body,category,severity,action_url,published_at,expires_at')
      .eq('is_published',true).lte('published_at',now)
      .or('expires_at.is.null,expires_at.gt.'+now)
      .order('published_at',{ascending:false}).limit(8);
    if (error) { setStatus('CMS announcements are temporarily unavailable. Please try again.',true); console.error('CMS announcements feed:',error.message); return; }
    render(data || []);
  }
  load();
})();
