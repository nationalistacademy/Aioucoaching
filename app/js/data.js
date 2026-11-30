/* Data layer for the coaching workspace.
 *
 * Two modes, one interface:
 *   demo  — seeded sample workspace in localStorage. No network, no keys. Default.
 *   live  — the Supabase project's PostgREST API (schema "college") with your own session token.
 *
 * Nothing here is a secret: the anon key is a public client key and RLS does the enforcing.
 * The service-role key must never reach this file or the browser.
 */

const CONFIG_KEY = 'cms.config.v1';
const SESSION_KEY = 'cms.session.v1';
const DEMO_KEY = 'cms.demo.v2';

/* Keys used before the rename. Copy them across once so a saved Supabase
 * connection, session or demo data is not lost on upgrade. */
[
  [CONFIG_KEY, 'aiou.saas.config.v1'],
  [SESSION_KEY, 'aiou.saas.session.v1'],
  [DEMO_KEY, 'aiou.saas.demo.v2'],
].forEach(([key, legacy]) => {
  try {
    const old = localStorage.getItem(legacy);
    if (old !== null && localStorage.getItem(key) === null) localStorage.setItem(key, old);
  } catch {
    /* storage unavailable — nothing to migrate */
  }
});

const localISO = (date) => new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
const today = () => localISO(new Date());
const isoDay = (offset) => {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return localISO(d);
};
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : 'id-' + Math.random().toString(36).slice(2));

/* ------------------------------------------------------------------ config + session */

export function readConfig() {
  try {
    const raw = JSON.parse(localStorage.getItem(CONFIG_KEY) || '{}');
    return { url: String(raw.url || '').replace(/\/+$/, ''), anonKey: String(raw.anonKey || '') };
  } catch {
    return { url: '', anonKey: '' };
  }
}

export function saveConfig({ url, anonKey }) {
  localStorage.setItem(CONFIG_KEY, JSON.stringify({ url: String(url || '').trim().replace(/\/+$/, ''), anonKey: String(anonKey || '').trim() }));
  session = loadSession();
  return session;
}

export function clearConfig() {
  localStorage.removeItem(CONFIG_KEY);
  session = loadSession();
}

function loadSession() {
  const cfg = readConfig();
  if (cfg.url && cfg.anonKey) {
    const s = JSON.parse(localStorage.getItem(SESSION_KEY) || 'null');
    return { mode: 'live', token: s?.token || null, refresh: s?.refresh || null, email: s?.email || null, role: s?.role || null };
  }
  const s = JSON.parse(localStorage.getItem(SESSION_KEY) || 'null');
  return { mode: 'demo', token: null, email: s?.mode === 'demo' ? s.email : 'demo@cms.local', role: s?.mode === 'demo' ? s.role || 'admin' : 'admin' };
}

let session = loadSession();

export const getSession = () => ({ ...session });
export const mode = () => session.mode;
export const role = () => session.role || 'admin';

function persistSession() {
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
}

export function setDemoRole(next) {
  if (session.mode !== 'demo') return;
  session = { ...session, role: next };
  persistSession();
}

/* ------------------------------------------------------------------ demo seed */

function seed() {
  const s26 = 'ses-2026', s25 = 'ses-2025';
  const programmes = [
    { id: 'prg-cs', code: 'BSCS', title: 'BS Computer Science', level: 'bs', department: 'Computing' },
    { id: 'prg-bba', code: 'BBA', title: 'Bachelor of Business Administration', level: 'bba', department: 'Management' },
    { id: 'prg-fa', code: 'FA', title: 'Faculty of Arts (Intermediate)', level: 'fa', department: 'Arts' },
  ];
  const sessions = [
    { id: s26, name: '2026-27', starts_on: '2026-08-01', ends_on: '2027-06-30', is_current: true },
    { id: s25, name: '2025-26', starts_on: '2025-08-01', ends_on: '2026-06-30', is_current: false },
  ];
  const sections = [
    { id: 'sec-cs1a', programme_id: 'prg-cs', session_id: s26, semester: 1, section: 'A', shift: 'morning', room: 'R-101', capacity: 40 },
    { id: 'sec-cs3a', programme_id: 'prg-cs', session_id: s26, semester: 3, section: 'A', shift: 'morning', room: 'R-204', capacity: 35 },
    { id: 'sec-bba1a', programme_id: 'prg-bba', session_id: s26, semester: 1, section: 'A', shift: 'evening', room: 'B-12', capacity: 45 },
  ];
  const subjects = [
    { id: 'sub-math', code: 'MATH101', title: 'Mathematics I', credit_hours: 3, programme_id: 'prg-cs' },
    { id: 'sub-cs', code: 'CS101', title: 'Programming Fundamentals', credit_hours: 4, programme_id: 'prg-cs' },
    { id: 'sub-eng', code: 'ENG101', title: 'English Composition', credit_hours: 3, programme_id: 'prg-cs' },
    { id: 'sub-acc', code: 'ACC101', title: 'Principles of Accounting', credit_hours: 3, programme_id: 'prg-bba' },
  ];
  const feeCategories = [
    { id: 'fc-tuition', name: 'Tuition', code: 'TUI' },
    { id: 'fc-exam', name: 'Examination', code: 'EXM' },
  ];

  const roster = [
    ['Ayesha Khan', 'BSCS-26-001', 'sec-cs1a', 'Muhammad Khan', '0300-1111001'],
    ['Bilal Ahmed', 'BSCS-26-002', 'sec-cs1a', 'Rashid Ahmed', '0300-1111002'],
    ['Fatima Noor', 'BSCS-26-003', 'sec-cs1a', 'Abdul Noor', '0300-1111003'],
    ['Hamza Iqbal', 'BSCS-26-004', 'sec-cs1a', 'Iqbal Hussain', '0300-1111004'],
    ['Zainab Riaz', 'BSCS-24-011', 'sec-cs3a', 'Riaz Ahmed', '0300-1111005'],
    ['Usman Tariq', 'BSCS-24-012', 'sec-cs3a', 'Tariq Mehmood', '0300-1111006'],
    ['Hira Saleem', 'BSCS-24-013', 'sec-cs3a', 'Saleem Akhtar', '0300-1111007'],
    ['Ali Raza', 'BBA-26-021', 'sec-bba1a', 'Ghulam Raza', '0300-1111008'],
    ['Sana Javed', 'BBA-26-022', 'sec-bba1a', 'Javed Anwar', '0300-1111009'],
  ];

  const people = [];
  const students = [];
  const enrollments = [];
  roster.forEach(([name, roll, section, father, phone], i) => {
    const personId = `per-${i + 1}`;
    const studentId = `stu-${i + 1}`;
    people.push({ id: personId, person_type: 'student', full_name: name, father_name: father, phone, email: `${roll.toLowerCase()}@example.edu`, cnic: null, status: 'active' });
    students.push({
      id: studentId,
      person_id: personId,
      roll_no: roll,
      programme_id: section === 'sec-bba1a' ? 'prg-bba' : 'prg-cs',
      admission_session_id: s26,
      current_section_id: section,
      status: 'active',
    });
    enrollments.push({ id: `enr-${i + 1}`, class_section_id: section, student_id: studentId, session_id: s26, status: 'active', enrolled_at: today() });
  });

  const staffPeople = [
    ['per-t1', 'Nadia Aslam', 'Teacher', 'Mathematics'],
    ['per-t2', 'Imran Siddiqui', 'Coordinator', 'Computing'],
    ['per-t3', 'Rabia Malik', 'Accounts Officer', 'Finance'],
  ];
  staffPeople.forEach(([id, name, designation, department], i) => {
    people.push({ id, person_type: 'staff', full_name: name, father_name: null, phone: `0300-222200${i + 1}`, email: `${name.split(' ')[0].toLowerCase()}@cms.local`, status: 'active' });
  });
  const staff = staffPeople.map(([personId, , designation, department], i) => ({
    id: `stf-${i + 1}`, person_id: personId, employee_no: `EMP-${100 + i}`, designation, department, joined_on: '2024-08-01', status: 'active',
  }));

  const feeStructures = sections.map((sec, i) => ({
    id: `fs-${i + 1}`, class_section_id: sec.id, session_id: s26, fee_category_id: 'fc-tuition', amount: sec.id === 'sec-bba1a' ? 32000 : 25000, frequency: 'per_semester', due_day: 10,
  }));

  const invoices = [];
  const payments = [];
  const allocations = [];
  let invSeq = 1000;
  students.forEach((st, idx) => {
    const amount = st.programme_id === 'prg-bba' ? 32000 : 25000;
    const invId = `inv-${idx + 1}`;
    const status = idx % 3 === 0 ? 'paid' : idx % 3 === 1 ? 'partial' : 'issued';
    invoices.push({
      id: invId, invoice_no: `INV-2026-${++invSeq}`, student_id: st.id, session_id: s26,
      issue_date: isoDay(-20), due_date: isoDay(10), total_amount: amount, status,
    });
    if (status !== 'issued') {
      const payId = `pay-${idx + 1}`;
      const paid = status === 'paid' ? amount : Math.round(amount / 2);
      payments.push({ id: payId, receipt_no: `RCPT-2026-${2000 + idx}`, student_id: st.id, amount: paid, payment_method: idx % 2 ? 'bank' : 'cash', reference_no: null, paid_at: isoDay(-8), status: 'received', note: null });
      allocations.push({ id: `alc-${idx + 1}`, payment_id: payId, invoice_id: invId, allocated_amount: paid });
    }
  });

  const attendance = [];
  for (let d = 1; d <= 8; d++) {
    const day = isoDay(-d);
    if ([0, 6].includes(new Date(day).getDay())) continue;
    students.forEach((st, i) => {
      const roll = (i * 7 + d) % 11;
      const status = roll === 0 ? 'absent' : roll === 5 ? 'late' : 'present';
      attendance.push({ id: `att-${st.id}-${day}`, student_id: st.id, class_section_id: st.current_section_id, attendance_date: day, period: 0, status, method: 'manual' });
    });
  }

  const exams = [
    { id: 'exm-1', session_id: s26, class_section_id: 'sec-cs1a', subject_id: 'sub-math', name: 'Midterm', exam_date: isoDay(-5), total_marks: 100, weightage: 30, status: 'completed' },
    { id: 'exm-2', session_id: s26, class_section_id: 'sec-cs1a', subject_id: 'sub-cs', name: 'Quiz 1', exam_date: isoDay(-2), total_marks: 20, weightage: 10, status: 'scheduled' },
    { id: 'exm-3', session_id: s26, class_section_id: 'sec-cs3a', subject_id: 'sub-eng', name: 'Midterm', exam_date: isoDay(-4), total_marks: 100, weightage: 30, status: 'completed' },
  ];
  const marks = [];
  const mathScores = [78, 84, 92, 61];
  students.filter((s) => s.current_section_id === 'sec-cs1a').forEach((st, i) => {
    marks.push({ id: `mrk-${i + 1}`, exam_id: 'exm-1', student_id: st.id, obtained: mathScores[i] ?? 70, grade: null, is_published: i < 2, published_at: i < 2 ? isoDay(-3) : null });
  });
  students.filter((s) => s.current_section_id === 'sec-cs3a').forEach((st, i) => {
    marks.push({ id: `mrk-9${i}`, exam_id: 'exm-3', student_id: st.id, obtained: [71, 88, 65][i] ?? 70, grade: null, is_published: false, published_at: null });
  });

  const guardians = [{ id: 'grd-1', person_id: 'per-1', occupation: 'Engineer' }];
  const links = [{ id: 'lnk-1', guardian_id: 'grd-1', student_id: 'stu-1', relation: 'father', verification_status: 'verified', verified_at: isoDay(-30) }];

  return { programmes, sessions, sections, subjects, feeCategories, people, students, staff, enrollments, feeStructures, invoices, payments, allocations, attendance, exams, marks, guardians, links };
}

const demoIncludes = (db) => {
  const byId = (list, id) => list.find((r) => r.id === id) || null;
  return {
    student(st) {
      const person = byId(db.people, st.person_id);
      const section = byId(db.sections, st.current_section_id);
      const programme = byId(db.programmes, st.programme_id);
      return {
        ...st,
        full_name: person?.full_name || '(unnamed)',
        phone: person?.phone || '',
        father_name: person?.father_name || '',
        section_label: section ? `${programme?.code || '?'}-${section.semester}${section.section}` : '—',
        programme_title: programme?.title || '',
      };
    },
  };
};

function loadDemo() {
  try {
    const raw = JSON.parse(localStorage.getItem(DEMO_KEY) || 'null');
    if (raw && Array.isArray(raw.students) && raw.students.length) return raw;
  } catch { /* fall through to a fresh seed */ }
  const fresh = seed();
  localStorage.setItem(DEMO_KEY, JSON.stringify(fresh));
  return fresh;
}

let demoDb = loadDemo();
const saveDemo = () => localStorage.setItem(DEMO_KEY, JSON.stringify(demoDb));
const demoHelpers = () => demoIncludes(demoDb);

export function resetDemo() {
  demoDb = seed();
  saveDemo();
}

/* A full copy of the demo workspace, wrapped with enough metadata to recognise the file
 * later. It holds sample records only — never the Supabase URL, key or session. */
export function demoBackup() {
  return {
    app: 'Coaching Management System',
    kind: 'demo-backup',
    version: 1,
    exportedAt: new Date().toISOString(),
    data: JSON.parse(JSON.stringify(demoDb)),
  };
}

const DEMO_COLLECTIONS = [
  'programmes', 'sessions', 'sections', 'subjects', 'feeCategories', 'people', 'students', 'staff',
  'enrollments', 'feeStructures', 'invoices', 'payments', 'allocations', 'attendance', 'exams',
  'marks', 'guardians', 'links',
];

/* Restore is deliberately strict about shape and forgiving about missing optional lists:
 * a half-written JSON file must fail loudly instead of replacing the workspace with junk. */
export function importDemo(payload) {
  const raw = payload && typeof payload === 'object' && payload.data && typeof payload.data === 'object'
    ? payload.data
    : payload;
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new Error('That file is not a workspace backup.');

  const next = {};
  for (const key of DEMO_COLLECTIONS) {
    const value = raw[key];
    if (value === undefined) {
      next[key] = [];
      continue;
    }
    if (!Array.isArray(value)) throw new Error(`The backup's ${key} list is not an array.`);
    if (!value.every((row) => row && typeof row === 'object' && !Array.isArray(row))) {
      throw new Error(`The backup's ${key} list contains a row that is not a record.`);
    }
    next[key] = value;
  }
  if (!next.students.length) throw new Error('The backup has no students.');
  if (!next.sections.length) throw new Error('The backup has no classes.');

  demoDb = next;
  saveDemo();
  return {
    students: next.students.length,
    sections: next.sections.length,
    invoices: next.invoices.length,
    payments: next.payments.length,
    attendance: next.attendance.length,
    marks: next.marks.length,
  };
}

/* ------------------------------------------------------------------ live transport */

function authHeaders() {
  const cfg = readConfig();
  return {
    apikey: cfg.anonKey,
    Authorization: `Bearer ${session.token || cfg.anonKey}`,
    'Content-Type': 'application/json',
  };
}

async function refreshToken() {
  const cfg = readConfig();
  if (!session.refresh) throw new Error('Session expired. Sign in again.');
  const res = await fetch(`${cfg.url}/auth/v1/token?grant_type=refresh_token`, {
    method: 'POST',
    headers: { apikey: cfg.anonKey, 'Content-Type': 'application/json' },
    body: JSON.stringify({ refresh_token: session.refresh }),
  });
  if (!res.ok) throw new Error('Session expired. Sign in again.');
  const data = await res.json();
  session = { ...session, token: data.access_token, refresh: data.refresh_token || session.refresh };
  persistSession();
}

async function rest(path, { method = 'GET', body, prefer, retry = true } = {}) {
  const cfg = readConfig();
  const res = await fetch(`${cfg.url}/rest/v1/${path}`, {
    method,
    headers: {
      ...authHeaders(),
      Accept: 'application/json',
      'Accept-Profile': 'college',
      'Content-Profile': 'college',
      ...(prefer ? { Prefer: prefer } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (res.status === 401 && retry) {
    await refreshToken();
    return rest(path, { method, body, prefer, retry: false });
  }
  if (!res.ok) {
    const text = await res.text();
    let message = text;
    try { message = JSON.parse(text).message || text; } catch { /* keep raw text */ }
    throw new Error(`${res.status} ${message}`.trim());
  }
  if (res.status === 204) return null;
  const text = await res.text();
  return text ? JSON.parse(text) : null;
}

/* ------------------------------------------------------------------ connection self-test */

/* Read-only probes for the first live sign-in: is the college schema exposed, do the REST paths and
   embeds match the migration, and does the token carry a role the policies can read? Nothing here
   writes; a failure returns the server's own words so the cause is not guesswork. */

const HINT_SCHEMA = 'The data schema (named college in Supabase) is probably not listed under Settings → API → Exposed schemas.';

function explain(status, message) {
  const raw = `${status || ''} ${message || ''}`;
  if (/PGRST106|Invalid schema/i.test(raw)) return HINT_SCHEMA;
  if (/permission denied|row-level security|42501/i.test(raw)) return 'Signed in, but this role has no policy for the table: ' + raw.trim();
  if (/relation .* does not exist|42P01/i.test(raw)) return 'Table missing — run the migrations in supabase/migrations in filename order.';
  if (status === 401) return 'Token rejected — sign out and sign in again.';
  return '';
}

export async function selfTest() {
  const results = [];
  const add = (name, ok, detail, hint) => results.push({ name, ok, detail, hint: hint || '' });

  const cfg = readConfig();
  const s = getSession();
  if (!cfg.url || !cfg.anonKey) {
    add('Configuration', false, 'Project URL and anon key are missing.');
    return results;
  }
  if (!s.token) {
    add('Authentication', false, 'Not signed in. The probes need a staff session.');
    return results;
  }

  const headers = { apikey: cfg.anonKey, Authorization: `Bearer ${s.token}` };

  const send = async (path, extra = {}) => {
    const res = await fetch(`${cfg.url}/rest/v1/${path}`, { headers: { ...headers, Accept: 'application/json', 'Accept-Profile': 'college', ...extra } });
    const text = await res.text();
    let body = null;
    try { body = text ? JSON.parse(text) : null; } catch { body = null; }
    if (!res.ok) {
      const message = body?.message || text || `HTTP ${res.status}`;
      throw Object.assign(new Error(message), { status: res.status });
    }
    return { res, body };
  };

  // 1. The session itself, and the role the policies will read.
  try {
    const res = await fetch(`${cfg.url}/auth/v1/user`, { headers });
    const body = await res.json().catch(() => null);
    if (!res.ok) throw Object.assign(new Error(body?.msg || body?.message || `HTTP ${res.status}`), { status: res.status });
    const role = body?.app_metadata?.role;
    add('Auth session', true, `${body?.email || 'signed-in user'} · role ${role || 'not set'}`);
    add('app_metadata.role', !!role, role || 'No role claim in the token',
      role ? '' : 'Set app_metadata.role on the staff account so RLS can identify the role.');
  } catch (e) {
    add('Auth session', false, e.message, explain(e.status, e.message));
  }

  // 2..n: one read per module surface. Each probe is the smallest query that proves the path works.
  const probes = [
    ['programmes', 'programmes?select=id,code,title&limit=3', (rows) => `${rows.length} row(s)${rows[0]?.code ? ' · first: ' + rows[0].code : ''}`],
    ['academic_sessions', 'academic_sessions?select=id,name,is_current&limit=3', (rows) => `${rows.length} row(s)${rows.find((r) => r.is_current)?.name ? ' · current: ' + rows.find((r) => r.is_current).name : ''}`],
    ['class_sections + programme embed', 'class_sections?select=id,semester,section,programmes(code)&limit=3', (rows) => `${rows.length} row(s)${rows[0]?.programmes?.code ? ' · first: ' + rows[0].programmes.code : ''}`],
    ['subjects', 'subjects?select=id,code,title&limit=3', (rows) => `${rows.length} row(s)${rows[0]?.code ? ' · first: ' + rows[0].code : ''}`],
    ['exams + subject embed', 'exams?select=id,name,total_marks,subjects(code)&limit=3', (rows) => `${rows.length} row(s)${rows[0]?.subjects?.code ? ' · first: ' + rows[0].subjects.code : ''}`],
  ];

  for (const [name, path, describe] of probes) {
    try {
      const { body } = await send(path);
      const rows = Array.isArray(body) ? body : [];
      add(name, true, describe(rows));
    } catch (e) {
      add(name, false, e.message, explain(e.status, e.message));
    }
  }

  // Students: a count, because a read of the register is what every module depends on.
  try {
    const { res, body } = await send('students?select=id,roll_no', { Prefer: 'count=exact' });
    const range = res.headers.get('content-range') || '';
    const total = range.includes('/') ? range.split('/')[1] : String((body || []).length);
    add('students (count)', true, `${total} student(s)`);
  } catch (e) {
    add('students (count)', false, e.message, explain(e.status, e.message));
  }

  // The invoice embed is the deepest join the fees screen does; if it fails, that screen's select is wrong.
  try {
    const { body } = await send('invoices?select=invoice_no,total_amount,students(roll_no,people(full_name))&limit=2');
    const rows = Array.isArray(body) ? body : [];
    const sample = rows.find((r) => r?.students) ? ` · first: ${rows[0].students.roll_no || 'student'} / ${rows[0].students.people?.full_name || 'unnamed'}` : '';
    add('invoices + student embed', true, `${rows.length} row(s)${sample}`);
  } catch (e) {
    add('invoices + student embed', false, e.message, explain(e.status, e.message));
  }

  // Receipts: the CSV export reads payments with the student embed and its allocations, so probe
  // exactly that shape — the first live sign-in then proves the export path, not just the table.
  try {
    const { body } = await send('payments?select=receipt_no,amount,paid_at,status,students(roll_no,people(full_name)),payment_allocations(allocated_amount)&limit=3');
    const rows = Array.isArray(body) ? body : [];
    const first = rows.find((r) => r?.students);
    const sample = first ? ` · first: ${first.receipt_no || 'receipt'} / ${first.students.people?.full_name || 'unnamed'}` : '';
    add('payments + student/allocation embed', true, `${rows.length} row(s)${sample}`);
  } catch (e) {
    add('payments + student/allocation embed', false, e.message, explain(e.status, e.message));
  }

  try {
    const { body } = await send('payment_allocations?select=payment_id,invoice_id,allocated_amount&limit=3');
    const rows = Array.isArray(body) ? body : [];
    add('payment_allocations', true, `${rows.length} row(s)`);
  } catch (e) {
    add('payment_allocations', false, e.message, explain(e.status, e.message));
  }

  return results;
}

/* ------------------------------------------------------------------ auth */

export async function signIn({ email, password }) {
  if (session.mode === 'demo') {
    session = { mode: 'demo', token: null, refresh: null, email: email || 'demo@cms.local', role: session.role || 'admin' };
    persistSession();
    return getSession();
  }
  const cfg = readConfig();
  const res = await fetch(`${cfg.url}/auth/v1/token?grant_type=password`, {
    method: 'POST',
    headers: { apikey: cfg.anonKey, 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error_description || data.msg || 'Sign-in failed');
  session = {
    mode: 'live',
    token: data.access_token,
    refresh: data.refresh_token,
    email: data.user?.email || email,
    role: data.user?.app_metadata?.role || 'student',
  };
  persistSession();
  return getSession();
}

export async function signOut() {
  const cfg = readConfig();
  if (session.mode === 'live' && session.token && cfg.url) {
    try {
      await fetch(`${cfg.url}/auth/v1/logout`, { method: 'POST', headers: authHeaders() });
    } catch { /* local sign-out still proceeds */ }
  }
  session = loadSession();
  session.token = null;
  session.refresh = null;
  session.email = null;
  persistSession();
}

/* ------------------------------------------------------------------ reads */

const iso = (n) => Number(n || 0);

export async function listProgrammes() {
  if (session.mode === 'demo') return demoDb.programmes;
  return rest('programmes?select=id,code,title,level&order=code');
}

export async function listSessions() {
  if (session.mode === 'demo') return [...demoDb.sessions].sort((a, b) => (a.is_current === b.is_current ? a.name.localeCompare(b.name) : a.is_current ? -1 : 1));
  return rest('academic_sessions?select=id,name,starts_on,ends_on,is_current&order=starts_on.desc');
}

export async function listSections() {
  if (session.mode === 'demo') {
    return demoDb.sections.map((s) => {
      const p = demoDb.programmes.find((x) => x.id === s.programme_id);
      return { ...s, label: `${p.code}-${s.semester}${s.section}`, programme_title: p.title };
    });
  }
  const rows = await rest('class_sections?select=id,semester,section,shift,room,programme_id,session_id,programmes(code,title)&order=semester');
  return rows.map((r) => ({ ...r, label: `${r.programmes?.code || '?'}-${r.semester}${r.section}`, programme_title: r.programmes?.title || '' }));
}

export async function staffList() {
  if (session.mode === 'demo') {
    return demoDb.staff.map((st) => {
      const person = demoDb.people.find((p) => p.id === st.person_id);
      return { ...st, full_name: person?.full_name || '', phone: person?.phone || '' };
    });
  }
  const rows = await rest('staff?select=id,employee_no,designation,department,status,people(full_name,phone)&order=employee_no');
  return rows.map((r) => ({ ...r, full_name: r.people?.full_name || '', phone: r.people?.phone || '' }));
}

export async function listSubjects() {
  if (session.mode === 'demo') return demoDb.subjects;
  return rest('subjects?select=id,code,title,credit_hours&order=code');
}

export async function listStudents({ sectionId, search } = {}) {
  if (session.mode === 'demo') {
    const h = demoHelpers();
    let rows = demoDb.students.map(h.student);
    if (sectionId) rows = rows.filter((r) => r.current_section_id === sectionId);
    if (search) {
      const q = search.toLowerCase();
      rows = rows.filter((r) => `${r.full_name} ${r.roll_no} ${r.phone}`.toLowerCase().includes(q));
    }
    return rows.sort((a, b) => a.roll_no.localeCompare(b.roll_no));
  }
  const params = new URLSearchParams({
    select: 'id,roll_no,status,person_id,programme_id,current_section_id,people(full_name,phone,father_name),programmes(code,title),class_sections(semester,section,programmes(code))',
    order: 'roll_no',
  });
  if (sectionId) params.set('current_section_id', `eq.${sectionId}`);
  if (search) params.set('or', `(roll_no.ilike.*${search}*,people.full_name.ilike.*${search}*)`);
  const rows = await rest(`students?${params}`);
  return rows.map((r) => ({
    ...r,
    full_name: r.people?.full_name || '',
    phone: r.people?.phone || '',
    father_name: r.people?.father_name || '',
    programme_title: r.programmes?.title || '',
    section_label: r.class_sections ? `${r.class_sections.programmes?.code || '?'}-${r.class_sections.semester}${r.class_sections.section}` : '—',
  }));
}

export async function addStudent(input) {
  if (session.mode === 'demo') {
    const id = uid();
    const personId = uid();
    demoDb.people.push({
      id: personId, person_type: 'student', full_name: input.fullName.trim(), father_name: input.fatherName || null,
      phone: input.phone || null, email: null, cnic: input.cnic || null, status: 'active',
    });
    const student = {
      id, person_id: personId, roll_no: input.rollNo.trim(), programme_id: input.programmeId,
      admission_session_id: input.sessionId, current_section_id: input.sectionId, status: 'active',
    };
    demoDb.students.push(student);
    if (input.sectionId) {
      demoDb.enrollments.push({ id: uid(), class_section_id: input.sectionId, student_id: id, session_id: input.sessionId, status: 'active', enrolled_at: today() });
    }
    saveDemo();
    return student;
  }
  const [person] = await rest('people?select=id', {
    method: 'POST', prefer: 'return=representation',
    body: { person_type: 'student', full_name: input.fullName.trim(), father_name: input.fatherName || null, phone: input.phone || null, cnic: input.cnic || null },
  });
  const [student] = await rest('students?select=id,roll_no', {
    method: 'POST', prefer: 'return=representation',
    body: { person_id: person.id, roll_no: input.rollNo.trim(), programme_id: input.programmeId, admission_session_id: input.sessionId, current_section_id: input.sectionId || null },
  });
  if (input.sectionId) {
    await rest('class_enrollments', {
      method: 'POST', prefer: 'return=minimal',
      body: { class_section_id: input.sectionId, student_id: student.id, session_id: input.sessionId },
    });
  }
  return student;
}

/* ------------------------------------------------------------------ attendance */

export async function attendanceFor(sectionId, date) {
  const students = await listStudents({ sectionId });
  if (session.mode === 'demo') {
    const rows = demoDb.attendance.filter((a) => a.class_section_id === sectionId && a.attendance_date === date);
    const map = new Map(rows.map((r) => [r.student_id, r.status]));
    return students.map((s) => ({ studentId: s.id, name: s.full_name, rollNo: s.roll_no, status: map.get(s.id) || 'present', saved: map.has(s.id) }));
  }
  const rows = await rest(`class_attendance?select=student_id,status&class_section_id=eq.${sectionId}&attendance_date=eq.${date}&period=eq.0`);
  const map = new Map(rows.map((r) => [r.student_id, r.status]));
  return students.map((s) => ({ studentId: s.id, name: s.full_name, rollNo: s.roll_no, status: map.get(s.id) || 'present', saved: map.has(s.id) }));
}

export async function saveAttendance(sectionId, date, rows) {
  if (session.mode === 'demo') {
    const others = demoDb.attendance.filter((a) => !(a.class_section_id === sectionId && a.attendance_date === date));
    demoDb.attendance = [...others, ...rows.map((r) => ({
      id: `att-${r.studentId}-${date}`, student_id: r.studentId, class_section_id: sectionId,
      attendance_date: date, period: 0, status: r.status, method: 'manual',
    }))];
    saveDemo();
    return rows.length;
  }
  await rest('class_attendance?on_conflict=student_id,class_section_id,attendance_date,period', {
    method: 'POST',
    prefer: 'resolution=merge-duplicates,return=minimal',
    body: rows.map((r) => ({ student_id: r.studentId, class_section_id: sectionId, attendance_date: date, period: 0, status: r.status, method: 'manual' })),
  });
  return rows.length;
}

export async function attendanceSummary(sectionId) {
  if (session.mode === 'demo') {
    const rows = demoDb.attendance.filter((a) => a.class_section_id === sectionId);
    const byStudent = new Map();
    for (const r of rows) {
      const cur = byStudent.get(r.student_id) || { present: 0, total: 0 };
      cur.total += 1;
      if (r.status === 'present' || r.status === 'late') cur.present += 1;
      byStudent.set(r.student_id, cur);
    }
    return byStudent;
  }
  const rows = await rest(`class_attendance?select=student_id,status&class_section_id=eq.${sectionId}`);
  const byStudent = new Map();
  for (const r of rows) {
    const cur = byStudent.get(r.student_id) || { present: 0, total: 0 };
    cur.total += 1;
    if (r.status === 'present' || r.status === 'late') cur.present += 1;
    byStudent.set(r.student_id, cur);
  }
  return byStudent;
}

/* ------------------------------------------------------------------ fees */

const invoiceStatus = (total, paid) => (paid >= iso(total) ? 'paid' : paid > 0 ? 'partial' : 'issued');

export async function listInvoices({ search } = {}) {
  if (session.mode === 'demo') {
    const h = demoHelpers();
    const paidBy = new Map();
    for (const a of demoDb.allocations) paidBy.set(a.invoice_id, (paidBy.get(a.invoice_id) || 0) + iso(a.allocated_amount));
    let rows = demoDb.invoices.map((inv) => {
      const st = h.student(demoDb.students.find((s) => s.id === inv.student_id));
      const paid = paidBy.get(inv.id) || 0;
      return { ...inv, full_name: st.full_name, roll_no: st.roll_no, paid, balance: Math.max(0, iso(inv.total_amount) - paid) };
    });
    if (search) {
      const q = search.toLowerCase();
      rows = rows.filter((r) => `${r.full_name} ${r.roll_no} ${r.invoice_no}`.toLowerCase().includes(q));
    }
    return rows.sort((a, b) => b.invoice_no.localeCompare(a.invoice_no));
  }
  const params = new URLSearchParams({
    select: 'id,invoice_no,student_id,issue_date,due_date,total_amount,status,students(roll_no,people(full_name)),payment_allocations(allocated_amount)',
    order: 'invoice_no.desc',
  });
  if (search) params.set('or', `(invoice_no.ilike.*${search}*)`);
  const rows = await rest(`invoices?${params}`);
  return rows.map((r) => {
    const paid = (r.payment_allocations || []).reduce((sum, a) => sum + iso(a.allocated_amount), 0);
    return { ...r, full_name: r.students?.people?.full_name || '', roll_no: r.students?.roll_no || '', paid, balance: Math.max(0, iso(r.total_amount) - paid) };
  });
}

export async function createInvoices({ sectionId, sessionId, amount, dueDate }) {
  const students = await listStudents({ sectionId });
  if (!students.length) throw new Error('This class has no students.');
  if (session.mode === 'demo') {
    const created = students.map((s, i) => {
      const inv = {
        id: uid(), invoice_no: `INV-2026-${3000 + demoDb.invoices.length + i}`, student_id: s.id, session_id: sessionId,
        issue_date: today(), due_date: dueDate, total_amount: iso(amount), status: 'issued',
      };
      demoDb.invoices.push(inv);
      return inv;
    });
    saveDemo();
    return created.length;
  }
  const rows = students.map((s, i) => ({
    invoice_no: `INV-${new Date().getFullYear()}-${Date.now().toString().slice(-6)}${i}`,
    student_id: s.id, session_id: sessionId, due_date: dueDate, total_amount: amount,
  }));
  await rest('invoices', { method: 'POST', prefer: 'return=minimal', body: rows });
  return rows.length;
}

export async function recordPayment({ studentId, amount, method, invoiceId, note }) {
  if (session.mode === 'demo') {
    const pay = {
      id: uid(), receipt_no: `RCPT-2026-${4000 + demoDb.payments.length}`, student_id: studentId,
      amount: iso(amount), payment_method: method, reference_no: null, paid_at: new Date().toISOString(),
      status: 'received', note: note || null,
    };
    demoDb.payments.push(pay);
    if (invoiceId) demoDb.allocations.push({ id: uid(), payment_id: pay.id, invoice_id: invoiceId, allocated_amount: iso(amount) });
    const inv = demoDb.invoices.find((x) => x.id === invoiceId);
    if (inv) {
      const paid = demoDb.allocations.filter((a) => a.invoice_id === inv.id).reduce((s, a) => s + iso(a.allocated_amount), 0);
      inv.status = invoiceStatus(inv.total_amount, paid);
    }
    saveDemo();
    return pay;
  }
  const [pay] = await rest('payments?select=id,receipt_no', {
    method: 'POST', prefer: 'return=representation',
    body: { student_id: studentId, amount, payment_method: method, note: note || null },
  });
  if (invoiceId) {
    await rest('payment_allocations', {
      method: 'POST', prefer: 'return=minimal',
      body: { payment_id: pay.id, invoice_id: invoiceId, allocated_amount: amount },
    });
  }
  return pay;
}

/* Receipts for the ledger export: one row per payment, with the student it belongs to and how
 * much of it has been allocated to invoices. */
export async function listPayments() {
  if (session.mode === 'demo') {
    const h = demoHelpers();
    return [...demoDb.payments]
      .map((p) => {
        const student = demoDb.students.find((s) => s.id === p.student_id);
        const person = student ? h.student(student) : { full_name: '', roll_no: '' };
        const allocated = demoDb.allocations
          .filter((a) => a.payment_id === p.id)
          .reduce((sum, a) => sum + iso(a.allocated_amount), 0);
        return { ...p, full_name: person.full_name, roll_no: person.roll_no, allocated };
      })
      .sort((a, b) => String(b.paid_at).localeCompare(String(a.paid_at)));
  }
  const rows = await rest('payments?select=id,receipt_no,student_id,amount,payment_method,reference_no,paid_at,status,note,students(roll_no,people(full_name)),payment_allocations(allocated_amount)&order=paid_at.desc');
  return rows.map((r) => ({
    ...r,
    full_name: r.students?.people?.full_name || '',
    roll_no: r.students?.roll_no || '',
    allocated: (r.payment_allocations || []).reduce((sum, a) => sum + iso(a.allocated_amount), 0),
  }));
}

/* ------------------------------------------------------------------ results */

export async function listExams() {
  if (session.mode === 'demo') {
    return demoDb.exams.map((e) => {
      const sec = demoDb.sections.find((s) => s.id === e.class_section_id);
      const prg = demoDb.programmes.find((p) => p.id === sec?.programme_id);
      const subj = demoDb.subjects.find((s) => s.id === e.subject_id);
      return { ...e, section_label: `${prg?.code || '?'}-${sec?.semester}${sec?.section || ''}`, subject_label: `${subj?.code || '?'} ${subj?.title || ''}` };
    });
  }
  const rows = await rest('exams?select=id,name,exam_date,total_marks,weightage,status,class_section_id,subject_id,subjects(code,title),class_sections(semester,section,programmes(code))&order=exam_date.desc');
  return rows.map((r) => ({
    ...r,
    section_label: `${r.class_sections?.programmes?.code || '?'}-${r.class_sections?.semester || ''}${r.class_sections?.section || ''}`,
    subject_label: `${r.subjects?.code || '?'} ${r.subjects?.title || ''}`,
  }));
}

export async function marksFor(exam) {
  const students = await listStudents({ sectionId: exam.class_section_id });
  if (session.mode === 'demo') {
    const map = new Map(demoDb.marks.filter((m) => m.exam_id === exam.id).map((m) => [m.student_id, m]));
    return students.map((s) => {
      const m = map.get(s.id);
      return { studentId: s.id, name: s.full_name, rollNo: s.roll_no, obtained: m ? iso(m.obtained) : '', published: !!m?.is_published };
    });
  }
  const rows = await rest(`marks?select=student_id,obtained,is_published&exam_id=eq.${exam.id}`);
  const map = new Map(rows.map((m) => [m.student_id, m]));
  return students.map((s) => {
    const m = map.get(s.id);
    return { studentId: s.id, name: s.full_name, rollNo: s.roll_no, obtained: m ? iso(m.obtained) : '', published: !!m?.is_published };
  });
}

export async function saveMarks(exam, rows) {
  if (session.mode === 'demo') {
    for (const r of rows) {
      if (r.obtained === '' || r.obtained === null) continue;
      const value = iso(r.obtained);
      if (value < 0 || value > iso(exam.total_marks)) throw new Error(`${r.name}: marks must be between 0 and ${exam.total_marks}.`);
      const existing = demoDb.marks.find((m) => m.exam_id === exam.id && m.student_id === r.studentId);
      if (existing) {
        if (existing.is_published) throw new Error(`${r.name}: published marks are immutable.`);
        existing.obtained = value;
      } else {
        demoDb.marks.push({ id: uid(), exam_id: exam.id, student_id: r.studentId, obtained: value, grade: null, is_published: false, published_at: null });
      }
    }
    saveDemo();
    return rows.filter((r) => r.obtained !== '').length;
  }
  await rest('marks?on_conflict=exam_id,student_id', {
    method: 'POST', prefer: 'resolution=merge-duplicates,return=minimal',
    body: rows.filter((r) => r.obtained !== '').map((r) => ({ exam_id: exam.id, student_id: r.studentId, obtained: iso(r.obtained) })),
  });
  return rows.filter((r) => r.obtained !== '').length;
}

export async function publishMarks(exam) {
  if (session.mode === 'demo') {
    demoDb.marks.filter((m) => m.exam_id === exam.id).forEach((m) => {
      m.is_published = true;
      m.published_at = new Date().toISOString();
    });
    saveDemo();
    return;
  }
  await rest(`marks?exam_id=eq.${exam.id}`, {
    method: 'PATCH', prefer: 'return=minimal',
    body: { is_published: true, published_at: new Date().toISOString() },
  });
}

/* ------------------------------------------------------------------ dashboard + portal */

export async function stats() {
  const [students, invoices] = await Promise.all([listStudents(), listInvoices()]);
  const active = students.filter((s) => s.status === 'active').length;
  const billed = invoices.reduce((s, i) => s + iso(i.total_amount), 0);
  const collected = invoices.reduce((s, i) => s + iso(i.paid), 0);
  const outstanding = invoices.reduce((s, i) => s + iso(i.balance), 0);
  let attendanceRate = null;
  if (session.mode === 'demo') {
    const recent = demoDb.attendance.filter((a) => a.attendance_date >= isoDay(-7));
    if (recent.length) attendanceRate = Math.round((recent.filter((a) => a.status === 'present' || a.status === 'late').length / recent.length) * 100);
  }
  const staffCount = session.mode === 'demo' ? demoDb.staff.filter((s) => s.status === 'active').length : null;
  return { active, staffCount, billed, collected, outstanding, attendanceRate, invoices: invoices.length, students: students.length };
}

export async function parentPortal(studentId) {
  const [students, invoices, exams] = await Promise.all([listStudents(), listInvoices(), listExams()]);
  const student = students.find((s) => s.id === studentId) || students[0];
  if (!student) throw new Error('No students found.');
  const summary = await attendanceSummary(student.current_section_id);
  const att = summary.get(student.id) || { present: 0, total: 0 };
  const studentInvoices = invoices.filter((i) => i.student_id === student.id);
  const resultRows = [];
  for (const exam of exams.filter((e) => e.class_section_id === student.current_section_id)) {
    const rows = await marksFor(exam);
    const mine = rows.find((r) => r.studentId === student.id);
    if (mine && mine.obtained !== '' && mine.published) {
      resultRows.push({ exam: exam.name, subject: exam.subject_label, obtained: mine.obtained, total: exam.total_marks });
    }
  }
  return {
    student,
    attendance: { present: att.present, total: att.total, rate: att.total ? Math.round((att.present / att.total) * 100) : null },
    invoices: studentInvoices,
    results: resultRows,
  };
}
