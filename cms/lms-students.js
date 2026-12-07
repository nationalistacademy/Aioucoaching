/* Read-only LMS student directory inside the CMS workspace.
 *
 * The student LMS runs on its own Supabase project, so the CMS cannot read it
 * with the CMS session. A staff member therefore connects with their own LMS
 * account for this tab only: the session is held in memory, never written to
 * localStorage/sessionStorage and never sent to the CMS database. Every query
 * is still filtered by the LMS project's Row Level Security policies, which
 * only expose the full roster to LMS admin/teacher accounts.
 */
(function () {
  'use strict';

  const cfg = { url: window.AIOU_LMS_STUDENTS_URL, key: window.AIOU_LMS_STUDENTS_KEY };
  const $ = (id) => document.getElementById(id);
  const STAFF_ROLES = ['admin', 'teacher'];

  let client = null;
  let signedInAs = '';
  let roster = [];
  let connected = false;

  const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[char]));

  const setStatus = (message, isError = false) => {
    const box = $('lmsConnectStatus');
    if (!box) return;
    box.textContent = message;
    box.style.color = isError ? '#b91c1c' : '';
  };

  const showConnectedUi = (yes) => {
    $('lmsConnectForm').classList.toggle('hidden', yes);
    $('lmsDisconnect').classList.toggle('hidden', !yes);
    $('lmsStudentsArea').classList.toggle('hidden', !yes);
    ['lmsEmail', 'lmsPassword'].forEach((id) => { if (yes && $(id)) $(id).value = ''; });
  };

  const resetClient = async () => {
    if (client) {
      try { await client.auth.signOut({ scope: 'local' }); } catch (_) { /* local only */ }
    }
    client = null;
    roster = [];
    connected = false;
    signedInAs = '';
    showConnectedUi(false);
    $('lmsStudentStats').innerHTML = '';
    $('lmsStudentTable').innerHTML = '<div class="empty">Connect to load students.</div>';
    setStatus('Not connected.');
  };

  function getClient() {
    if (!window.supabase?.createClient) throw new Error('Supabase library load nahi hui. Page refresh karein.');
    if (!cfg.url || !cfg.key) throw new Error('LMS configuration missing. Contact the administrator.');
    if (!client) {
      client = window.supabase.createClient(cfg.url, cfg.key, {
        auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false }
      });
    }
    return client;
  }

  function renderStats(rows) {
    const withId = rows.filter((row) => row.student_id).length;
    const programmes = new Set(rows.map((row) => row.programme).filter(Boolean));
    const records = rows.reduce((total, row) => total + row.records, 0);
    $('lmsStudentStats').innerHTML = [
      ['LMS students', rows.length],
      ['With student ID', withId],
      ['Programmes', programmes.size],
      ['Course records', records]
    ].map(([label, value]) =>
      '<div class="card"><span>' + esc(label) + '</span><strong>' + esc(value) + '</strong></div>'
    ).join('');
  }

  function renderTable(rows) {
    const box = $('lmsStudentTable');
    if (!rows.length) {
      box.innerHTML = '<div class="empty">LMS ne is account ke liye koi student record return nahi kiya. Ya to koi student registered nahi hai, ya aapka LMS account staff role (`admin` / `teacher`) ke baghair hai.</div>';
      return;
    }
    box.innerHTML =
      '<table class="table table-hover align-middle"><thead><tr>' +
      '<th>Student</th><th>Student ID</th><th>Programme</th><th>Semesters</th><th>Course records</th><th>Enrollments</th><th>Joined</th>' +
      '</tr></thead><tbody>' +
      rows.map((row) =>
        '<tr><td><strong>' + esc(row.full_name || 'Unnamed student') + '</strong></td>' +
        '<td>' + esc(row.student_id || '—') + '</td>' +
        '<td>' + esc(row.programme || '—') + '</td>' +
        '<td>' + esc(row.semesters) + '</td>' +
        '<td>' + esc(row.records) + '</td>' +
        '<td>' + esc(row.enrollments) + '</td>' +
        '<td>' + esc(row.joined) + '</td></tr>'
      ).join('') +
      '</tbody></table>';
  }

  function applyFilter() {
    const term = ($('lmsStudentFilter')?.value || '').trim().toLowerCase();
    const rows = !term ? roster : roster.filter((row) =>
      [row.full_name, row.student_id, row.programme]
        .some((value) => String(value || '').toLowerCase().includes(term))
    );
    renderStats(rows);
    renderTable(rows);
  }

  async function loadRoster() {
    const db = getClient();
    $('lmsStudentTable').innerHTML = '<div class="empty">Loading students from the LMS…</div>';
    try {
      const [profileRes, semesterRes, recordRes, enrollRes] = await Promise.all([
        db.from('profiles').select('id,full_name,student_id,programme,role,created_at').order('created_at', { ascending: false }).limit(1000),
        db.from('semesters').select('id,user_id').limit(3000),
        db.from('academic_records').select('id,user_id').limit(3000),
        db.from('enrollments').select('id,student_id,status').limit(3000)
      ]);

      if (profileRes.error) {
        setStatus('LMS ne access refuse kiya: ' + profileRes.error.message, true);
        renderStats([]);
        renderTable([]);
        return;
      }

      const countBy = (rows, key) => {
        const map = new Map();
        (rows || []).forEach((row) => map.set(row[key], (map.get(row[key]) || 0) + 1));
        return map;
      };
      const semesterCounts = countBy(semesterRes.data, 'user_id');
      const recordCounts = countBy(recordRes.data, 'user_id');
      const enrollCounts = countBy(enrollRes.data, 'student_id');

      roster = (profileRes.data || [])
        .filter((profile) => !STAFF_ROLES.includes(String(profile.role || '').toLowerCase()))
        .map((profile) => ({
          full_name: profile.full_name,
          student_id: profile.student_id,
          programme: profile.programme,
          semesters: semesterCounts.get(profile.id) || 0,
          records: recordCounts.get(profile.id) || 0,
          enrollments: enrollCounts.get(profile.id) || 0,
          joined: profile.created_at ? new Date(profile.created_at).toLocaleDateString() : '—'
        }));

      const notes = [semesterRes, recordRes, enrollRes].filter((result) => result.error).length;
      setStatus('Connected as ' + signedInAs + ' · read only' + (notes ? ' · kuch related tables visible nahi hain' : ''));
      applyFilter();
    } catch (error) {
      setStatus('LMS data load nahi ho saka: ' + (error?.message || 'unknown error'), true);
    }
  }

  async function connect(event) {
    event.preventDefault();
    const button = $('lmsConnectBtn');
    const email = $('lmsEmail').value.trim();
    const password = $('lmsPassword').value;
    if (!email || !password) { setStatus('LMS email aur password dono darkarein.', true); return; }

    button.disabled = true;
    button.textContent = 'Connecting…';
    setStatus('LMS se secure sign-in ho raha hai…');
    try {
      const db = getClient();
      const { data, error } = await db.auth.signInWithPassword({ email, password });
      if (error) throw error;
      if (!data?.session) throw new Error('LMS sign-in ne koi session return nahi kiya.');

      const { data: profile } = await db.from('profiles').select('full_name,role').eq('id', data.user.id).maybeSingle();
      const role = String(profile?.role || '').toLowerCase();
      signedInAs = profile?.full_name || data.user.email || 'LMS user';
      connected = true;
      showConnectedUi(true);
      $('lmsPassword').value = '';
      if (!STAFF_ROLES.includes(role)) {
        setStatus('Signed in, lekin is LMS account ka staff role nahi hai. LMS policies sirf apna record dikhayengi.', true);
      } else {
        setStatus('Connected as ' + signedInAs + ' · read only');
      }
      await loadRoster();
    } catch (error) {
      connected = false;
      showConnectedUi(false);
      setStatus('LMS connect nahi ho saka: ' + (error?.message || 'please try again.'), true);
      $('lmsPassword').value = '';
    } finally {
      button.disabled = false;
      button.textContent = 'Connect to LMS';
    }
  }

  function init() {
    const form = $('lmsConnectForm');
    if (!form || form.dataset.wired === 'true') return;
    form.dataset.wired = 'true';
    form.addEventListener('submit', connect);
    $('lmsDisconnect').addEventListener('click', () => { resetClient(); });
    $('lmsStudentsRefresh').addEventListener('click', () => { if (connected) loadRoster(); });
    $('lmsStudentFilter').addEventListener('input', applyFilter);
  }

  window.AIOU_LMS_STUDENTS = {
    show() {
      init();
      if (connected) loadRoster();
      else { showConnectedUi(false); $('lmsEmail')?.focus(); }
    },
    reset: resetClient
  };
})();
