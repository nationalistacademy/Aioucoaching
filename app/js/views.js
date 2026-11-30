/* Views for the coaching workspace. Plain template strings, no framework, no build step. */

import * as api from './data.js';
import { prefs, setTheme, setAccent, THEMES, ACCENTS } from './theme.js';
import { downloadCsv, downloadJson, fileStamp, slug } from './csv.js';

const flash = (text, tone = 'ok') => window.dispatchEvent(new CustomEvent('app:flash', { detail: { text, tone } }));

export const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const money = (value) => 'Rs ' + Number(value || 0).toLocaleString('en-PK', { maximumFractionDigits: 0 });
const pct = (value) => (value === null || value === undefined ? '—' : Math.round(value) + '%');
const dateLabel = (value) => (value ? new Date(value).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '—');
const localISO = (date) => new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
const todayStr = () => localISO(new Date());

const statusBadge = (status) => {
  const map = { paid: 'ok', present: 'ok', verified: 'ok', received: 'ok', completed: 'info', partial: 'warn', late: 'warn', pending: 'warn', issued: 'neutral', scheduled: 'info', absent: 'bad', rejected: 'bad', cancelled: 'bad' };
  return `<span class="badge ${map[status] || 'neutral'}">${esc(status)}</span>`;
};

const empty = (text) => `<p class="empty">${esc(text)}</p>`;

const canManage = () => ['admin', 'principal', 'coordinator'].includes(api.role());
const canEnterMarks = () => ['admin', 'principal', 'coordinator', 'teacher'].includes(api.role());
const canHandleMoney = () => ['admin', 'principal', 'accounts'].includes(api.role());

function guard(root, allowed, message) {
  if (allowed) return false;
  root.innerHTML = `<div class="card"><h2>Not available for this role</h2><p class="sub">${esc(message)}</p>
    <p class="muted">Signed in as <strong>${esc(api.role())}</strong>. Switch role in Settings to try this module in demo mode.</p></div>`;
  return true;
}

/* ------------------------------------------------------------------ dashboard */

async function dashboard(root) {
  const today = todayStr();
  const [stats, invoices, sections] = await Promise.all([api.stats(), api.listInvoices(), api.listSections()]);

  // One row per class, with today's register state. A section that cannot be read
  // (missing policy in live mode) shows as unavailable instead of breaking the desk.
  const register = await Promise.all(sections.slice(0, 6).map(async (section) => {
    try {
      const rows = await api.attendanceFor(section.id, today);
      return { section, total: rows.length, marked: rows.filter((r) => r.saved).length };
    } catch {
      return { section, total: null, marked: null };
    }
  }));

  const open = invoices.filter((i) => i.balance > 0);
  const overdue = open
    .filter((i) => i.due_date && i.due_date < today)
    .sort((a, b) => String(a.due_date).localeCompare(String(b.due_date)));
  const dueToday = open.filter((i) => i.due_date === today);
  const unmarked = register.filter((row) => row.total && row.marked === 0);
  const nothingPending = !unmarked.length && !overdue.length && !dueToday.length;

  const registerState = (row) => {
    if (row.total === null) return '<span class="muted">unavailable</span>';
    if (!row.total) return '<span class="muted">no students</span>';
    if (row.marked === row.total) return '<span class="badge ok">marked</span>';
    if (row.marked) return `<span class="muted">${row.marked}/${row.total} marked</span>`;
    return '<span class="badge warn">not marked</span>';
  };

  const registerLink = (row) => {
    const done = row.total && row.marked === row.total;
    const action = done ? 'Review' : 'Mark';
    return `<a href="#/attendance?section=${encodeURIComponent(row.section.id)}" aria-label="${action} attendance for ${esc(row.section.label)}">${action}</a>`;
  };

  root.innerHTML = `
    <div class="desk">
      <div class="stack">
        <section class="card">
          <div class="card-head">
            <div><h2>Today's register</h2><p class="sub">${dateLabel(today)} · ${sections.length} ${sections.length === 1 ? 'class' : 'classes'} in this session</p></div>
            <a class="btn secondary small" href="#/attendance">Open attendance</a>
          </div>
          <div class="table-wrap">
            <table>
              <thead><tr><th>Class</th><th>Shift</th><th class="num">Students</th><th>Register</th><th></th></tr></thead>
              <tbody>
                ${register.map((row) => `<tr>
                  <td><strong>${esc(row.section.label)}</strong><br><span class="muted">${esc(row.section.programme_title || '—')}</span></td>
                  <td>${esc(row.section.shift)}</td>
                  <td class="num">${row.total === null ? '—' : row.total}</td>
                  <td>${registerState(row)}</td>
                  <td class="right">${registerLink(row)}</td>
                </tr>`).join('') || `<tr><td colspan="5">${empty('No classes in this session yet — add one from Admissions.')}</td></tr>`}
              </tbody>
            </table>
          </div>
          ${sections.length > 6 ? `<p class="muted" style="margin:10px 0 0;font-size:12.5px">Showing 6 of ${sections.length} classes.</p>` : ''}
        </section>

        <section class="card">
          <div class="card-head"><div><h2>Latest invoices</h2><p class="sub">Newest first, with the balance still owed.</p></div><a class="btn secondary small" href="#/fees">Fees desk</a></div>
          <div class="table-wrap">
            <table>
              <thead><tr><th>Invoice</th><th>Student</th><th class="num">Balance</th><th>Status</th></tr></thead>
              <tbody>
                ${invoices.slice(0, 6).map((inv) => `<tr>
                  <td class="mono">${esc(inv.invoice_no)}</td>
                  <td>${esc(inv.full_name)}<br><span class="muted mono">${esc(inv.roll_no)}</span></td>
                  <td class="num">${money(inv.balance)}</td>
                  <td>${statusBadge(inv.status)}</td>
                </tr>`).join('') || `<tr><td colspan="4">${empty('No invoices yet.')}</td></tr>`}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      <aside class="stack">
        <section class="card">
          <h2>Needs attention</h2>
          <p class="sub">Pulled from today's registers and open invoices.</p>
          ${nothingPending
            ? '<p class="muted" style="margin:0">All clear — every register is marked and no invoice is overdue.</p>'
            : `<ul class="checklist">
                ${unmarked.length ? `<li><a href="#/attendance">${unmarked.length} ${unmarked.length === 1 ? 'register' : 'registers'} not marked</a><span class="muted">${unmarked.map((row) => esc(row.section.label)).join(' · ')}</span></li>` : ''}
                ${overdue.length ? `<li><a href="#/fees">${overdue.length} ${overdue.length === 1 ? 'invoice' : 'invoices'} overdue</a><span class="muted">oldest due ${dateLabel(overdue[0].due_date)}</span></li>` : ''}
                ${dueToday.length ? `<li><a href="#/fees">${dueToday.length} ${dueToday.length === 1 ? 'invoice' : 'invoices'} due today</a></li>` : ''}
              </ul>`}
        </section>

        <section class="card">
          <h2>Desk totals</h2>
          <p class="sub">Session to date.</p>
          <div class="stat-line"><span>Active students</span><strong>${stats.active}<span class="muted"> / ${stats.students}</span></strong></div>
          <div class="stat-line"><span>Attendance, 7 days</span><strong>${pct(stats.attendanceRate)}</strong></div>
          <div class="stat-line"><span>Collected</span><strong>${money(stats.collected)}</strong></div>
          <div class="stat-line"><span>Outstanding</span><strong>${money(stats.outstanding)}</strong></div>
          <div class="stat-line"><span>Open invoices</span><strong>${open.length}</strong></div>
          ${stats.staffCount === null ? '' : `<div class="stat-line"><span>Staff</span><strong>${stats.staffCount}</strong></div>`}
        </section>

        <section class="card">
          <h2>Common tasks</h2>
          <div class="actions">
            <a class="btn secondary small" href="#/admissions">Admit a student</a>
            <a class="btn secondary small" href="#/results">Enter results</a>
          </div>
        </section>
      </aside>
    </div>`;
}

/* ------------------------------------------------------------------ admissions */

async function admissions(root) {
  if (guard(root, canManage(), 'Admissions is for admin, principal and coordinator roles.')) return;
  const [sections, programmes, sessions, staff] = await Promise.all([
    api.listSections(), api.listProgrammes(), api.listSessions(), api.staffList ? api.staffList() : Promise.resolve([]),
  ]);
  const currentSection = sections[0]?.id || '';

  root.innerHTML = `
    <div class="card">
      <div class="card-head">
        <div><h2>Students</h2><p class="sub">Search the register or filter by class.</p></div>
        <div class="actions">
          <button class="btn secondary small" id="toggle-add">Admit a student</button>
        </div>
      </div>
      <form class="toolbar" id="student-filter">
        <div class="field"><label for="f-section">Class</label>
          <select id="f-section" name="section_id"><option value="">All classes</option>
            ${sections.map((s) => `<option value="${esc(s.id)}">${esc(s.label)} · ${esc(s.shift)}</option>`).join('')}
          </select>
        </div>
        <div class="field" style="flex:1;min-width:200px"><label for="f-search">Search</label>
          <input id="f-search" name="search" type="search" autocomplete="off" placeholder="Name, roll no. or phone…">
        </div>
        <button class="btn" type="submit">Apply</button>
      </form>
      <div class="table-wrap" id="student-table"></div>
    </div>

    <div class="card" id="add-card" hidden>
      <h2>Admit a student</h2>
      <p class="sub">Creates a person, a student record and a class enrolment in one go.</p>
      <form id="add-form" class="stack">
        <div class="grid three">
          <div class="field"><label for="a-name">Full name *</label><input id="a-name" name="full_name" required autocomplete="name" placeholder="e.g. Ali Khan…"></div>
          <div class="field"><label for="a-father">Father / guardian name</label><input id="a-father" name="father_name" autocomplete="off" placeholder="e.g. Ahmed Khan…"></div>
          <div class="field"><label for="a-roll">Roll number *</label><input id="a-roll" name="roll_no" required autocomplete="off" spellcheck="false" placeholder="e.g. BSCS-26-005…"></div>
          <div class="field"><label for="a-phone">Phone</label><input id="a-phone" name="phone" type="tel" autocomplete="off" placeholder="e.g. 0300-0000000…"></div>
          <div class="field"><label for="a-cnic">CNIC</label><input id="a-cnic" name="cnic" inputmode="numeric" autocomplete="off" spellcheck="false" placeholder="e.g. 35202-0000000-0…"></div>
          <div class="field"><label for="a-programme">Programme *</label>
            <select id="a-programme" name="programme_id" required>${programmes.map((p) => `<option value="${esc(p.id)}">${esc(p.code)} — ${esc(p.title)}</option>`).join('')}</select>
          </div>
          <div class="field"><label for="a-session">Session *</label>
            <select id="a-session" name="session_id" required>${sessions.map((s) => `<option value="${esc(s.id)}" ${s.is_current ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}</select>
          </div>
          <div class="field"><label for="a-section">Class</label>
            <select id="a-section" name="section_id"><option value="">Assign later</option>${sections.map((s) => `<option value="${esc(s.id)}">${esc(s.label)}</option>`).join('')}</select>
          </div>
        </div>
        <div class="actions">
          <button class="btn" type="submit">Save student</button>
          <button class="btn secondary" type="button" id="cancel-add">Cancel</button>
        </div>
      </form>
    </div>

    <div class="card">
      <h2>Classes and staff</h2>
      <p class="sub">Sections for the current session, with headcount.</p>
      <div class="table-wrap">
        <table>
          <thead><tr><th>Class</th><th>Programme</th><th>Shift</th><th>Room</th><th class="num">Capacity</th><th class="num">Enrolled</th></tr></thead>
          <tbody id="class-rows"></tbody>
        </table>
      </div>
      ${staff.length ? `<div class="sep"></div><p class="muted" style="font-size:12.5px">${staff.length} staff on record.</p>` : ''}
    </div>`;

  const table = root.querySelector('#student-table');
  const classRows = root.querySelector('#class-rows');

  const drawStudents = async (sectionId = '', search = '') => {
    table.innerHTML = `<p class="empty">Loading…</p>`;
    const [students, summary] = await Promise.all([api.listStudents({ sectionId, search }), sectionId ? api.attendanceSummary(sectionId) : Promise.resolve(new Map())]);
    if (!students.length) { table.innerHTML = empty('No students matched.'); return; }
    table.innerHTML = `<table>
      <thead><tr><th>Roll</th><th>Student</th><th>Class</th><th>Phone</th><th class="num">Attendance</th><th>Status</th></tr></thead>
      <tbody>${students.map((s) => {
        const att = summary.get(s.id);
        return `<tr>
          <td class="mono">${esc(s.roll_no)}</td>
          <td><strong>${esc(s.full_name)}</strong><br><span class="muted">${esc(s.father_name || '')}</span></td>
          <td>${esc(s.section_label || '—')}</td>
          <td class="mono">${esc(s.phone || '—')}</td>
          <td class="num">${att && att.total ? pct((att.present / att.total) * 100) : '—'}</td>
          <td>${statusBadge(s.status)}</td>
        </tr>`;
      }).join('')}</tbody></table>`;
  };

  const drawClasses = async () => {
    const counts = new Map(await Promise.all(sections.map(async (s) => [s.id, (await api.listStudents({ sectionId: s.id })).length])));
    classRows.innerHTML = sections.map((s) => `<tr>
      <td><strong>${esc(s.label)}</strong></td>
      <td>${esc(s.programme_title || '')}</td>
      <td>${esc(s.shift)}</td>
      <td class="mono">${esc(s.room || '—')}</td>
      <td class="num">${esc(s.capacity ?? '—')}</td>
      <td class="num">${counts.get(s.id) || 0}</td>
    </tr>`).join('') || `<tr><td colspan="6">${empty('No classes defined.')}</td></tr>`;
  };

  await Promise.all([drawStudents(), drawClasses()]);

  root.querySelector('#student-filter').addEventListener('submit', (e) => {
    e.preventDefault();
    drawStudents(root.querySelector('#f-section').value, root.querySelector('#f-search').value.trim());
  });

  const addCard = root.querySelector('#add-card');
  root.querySelector('#toggle-add').addEventListener('click', () => { addCard.hidden = !addCard.hidden; addCard.scrollIntoView({ block: 'nearest' }); });
  root.querySelector('#cancel-add').addEventListener('click', () => { addCard.hidden = true; });

  root.querySelector('#add-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = e.submitter || e.target.querySelector('button[type=submit]');
    btn.disabled = true;
    try {
      await api.addStudent({
        fullName: root.querySelector('#a-name').value,
        fatherName: root.querySelector('#a-father').value,
        rollNo: root.querySelector('#a-roll').value,
        phone: root.querySelector('#a-phone').value,
        cnic: root.querySelector('#a-cnic').value,
        programmeId: root.querySelector('#a-programme').value,
        sessionId: root.querySelector('#a-session').value,
        sectionId: root.querySelector('#a-section').value,
      });
      window.dispatchEvent(new CustomEvent('app:flash', { detail: { text: 'Student admitted.', tone: 'ok' } }));
      window.dispatchEvent(new CustomEvent('app:rerender'));
    } catch (err) {
      window.dispatchEvent(new CustomEvent('app:flash', { detail: { text: err.message, tone: 'error' } }));
    } finally {
      btn.disabled = false;
    }
  });
}

/* ------------------------------------------------------------------ attendance */

async function attendance(root) {
  const sections = await api.listSections();
  if (!sections.length) { root.innerHTML = empty('No classes defined yet.'); return; }
  const requested = new URLSearchParams(location.hash.split('?')[1] || '').get('section');
  const section = sections.find((s) => s.id === requested) || sections[0];

  root.innerHTML = `
    <div class="card">
      <div class="card-head">
        <div><h2>Daily attendance</h2><p class="sub">One row per student, period 0 (full day). Duplicates are prevented by the schema, not by this screen.</p></div>
      </div>
      <form class="toolbar" id="att-filter">
        <div class="field"><label for="att-section">Class</label>
          <select id="att-section" name="section_id">${sections.map((s) => `<option value="${esc(s.id)}" ${s.id === section.id ? 'selected' : ''}>${esc(s.label)} · ${esc(s.shift)}</option>`).join('')}</select>
        </div>
        <div class="field"><label for="att-date">Date</label><input id="att-date" name="date" type="date" value="${todayStr()}" max="${todayStr()}"></div>
        <button class="btn" type="submit">Load</button>
        <button class="btn secondary" type="button" id="mark-all">Mark all present</button>
      </form>
      <div class="table-wrap" id="att-table"></div>
      <div class="actions" style="margin-top:12px">
        <button class="btn" id="att-save" disabled>Save attendance</button>
        <button class="btn secondary" id="att-export" type="button">Export register CSV</button>
        <span class="muted" id="att-hint" aria-live="polite" style="font-size:12.5px"></span>
      </div>
    </div>

    <div class="card">
      <div class="card-head">
        <div><h2>Class summary</h2><p class="sub">Attendance percentage per student across all saved days.</p></div>
        <div class="actions"><button class="btn secondary small" id="att-summary-export" type="button">Export summary CSV</button></div>
      </div>
      <div class="table-wrap" id="att-summary"></div>
    </div>`;

  const table = root.querySelector('#att-table');
  let rows = [];
  let current = { sectionId: section.id, date: todayStr() };
  let currentLabel = section.label;

  const draw = async () => {
    table.innerHTML = `<p class="empty">Loading…</p>`;
    rows = await api.attendanceFor(current.sectionId, current.date);
    if (!rows.length) { table.innerHTML = empty('This class has no students.'); return; }
    table.innerHTML = `<table>
      <thead><tr><th>Roll</th><th>Student</th><th>Status</th><th>Saved</th></tr></thead>
      <tbody>${rows.map((r, i) => `<tr>
        <td class="mono">${esc(r.rollNo)}</td>
        <td>${esc(r.name)}</td>
        <td><select data-i="${i}" aria-label="Attendance for ${esc(r.name)}">
          ${['present', 'absent', 'late', 'leave', 'excused'].map((s) => `<option value="${s}" ${r.status === s ? 'selected' : ''}>${s}</option>`).join('')}
        </select></td>
        <td>${r.saved ? statusBadge(r.status) : '<span class="muted">not saved</span>'}</td>
      </tr>`).join('')}</tbody></table>`;
    root.querySelector('#att-save').disabled = false;
    root.querySelector('#att-hint').textContent = `${rows.length} students · ${dateLabel(current.date)}`;
    table.querySelectorAll('select').forEach((sel) => sel.addEventListener('change', () => {
      rows[Number(sel.dataset.i)].status = sel.value;
    }));
  };

  const drawSummary = async () => {
    const [students, summary] = await Promise.all([api.listStudents({ sectionId: current.sectionId }), api.attendanceSummary(current.sectionId)]);
    const rowsHtml = students.map((s) => {
      const a = summary.get(s.id) || { present: 0, total: 0 };
      const rate = a.total ? Math.round((a.present / a.total) * 100) : null;
      return `<tr><td class="mono">${esc(s.roll_no)}</td><td>${esc(s.full_name)}</td>
        <td class="num">${a.present}/${a.total}</td>
        <td class="num">${pct(rate)}</td>
        <td>${rate === null ? '' : rate < 75 ? statusBadge('absent') : statusBadge('present')}</td></tr>`;
    }).join('');
    root.querySelector('#att-summary').innerHTML = rowsHtml
      ? `<table><thead><tr><th>Roll</th><th>Student</th><th class="num">Present</th><th class="num">Rate</th><th>Below 75%</th></tr></thead><tbody>${rowsHtml}</tbody></table>`
      : empty('No students in this class.');
  };

  await Promise.all([draw(), drawSummary()]);

  root.querySelector('#att-filter').addEventListener('submit', (e) => {
    e.preventDefault();
    current = { sectionId: root.querySelector('#att-section').value, date: root.querySelector('#att-date').value };
    currentLabel = sections.find((s) => s.id === current.sectionId)?.label || current.sectionId;
    Promise.all([draw(), drawSummary()]);
  });

  root.querySelector('#mark-all').addEventListener('click', () => {
    rows.forEach((r) => { r.status = 'present'; });
    table.querySelectorAll('select').forEach((sel) => { sel.value = 'present'; });
  });

  root.querySelector('#att-save').addEventListener('click', async (e) => {
    e.target.disabled = true;
    try {
      await api.saveAttendance(current.sectionId, current.date, rows);
      window.dispatchEvent(new CustomEvent('app:flash', { detail: { text: `Attendance saved for ${rows.length} students.`, tone: 'ok' } }));
      await Promise.all([draw(), drawSummary()]);
    } catch (err) {
      window.dispatchEvent(new CustomEvent('app:flash', { detail: { text: err.message, tone: 'error' } }));
    } finally {
      e.target.disabled = false;
    }
  });

  root.querySelector('#att-export').addEventListener('click', () => {
    if (!rows.length) { flash('Nothing to export — load a class first.', 'warn'); return; }
    downloadCsv(
      `attendance-${slug(currentLabel)}-${current.date}.csv`,
      ['Date', 'Class', 'Roll no', 'Student', 'Status', 'Saved'],
      rows.map((r) => [current.date, currentLabel, r.rollNo, r.name, r.status, r.saved ? 'yes' : 'no']),
    );
    flash(`Register exported for ${currentLabel} · ${dateLabel(current.date)}.`, 'ok');
  });

  root.querySelector('#att-summary-export').addEventListener('click', async (e) => {
    const btn = e.target;
    btn.disabled = true;
    try {
      const [students, summary] = await Promise.all([
        api.listStudents({ sectionId: current.sectionId }),
        api.attendanceSummary(current.sectionId),
      ]);
      if (!students.length) { flash('Nothing to export — this class has no students.', 'warn'); return; }
      downloadCsv(
        `attendance-summary-${slug(currentLabel)}.csv`,
        ['Class', 'Roll no', 'Student', 'Days present', 'Days recorded', 'Attendance %', 'Below 75%'],
        students.map((s) => {
          const a = summary.get(s.id) || { present: 0, total: 0 };
          const rate = a.total ? Math.round((a.present / a.total) * 100) : '';
          return [currentLabel, s.roll_no, s.full_name, a.present, a.total, rate, rate === '' ? '' : rate < 75 ? 'yes' : 'no'];
        }),
      );
      flash(`Summary exported for ${currentLabel}.`, 'ok');
    } catch (err) {
      flash(err.message, 'error');
    } finally {
      btn.disabled = false;
    }
  });
}

/* ------------------------------------------------------------------ fees */

async function fees(root) {
  if (guard(root, canHandleMoney(), 'The fees desk is for admin, principal and accounts roles.')) return;
  const [sections, sessions] = await Promise.all([api.listSections(), api.listSessions()]);
  const currentSession = sessions.find((s) => s.is_current) || sessions[0];

  root.innerHTML = `
    <div class="card">
      <div class="card-head"><div><h2>Invoices</h2><p class="sub">Balance comes from payment allocations, never from a stored total.</p></div></div>
      <form class="toolbar" id="inv-filter">
        <div class="field" style="flex:1;min-width:220px"><label for="inv-search">Search</label><input id="inv-search" name="search" type="search" autocomplete="off" placeholder="Student, roll no. or invoice…"></div>
        <button class="btn" type="submit">Search</button>
      </form>
      <div class="table-wrap" id="inv-table"></div>
    </div>

    <div class="grid two">
      <div class="card">
        <h2>Generate invoices</h2>
        <p class="sub">One invoice per active student in the chosen class.</p>
        <form id="gen-form" class="stack">
          <div class="field"><label for="g-section">Class</label>
            <select id="g-section" name="section_id" required>${sections.map((s) => `<option value="${esc(s.id)}">${esc(s.label)}</option>`).join('')}</select>
          </div>
          <div class="grid two">
            <div class="field"><label for="g-amount">Amount (PKR) *</label><input id="g-amount" name="amount" type="number" min="1" step="1" value="25000" required></div>
            <div class="field"><label for="g-due">Due date *</label><input id="g-due" name="due_date" type="date" required></div>
          </div>
          <button class="btn" type="submit">Generate</button>
        </form>
      </div>

      <div class="card">
        <h2>Record a payment</h2>
        <p class="sub">A receipt is issued first, then allocated to the invoice.</p>
        <form id="pay-form" class="stack">
          <div class="field"><label for="p-invoice">Invoice *</label><select id="p-invoice" name="invoice_id" required></select></div>
          <div class="grid two">
            <div class="field"><label for="p-amount">Amount *</label><input id="p-amount" name="amount" type="number" min="1" step="1" required></div>
            <div class="field"><label for="p-method">Method</label>
              <select id="p-method" name="method">${['cash', 'bank', 'jazzcash', 'easypaisa', 'card', 'other'].map((m) => `<option>${m}</option>`).join('')}</select>
            </div>
          </div>
          <div class="field"><label for="p-note">Note</label><input id="p-note" name="note" autocomplete="off" placeholder="Optional reference or remark…"></div>
          <button class="btn" type="submit">Record payment</button>
        </form>
      </div>
    </div>

    <div class="card">
      <div class="card-head">
        <div><h2>Ledger exports</h2><p class="sub">CSV files for Excel or Google Sheets. Invoices follow the search above; receipts are every receipt in the session.</p></div>
        <div class="actions">
          <button class="btn secondary small" id="exp-invoices" type="button">Invoices CSV</button>
          <button class="btn secondary small" id="exp-receipts" type="button">Receipts CSV</button>
        </div>
      </div>
      <p class="muted" style="font-size:12.5px;margin:0">A receipt is exported with the student it belongs to and how much of it has been allocated to invoices, so the file still balances after a part payment.</p>
    </div>`;

  const invTable = root.querySelector('#inv-table');
  const invSelect = root.querySelector('#p-invoice');
  let invoices = [];

  const draw = async (search = '') => {
    invTable.innerHTML = `<p class="empty">Loading…</p>`;
    invoices = await api.listInvoices({ search });
    invTable.innerHTML = invoices.length ? `<table>
      <thead><tr><th>Invoice</th><th>Student</th><th>Issued</th><th>Due</th><th class="num">Total</th><th class="num">Paid</th><th class="num">Balance</th><th>Status</th></tr></thead>
      <tbody>${invoices.map((i) => `<tr>
        <td class="mono">${esc(i.invoice_no)}</td>
        <td>${esc(i.full_name)}<br><span class="muted mono">${esc(i.roll_no)}</span></td>
        <td>${dateLabel(i.issue_date)}</td>
        <td>${dateLabel(i.due_date)}</td>
        <td class="num">${money(i.total_amount)}</td>
        <td class="num">${money(i.paid)}</td>
        <td class="num">${money(i.balance)}</td>
        <td>${statusBadge(i.status)}</td>
      </tr>`).join('')}</tbody></table>` : empty('No invoices matched.');

    const open = invoices.filter((i) => i.balance > 0);
    invSelect.innerHTML = open.length
      ? open.map((i) => `<option value="${esc(i.id)}" data-student="${esc(i.student_id)}" data-balance="${esc(i.balance)}">${esc(i.invoice_no)} · ${esc(i.full_name)} · ${money(i.balance)} due</option>`).join('')
      : '<option value="">No unpaid invoices</option>';
    if (open.length) root.querySelector('#p-amount').value = Math.round(open[0].balance);
  };

  await draw();
  root.querySelector('#g-due').value = localISO(new Date(Date.now() + 14 * 864e5));

  root.querySelector('#inv-filter').addEventListener('submit', (e) => {
    e.preventDefault();
    draw(root.querySelector('#inv-search').value.trim());
  });

  invSelect.addEventListener('change', () => {
    const opt = invSelect.selectedOptions[0];
    if (opt?.dataset.balance) root.querySelector('#p-amount').value = Math.round(Number(opt.dataset.balance));
  });

  root.querySelector('#gen-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = e.target.querySelector('button[type=submit]');
    btn.disabled = true;
    try {
      const count = await api.createInvoices({
        sectionId: root.querySelector('#g-section').value,
        sessionId: currentSession?.id,
        amount: root.querySelector('#g-amount').value,
        dueDate: root.querySelector('#g-due').value,
      });
      window.dispatchEvent(new CustomEvent('app:flash', { detail: { text: `${count} invoice(s) generated.`, tone: 'ok' } }));
      await draw();
    } catch (err) {
      window.dispatchEvent(new CustomEvent('app:flash', { detail: { text: err.message, tone: 'error' } }));
    } finally {
      btn.disabled = false;
    }
  });

  root.querySelector('#pay-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const opt = invSelect.selectedOptions[0];
    if (!opt?.value) { window.dispatchEvent(new CustomEvent('app:flash', { detail: { text: 'Choose an invoice first.', tone: 'warn' } })); return; }
    const amount = Number(root.querySelector('#p-amount').value);
    const balance = Number(opt.dataset.balance || 0);
    if (amount > balance) { window.dispatchEvent(new CustomEvent('app:flash', { detail: { text: 'A payment cannot exceed the invoice balance.', tone: 'error' } })); return; }
    const btn = e.target.querySelector('button[type=submit]');
    btn.disabled = true;
    try {
      const pay = await api.recordPayment({
        studentId: opt.dataset.student,
        invoiceId: opt.value,
        amount,
        method: root.querySelector('#p-method').value,
        note: root.querySelector('#p-note').value,
      });
      window.dispatchEvent(new CustomEvent('app:flash', { detail: { text: `Payment recorded — receipt ${pay.receipt_no || ''}`.trim(), tone: 'ok' } }));
      await draw();
    } catch (err) {
      window.dispatchEvent(new CustomEvent('app:flash', { detail: { text: err.message, tone: 'error' } }));
    } finally {
      btn.disabled = false;
    }
  });

  root.querySelector('#exp-invoices').addEventListener('click', () => {
    if (!invoices.length) { flash('Nothing to export — no invoices matched.', 'warn'); return; }
    downloadCsv(
      `fees-invoices-${fileStamp()}.csv`,
      ['Invoice no', 'Roll no', 'Student', 'Issued', 'Due', 'Total (PKR)', 'Paid (PKR)', 'Balance (PKR)', 'Status'],
      invoices.map((i) => [
        i.invoice_no, i.roll_no, i.full_name, i.issue_date || '', i.due_date || '',
        Number(i.total_amount || 0), Number(i.paid || 0), Number(i.balance || 0), i.status,
      ]),
    );
    flash(`${invoices.length} invoice(s) exported.`, 'ok');
  });

  root.querySelector('#exp-receipts').addEventListener('click', async (e) => {
    const btn = e.target;
    btn.disabled = true;
    try {
      const payments = await api.listPayments();
      if (!payments.length) { flash('Nothing to export — no receipts recorded yet.', 'warn'); return; }
      downloadCsv(
        `fees-receipts-${fileStamp()}.csv`,
        ['Receipt no', 'Date', 'Roll no', 'Student', 'Method', 'Amount (PKR)', 'Allocated (PKR)', 'Status', 'Note'],
        payments.map((p) => [
          p.receipt_no, String(p.paid_at || '').slice(0, 10), p.roll_no, p.full_name,
          p.payment_method, Number(p.amount || 0), Number(p.allocated || 0), p.status, p.note || '',
        ]),
      );
      flash(`${payments.length} receipt(s) exported.`, 'ok');
    } catch (err) {
      flash(err.message, 'error');
    } finally {
      btn.disabled = false;
    }
  });
}

/* ------------------------------------------------------------------ results */

async function results(root) {
  if (guard(root, canEnterMarks(), 'Results entry is for teaching and leadership roles.')) return;
  const exams = await api.listExams();
  if (!exams.length) { root.innerHTML = empty('No exams have been scheduled yet.'); return; }

  root.innerHTML = `
    <div class="card">
      <div class="card-head"><div><h2>Marks entry</h2><p class="sub">Published marks are immutable — the schema rejects edits after publication.</p></div></div>
      <form class="toolbar" id="res-filter">
        <div class="field" style="min-width:280px"><label for="r-exam">Exam</label>
          <select id="r-exam" name="exam_id">${exams.map((e) => `<option value="${esc(e.id)}">${esc(e.name)} · ${esc(e.section_label)} · ${esc(e.subject_label)}</option>`).join('')}</select>
        </div>
        <button class="btn" type="submit">Load</button>
      </form>
      <div class="table-wrap" id="marks-table"></div>
      <div class="actions" style="margin-top:12px">
        <button class="btn" id="marks-save" disabled>Save marks</button>
        <button class="btn secondary" id="marks-publish" disabled>Publish</button>
        <span class="muted" id="marks-hint" aria-live="polite" style="font-size:12.5px"></span>
      </div>
    </div>

    <div class="card">
      <h2>Approval flow</h2>
      <p class="sub">The schema, not this screen, is the gate.</p>
      <ol style="margin:0;padding-left:18px;font-size:13.5px;line-height:1.8">
        <li>Teacher drafts marks → <code>academic_submissions</code> keeps a <code>content_hash</code>.</li>
        <li>Coordinator verifies (self-approval is blocked by a trigger).</li>
        <li>Principal approves; the approved hash is recorded on the submission.</li>
        <li>Publish only when the principal's hash matches the current content hash.</li>
        <li>Editing after publication creates a new version and invalidates the old approval.</li>
      </ol>
    </div>`;

  const table = root.querySelector('#marks-table');
  let exam = exams[0];
  let rows = [];

  const draw = async () => {
    table.innerHTML = `<p class="empty">Loading…</p>`;
    rows = await api.marksFor(exam);
    if (!rows.length) { table.innerHTML = empty('No students in this class.'); return; }
    table.innerHTML = `<table>
      <thead><tr><th>Roll</th><th>Student</th><th class="num">Obtained</th><th class="num">Out of</th><th class="num">%</th><th>State</th></tr></thead>
      <tbody>${rows.map((r, i) => {
        const pctValue = r.obtained === '' ? null : (Number(r.obtained) / Number(exam.total_marks)) * 100;
        return `<tr>
          <td class="mono">${esc(r.rollNo)}</td>
          <td>${esc(r.name)}</td>
          <td class="num"><input type="number" min="0" max="${esc(exam.total_marks)}" step="0.5" value="${r.obtained}" data-i="${i}" aria-label="Marks for ${esc(r.name)}" ${r.published ? 'disabled' : ''} style="max-width:110px;text-align:right"></td>
          <td class="num">${esc(exam.total_marks)}</td>
          <td class="num">${pctValue === null ? '—' : Math.round(pctValue) + '%'}</td>
          <td>${r.published ? statusBadge('published') : '<span class="muted">draft</span>'}</td>
        </tr>`;
      }).join('')}</tbody></table>`;
    table.querySelectorAll('input').forEach((input) => input.addEventListener('input', () => {
      rows[Number(input.dataset.i)].obtained = input.value;
    }));
    root.querySelector('#marks-hint').textContent = `${exam.name} · ${exam.section_label} · ${exam.subject_label} · weightage ${exam.weightage ?? '—'}%`;
    root.querySelector('#marks-save').disabled = false;
    root.querySelector('#marks-publish').disabled = false;
  };

  await draw();

  root.querySelector('#res-filter').addEventListener('submit', (e) => {
    e.preventDefault();
    exam = exams.find((x) => x.id === root.querySelector('#r-exam').value) || exams[0];
    draw();
  });

  root.querySelector('#marks-save').addEventListener('click', async (e) => {
    e.target.disabled = true;
    try {
      const count = await api.saveMarks(exam, rows);
      window.dispatchEvent(new CustomEvent('app:flash', { detail: { text: `${count} mark(s) saved as draft.`, tone: 'ok' } }));
      await draw();
    } catch (err) {
      window.dispatchEvent(new CustomEvent('app:flash', { detail: { text: err.message, tone: 'error' } }));
    } finally {
      e.target.disabled = false;
    }
  });

  root.querySelector('#marks-publish').addEventListener('click', async (e) => {
    if (!window.confirm('Publish these marks? Published marks cannot be edited.')) return;
    e.target.disabled = true;
    try {
      await api.publishMarks(exam);
      window.dispatchEvent(new CustomEvent('app:flash', { detail: { text: 'Marks published.', tone: 'ok' } }));
      await draw();
    } catch (err) {
      window.dispatchEvent(new CustomEvent('app:flash', { detail: { text: err.message, tone: 'error' } }));
    } finally {
      e.target.disabled = false;
    }
  });
}

/* ------------------------------------------------------------------ parent portal */

async function parents(root) {
  const students = await api.listStudents();
  if (!students.length) { root.innerHTML = empty('No students on record.'); return; }

  root.innerHTML = `
    <div class="card">
      <div class="card-head"><div><h2>Guardian view</h2><p class="sub">Exactly what a verified guardian sees: attendance, marks and dues for one child.</p></div></div>
      <form class="toolbar" id="par-filter">
        <div class="field" style="min-width:280px"><label for="par-student">Child</label>
          <select id="par-student" name="student_id">${students.map((s) => `<option value="${esc(s.id)}">${esc(s.full_name)} · ${esc(s.roll_no)}</option>`).join('')}</select>
        </div>
        <button class="btn" type="submit">Load</button>
      </form>
      <div id="par-body"></div>
    </div>`;

  const body = root.querySelector('#par-body');

  const draw = async (studentId) => {
    body.innerHTML = `<p class="empty">Loading…</p>`;
    try {
      const data = await api.parentPortal(studentId);
      body.innerHTML = `
        <div class="grid three" style="margin-bottom:14px">
          <div class="kpi-card"><div class="label">Student</div><div class="value" style="font-size:17px">${esc(data.student.full_name)}</div><div class="note">${esc(data.student.roll_no)} · ${esc(data.student.section_label || '')}</div></div>
          <div class="kpi-card"><div class="label">Attendance</div><div class="value">${pct(data.attendance.rate)}</div><div class="note">${data.attendance.present}/${data.attendance.total} days</div></div>
          <div class="kpi-card"><div class="label">Dues</div><div class="value">${money(data.invoices.reduce((s, i) => s + Math.max(0, Number(i.total_amount) - Number(i.paid || 0)), 0))}</div><div class="note">${data.invoices.length} invoices</div></div>
        </div>
        <div class="grid two">
          <div class="card">
            <h2>Published results</h2>
            <p class="sub">Only published marks are visible to a guardian.</p>
            ${data.results.length ? `<table><thead><tr><th>Exam</th><th>Subject</th><th class="num">Marks</th></tr></thead><tbody>
              ${data.results.map((r) => `<tr><td>${esc(r.exam)}</td><td>${esc(r.subject)}</td><td class="num">${r.obtained}/${r.total}</td></tr>`).join('')}
            </tbody></table>` : empty('No published results yet.')}
          </div>
          <div class="card">
            <h2>Fee status</h2>
            <p class="sub">Issued invoices and what was received.</p>
            ${data.invoices.length ? `<table><thead><tr><th>Invoice</th><th>Due</th><th class="num">Balance</th><th>Status</th></tr></thead><tbody>
              ${data.invoices.map((i) => `<tr><td class="mono">${esc(i.invoice_no)}</td><td>${dateLabel(i.due_date)}</td><td class="num">${money(i.balance)}</td><td>${statusBadge(i.status)}</td></tr>`).join('')}
            </tbody></table>` : empty('No invoices issued.')}
          </div>
        </div>`;
    } catch (err) {
      body.innerHTML = `<p class="notice error">${esc(err.message)}</p>`;
    }
  };

  await draw(students[0].id);
  root.querySelector('#par-filter').addEventListener('submit', (e) => {
    e.preventDefault();
    draw(root.querySelector('#par-student').value);
  });
}

/* ------------------------------------------------------------------ settings */

async function settings(root) {
  const cfg = api.readConfig();
  const session = api.getSession();
  const roles = ['admin', 'principal', 'coordinator', 'teacher', 'accounts', 'student', 'guardian'];
  const canProbe = session.mode === 'live' && !!session.token;
  const { theme, accent } = prefs();
  const themeLabels = { system: 'Match device', light: 'Light', dark: 'Dark' };
  const accentLabels = { green: 'Green', blue: 'Blue', violet: 'Violet', amber: 'Amber' };

  root.innerHTML = `
    <div class="card">
      <h2>Connection</h2>
      <p class="sub">Point the workspace at your own Supabase project. Values stay in this browser only.</p>
      <form id="cfg-form" class="stack">
        <div class="field"><label for="c-url">Project URL</label><input id="c-url" name="url" type="url" autocomplete="off" placeholder="https://your-project.supabase.co" value="${esc(cfg.url)}"></div>
        <div class="field"><label for="c-key">Anon public key</label><input id="c-key" name="anon_key" type="password" autocomplete="off" placeholder="eyJhbGciOi…"><span class="hint">Public client key. Never paste a service-role key here.</span></div>
        <div class="actions">
          <button class="btn" type="submit">Save and reload</button>
          ${session.mode === 'live' ? '<button class="btn danger" type="button" id="cfg-clear">Disconnect</button>' : ''}
        </div>
      </form>
      <div class="sep"></div>
      <details class="help">
        <summary>What must be enabled in Supabase</summary>
        <ul style="margin:8px 0 0;padding-left:18px;line-height:1.8">
          <li>Run the migrations in <code>supabase/migrations/</code> in filename order.</li>
          <li>Expose the data schema (named <code>college</code> in Supabase) in Settings → API → Exposed schemas.</li>
          <li>Set each staff member's role in <code>app_metadata.role</code>; RLS reads it from the JWT.</li>
          <li>Auth → Email: turn off "Confirm email" for staff onboarding, or invite users.</li>
        </ul>
      </details>
    </div>

    <div class="card">
      <div class="card-head">
        <div><h2>Connection self-test</h2><p class="sub">Read-only probes: the session and its role, then one small query per table the modules use. Nothing is written.</p></div>
        <div class="actions"><button class="btn" id="run-test"${canProbe ? '' : ' disabled'}>Run self-test</button></div>
      </div>
      ${canProbe ? '' : '<p class="notice warn" style="margin:12px 0 0">Live sign-in needed. Connect a project in the card above and sign in — demo mode has nothing to probe.</p>'}
      <p id="test-summary" class="muted" aria-live="polite" style="font-size:12.5px;margin:12px 0 0"></p>
      <div class="table-wrap" id="test-results"></div>
    </div>

    <div class="card">
      <h2>Appearance</h2>
      <p class="sub">Theme and accent colour are saved in this browser only.</p>
      <div class="grid two">
        <div class="field"><label for="t-theme">Theme</label>
          <select id="t-theme" name="theme">
            ${THEMES.map((value) => `<option value="${value}" ${value === theme ? 'selected' : ''}>${themeLabels[value]}</option>`).join('')}
          </select>
        </div>
        <div class="field"><label for="t-accent">Accent colour</label>
          <select id="t-accent" name="accent">
            ${ACCENTS.map((value) => `<option value="${value}" ${value === accent ? 'selected' : ''}>${accentLabels[value]}</option>`).join('')}
          </select>
        </div>
      </div>
    </div>

    <div class="grid two">
      <div class="card">
        <h2>Session</h2>
        <p class="sub">${session.mode === 'demo' ? 'Demo mode — sample data in this browser, no network calls.' : 'Live mode — reads and writes go to your project.'}</p>
        <p style="margin:0 0 12px">Signed in as <strong>${esc(session.email || 'demo user')}</strong> · role <strong>${esc(api.role())}</strong></p>
        ${session.mode === 'demo' ? `
          <div class="field" style="max-width:280px"><label for="s-role">Demo role</label>
            <select id="s-role" name="role">${roles.map((r) => `<option ${r === api.role() ? 'selected' : ''}>${r}</option>`).join('')}</select>
          </div>` : ''}
      </div>

      <div class="card">
        <h2>Demo data</h2>
        <p class="sub">${session.mode === 'demo'
          ? 'Sample records stored in this browser: 9 students, 3 classes, invoices, attendance and 2 exams.'
          : 'Live mode — records live in your Supabase project, not in this browser. Backup and restore below only cover the sample workspace.'}</p>
        ${session.mode === 'demo' ? `
        <div class="actions">
          <button class="btn secondary" id="backup-demo" type="button">Download backup</button>
          <button class="btn secondary" id="restore-demo" type="button">Restore from backup</button>
          <input id="restore-file" type="file" accept="application/json,.json" hidden>
          <button class="btn secondary" id="reset-demo" type="button">Reset demo data</button>
        </div>` : ''}
        <p class="muted" style="font-size:12.5px;margin:12px 0 0">A backup is one JSON file with students, classes, invoices, payments, attendance and marks. Restoring or resetting replaces every demo record in this browser; neither ever touches a live project.</p>
        <p id="demo-error" class="notice error" role="alert" hidden style="margin:10px 0 0"></p>
      </div>
    </div>`;

  root.querySelector('#cfg-form').addEventListener('submit', (e) => {
    e.preventDefault();
    api.saveConfig({ url: root.querySelector('#c-url').value, anonKey: root.querySelector('#c-key').value });
    window.location.hash = '#/dashboard';
    window.location.reload();
  });

  root.querySelector('#cfg-clear')?.addEventListener('click', () => {
    if (!window.confirm('Disconnect this project and clear the saved URL and key from this browser?')) return;
    api.clearConfig();
    window.location.hash = '#/dashboard';
    window.location.reload();
  });

  root.querySelector('#t-theme').addEventListener('change', (e) => setTheme(e.target.value));
  root.querySelector('#t-accent').addEventListener('change', (e) => setAccent(e.target.value));

  root.querySelector('#s-role')?.addEventListener('change', (e) => {
    api.setDemoRole(e.target.value);
    window.dispatchEvent(new CustomEvent('app:rerender'));
  });

  const runBtn = root.querySelector('#run-test');
  runBtn?.addEventListener('click', async () => {
    const summary = root.querySelector('#test-summary');
    const out = root.querySelector('#test-results');
    runBtn.disabled = true;
    summary.textContent = 'Running probes…';
    out.innerHTML = '';
    try {
      const results = await api.selfTest();
      const passed = results.filter((r) => r.ok).length;
      summary.textContent = `${passed} of ${results.length} checks passed` + (passed === results.length ? ' — the data schema is exposed and these paths work.' : '.');
      out.innerHTML = `<table>
        <thead><tr><th>Check</th><th>Result</th><th>Detail</th></tr></thead>
        <tbody>${results.map((r) => `<tr>
          <td>${esc(r.name)}</td>
          <td><span class="badge ${r.ok ? 'ok' : 'bad'}">${r.ok ? 'pass' : 'fail'}</span></td>
          <td>${esc(r.detail)}${r.hint ? `<br><span class="muted">${esc(r.hint)}</span>` : ''}</td>
        </tr>`).join('')}</tbody>
      </table>`;
    } catch (err) {
      summary.textContent = 'The self-test could not run.';
      out.innerHTML = `<p class="notice error">${esc(err.message)}</p>`;
    } finally {
      runBtn.disabled = false;
    }
  });

  root.querySelector('#backup-demo')?.addEventListener('click', () => {
    const backup = api.demoBackup();
    downloadJson(`cms-demo-backup-${fileStamp()}.json`, backup);
    flash(`Backup downloaded — ${backup.data.students.length} students, ${backup.data.invoices.length} invoices, ${backup.data.attendance.length} attendance rows.`, 'ok');
  });

  const restoreInput = root.querySelector('#restore-file');
  const demoError = root.querySelector('#demo-error');
  root.querySelector('#restore-demo')?.addEventListener('click', () => restoreInput.click());

  restoreInput?.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    demoError.hidden = true;
    try {
      if (file.size > 5 * 1024 * 1024) throw new Error('That file is larger than 5 MB, so it is not a demo backup.');
      if (!window.confirm(`Replace every demo record in this browser with “${file.name}”?`)) return;
      let parsed;
      try {
        parsed = JSON.parse(await file.text());
      } catch {
        throw new Error('That file is not valid JSON.');
      }
      const counts = api.importDemo(parsed);
      flash(`Backup restored — ${counts.students} students, ${counts.sections} classes, ${counts.invoices} invoices, ${counts.payments} receipts, ${counts.attendance} attendance rows, ${counts.marks} marks.`);
      window.dispatchEvent(new CustomEvent('app:rerender'));
    } catch (err) {
      demoError.textContent = err.message;
      demoError.hidden = false;
    } finally {
      e.target.value = '';
    }
  });

  root.querySelector('#reset-demo')?.addEventListener('click', () => {
    if (!window.confirm('Replace all demo records in this browser?')) return;
    api.resetDemo();
    flash('Demo data reset.', 'ok');
    window.dispatchEvent(new CustomEvent('app:rerender'));
  });
}

export const views = { dashboard, admissions, attendance, fees, results, parents, settings };

export const titles = {
  dashboard: ['Dashboard', 'The desk for today'],
  admissions: ['Admissions', 'Students, classes and enrolment'],
  attendance: ['Attendance', 'Mark a class, then review the summary'],
  fees: ['Fees desk', 'Invoices, receipts and allocations'],
  results: ['Results', 'Marks entry with a publish gate'],
  parents: ['Parent portal', 'What a verified guardian sees'],
  settings: ['Settings', 'Connection, session and demo data'],
};
