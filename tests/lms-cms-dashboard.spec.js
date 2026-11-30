const { test, expect } = require('@playwright/test');

test('linked LMS student sees CMS profile, timetable, academic history and notifications', async ({ page }) => {
  const mock = `(() => {
    window.supabase = {
      createClient() {
        return {
          auth: {
            getUser: async () => ({ data: { user: { id: 'lms-user-1', email: 'student@example.test' } }, error: null }),
            getSession: async () => ({ data: { session: { access_token: 'verified-lms-session' } }, error: null }),
            onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }),
            signOut: async () => ({ error: null })
          },
          from(table) {
            return {
              select() {
                const query = {
                  eq() { return query; },
                  order() { return query; },
                  limit: async () => ({ data: [], error: null }),
                  maybeSingle: async () => ({ data: table === 'profiles' ? { role: 'student', student_id: 'AIOU-001', full_name: 'Test Student' } : null, error: null })
                };
                return query;
              }
            };
          }
        };
      }
    };
  })();`;
  await page.route('**/supabase-js@2', route => route.fulfill({ status: 200, contentType: 'application/javascript', body: mock }));
  await page.route('**/lms/supabase-config.js', route => route.fulfill({
    status: 200, contentType: 'application/javascript',
    body: "window.AIOU_SUPABASE_URL='https://lms.example';window.AIOU_SUPABASE_PUBLISHABLE_KEY='sb_publishable_lms';"
  }));
  await page.route('**/cms/supabase-config.js', route => route.fulfill({
    status: 200, contentType: 'application/javascript',
    body: "window.AIOU_CMS_SUPABASE_URL='https://cms.example';window.AIOU_CMS_SUPABASE_PUBLISHABLE_KEY='sb_publishable_cms';"
  }));
  let requestHeaders;
  await page.route('https://cms.example/functions/v1/student-identity-link', async route => {
    const origin = route.request().headers().origin || 'http://127.0.0.1:4173';
    if (route.request().method() === 'OPTIONS') {
      await route.fulfill({ status: 200, headers: { 'access-control-allow-origin': origin, 'access-control-allow-methods': 'POST, OPTIONS', 'access-control-allow-headers': 'authorization, apikey, content-type' }, body: 'ok' });
      return;
    }
    requestHeaders = route.request().headers();
    await route.fulfill({
      status: 200, headers: { 'access-control-allow-origin': origin, 'content-type': 'application/json' },
      body: JSON.stringify({
        linked: true,
        profile: { full_name: 'CMS Student', father_name: 'CMS Father', email: 'student@example.test' },
        enrollments: [{ id: 'enrol-1', roll_no: 'AIOU-001', status: 'active', enrolled_on: '2026-01-01', academic_sessions: { name: 'Autumn 2026' } }],
        timetable: [{ course_code: '8425', course_title: 'Education', day_of_week: 1, starts_at: '10:00:00', ends_at: '12:00:00', room: 'Online' }],
        academic_history: [{ id: 'mark-1', course_title: 'Education Assignment', marks: 18, total_marks: 20, record_type: 'Approved CMS assessment', created_at: '2026-11-30T10:00:00Z' }],
        notifications: [{ id: 'notice-1', title: 'Marks approved', message: 'Your marks are now available.', category: 'academic', severity: 'info', created_at: '2026-11-30T10:00:00Z' }]
      })
    });
  });
  await page.goto('/lms/dashboard.html');
  await expect(page.getByText('Student: CMS Student', { exact: true })).toBeVisible();
  await expect(page.getByText(/8425 · Education/)).toBeVisible();
  await expect(page.getByText('Marks approved')).toBeVisible();
  await expect(page.getByText('18 / 20')).toBeVisible();
  expect(requestHeaders.authorization).toBe('Bearer verified-lms-session');
  expect(requestHeaders.apikey).toBe('sb_publishable_cms');
});
