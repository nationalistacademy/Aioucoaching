const { test, expect } = require('@playwright/test');

const cfg = {
  url: process.env.LMS_TEST_SUPABASE_URL,
  key: process.env.LMS_TEST_SUPABASE_ANON_KEY,
  studentAEmail: process.env.LMS_TEST_STUDENT_A_EMAIL,
  studentAPassword: process.env.LMS_TEST_STUDENT_A_PASSWORD,
  studentBEmail: process.env.LMS_TEST_STUDENT_B_EMAIL,
  studentBPassword: process.env.LMS_TEST_STUDENT_B_PASSWORD,
  adminEmail: process.env.LMS_TEST_ADMIN_EMAIL,
  adminPassword: process.env.LMS_TEST_ADMIN_PASSWORD
};

const missing = Object.entries(cfg).filter(([, value]) => !value).map(([key]) => key);
test.beforeAll(() => {
  test.skip(missing.length > 0, `Real-account LMS security E2E is not configured; missing: ${missing.join(', ')}`);
});

async function api(path, token, options = {}) {
  const response = await fetch(`${cfg.url.replace(/\/$/, '')}/rest/v1/${path}`, {
    ...options,
    headers: {
      apikey: cfg.key,
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      Prefer: 'return=representation',
      ...(options.headers || {})
    }
  });
  const raw = await response.text();
  let body;
  try { body = raw ? JSON.parse(raw) : null; } catch { body = raw; }
  return { response, body };
}

async function signIn(email, password) {
  const response = await fetch(`${cfg.url.replace(/\/$/, '')}/auth/v1/token?grant_type=password`, {
    method: 'POST',
    headers: { apikey: cfg.key, 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password })
  });
  const body = await response.json();
  expect(response.ok, `Supabase sign-in failed for configured test account (HTTP ${response.status})`).toBeTruthy();
  expect(body.access_token, 'Auth response must contain a user access token').toBeTruthy();
  return { token: body.access_token, user: body.user };
}

async function ownRows(token, table, select, filter = '') {
  const { response, body } = await api(`${table}?select=${select}${filter}`, token);
  expect(response.ok, `Read from ${table} should be allowed for the signed-in user`).toBeTruthy();
  return body;
}

test.describe('LMS real-account RLS checks against the current AIOU schema', () => {
  test('student A cannot read student B profile or student-owned records', async () => {
    const a = await signIn(cfg.studentAEmail, cfg.studentAPassword);
    const b = await signIn(cfg.studentBEmail, cfg.studentBPassword);

    const ownProfile = await ownRows(a.token, 'profiles', 'id,role,student_id');
    expect(ownProfile.map(row => row.id)).toEqual([a.user.id]);

    const otherProfile = await ownRows(a.token, 'profiles', 'id', `&id=eq.${b.user.id}`);
    expect(otherProfile).toEqual([]);

    const ownStudent = await ownRows(a.token, 'students', 'id,auth_user_id,roll_no', `&auth_user_id=eq.${a.user.id}`);
    expect(ownStudent.every(row => row.auth_user_id === a.user.id)).toBeTruthy();

    const otherStudent = await ownRows(a.token, 'students', 'id,auth_user_id', `&auth_user_id=eq.${b.user.id}`);
    expect(otherStudent).toEqual([]);

    for (const table of ['academic_records', 'study_plans', 'assignment_submissions', 'attendance_logs', 'cms_import_jobs']) {
      const own = await ownRows(a.token, table, 'user_id', `&user_id=eq.${a.user.id}`);
      expect(own.every(row => row.user_id === a.user.id), `${table} must only return rows owned by student A`).toBeTruthy();
      const other = await ownRows(a.token, table, 'user_id', `&user_id=eq.${b.user.id}`);
      expect(other, `${table} must not expose student B rows to student A`).toEqual([]);
    }
  });

  test('student cannot read admin-only fees or the protected question bank', async () => {
    const a = await signIn(cfg.studentAEmail, cfg.studentAPassword);
    const fees = await api('fees?select=id', a.token);
    expect(fees.response.ok).toBeTruthy();
    expect(fees.body).toEqual([]);

    const questionBank = await api('question_bank?select=id', a.token);
    expect(questionBank.response.ok, 'Question bank must not be directly exposed to student browser clients').toBeFalsy();
  });

  test('trusted admin can see both linked student records', async () => {
    const a = await signIn(cfg.studentAEmail, cfg.studentAPassword);
    const b = await signIn(cfg.studentBEmail, cfg.studentBPassword);
    const admin = await signIn(cfg.adminEmail, cfg.adminPassword);

    const adminProfiles = await ownRows(admin.token, 'profiles', 'id,role');
    expect(adminProfiles.some(row => row.id === admin.user.id && row.role === 'admin')).toBeTruthy();

    const students = await ownRows(admin.token, 'students', 'id,auth_user_id,roll_no');
    const linkedIds = new Set(students.map(row => row.auth_user_id).filter(Boolean));
    expect(linkedIds.has(a.user.id)).toBeTruthy();
    expect(linkedIds.has(b.user.id)).toBeTruthy();
  });
});
