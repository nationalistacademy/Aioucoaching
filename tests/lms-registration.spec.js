const { test, expect } = require('@playwright/test');

function mockSupabase(page, { role = 'student', emailConfirmed = true, students = [] } = {}) {
  const user = {
    id: 'test-user-id',
    email: 'student@example.test',
    email_confirmed_at: emailConfirmed ? '2026-11-30T10:00:00.000Z' : null
  };
  const script = `(() => {
    let linked = false;
    const user = ${JSON.stringify(user)};
    const students = ${JSON.stringify(students)};
    const profile = () => ({
      role: ${JSON.stringify(role)},
      student_id: linked ? 'AIOU-TEST-ROLL' : null,
      full_name: 'Test Account'
    });
    const from = () => ({
      select() {
        const query = {
          eq() { return query; },
          is() { return query; },
          order() { return query; },
          maybeSingle: async () => ({ data: profile(), error: null }),
          single: async () => ({ data: profile(), error: null }),
          limit: async () => ({ data: students, error: null })
        };
        return query;
      }
    });
    window.supabase = {
      createClient() {
        return {
          auth: {
            getUser: async () => ({ data: { user }, error: null }),
            signOut: async () => ({ error: null })
          },
          from,
          functions: {
            invoke: async (_name, { body }) => {
              if (body.action === 'link') {
                linked = true;
                return { data: { linked: true }, error: null };
              }
              if (body.action === 'issue') {
                return {
                  data: {
                    code: 'AIOU-AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA',
                    expires_at: '2026-12-07T12:00:00.000Z'
                  },
                  error: null
                };
              }
              return { data: { valid: true }, error: null };
            }
          }
        };
      }
    };
  })();`;
  return Promise.all([
    page.route('**/supabase-js@2', route => route.fulfill({
      status: 200,
      contentType: 'application/javascript',
      body: script
    })),
    page.route('**/lms/supabase-config.js', route => route.fulfill({
      status: 200,
      contentType: 'application/javascript',
      body: "window.AIOU_SUPABASE_URL='https://example.supabase.co';window.AIOU_SUPABASE_PUBLISHABLE_KEY='sb_publishable_test';"
    }))
  ]);
}

test.describe('LMS student registration-code workflow', () => {
  test('verified unlinked student can redeem a one-time code', async ({ page }) => {
    await mockSupabase(page, { role: 'student' });
    await page.route('**/lms/dashboard.html', route => route.fulfill({
      status: 200,
      contentType: 'text/html',
      body: '<!doctype html><title>Student dashboard test</title><h1>Student dashboard test</h1>'
    }));

    await page.goto('/lms/link-student.html');
    await expect(page.getByRole('heading', { name: /link your aiou student record/i })).toBeVisible();
    await expect(page.locator('#linkForm')).toBeVisible();
    await page.locator('#registrationCode').fill('AIOU-AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA');
    await page.getByRole('button', { name: /verify and link student record/i }).click();
    await expect(page).toHaveURL(/dashboard\.html$/);
    await expect(page.getByRole('heading', { name: /student dashboard test/i })).toBeVisible();
  });

  test('unverified student cannot submit a registration code', async ({ page }) => {
    await mockSupabase(page, { role: 'student', emailConfirmed: false });
    await page.goto('/lms/link-student.html');
    await expect(page.getByText(/pehle apni email verify karein/i)).toBeVisible();
    await expect(page.locator('#linkForm')).toBeHidden();
  });

  test('admin can issue a code for an unlinked student', async ({ page }) => {
    await mockSupabase(page, {
      role: 'admin',
      students: [{
        id: 'student-record-id',
        full_name: 'Test Student',
        roll_no: 'A123456789',
        course: 'BS Test Programme',
        batch: 'Autumn 2026',
        auth_user_id: null
      }]
    });
    await page.goto('/lms/student-access.html');
    await expect(page.getByRole('heading', { name: /student access codes/i })).toBeVisible();
    await expect(page.getByText('Test Student')).toBeVisible();
    await page.getByRole('button', { name: /generate one-time code/i }).click();
    await expect(page.getByLabel(/one-time student registration code/i)).toHaveValue('AIOU-AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA');
    await expect(page.getByText(/new code revokes any earlier unused code/i)).toBeVisible();
  });

  test('non-admin cannot view the unlinked-student list', async ({ page }) => {
    await mockSupabase(page, {
      role: 'student',
      students: [{
        id: 'student-record-id',
        full_name: 'Private Student',
        roll_no: 'A123456789',
        course: 'BS Test Programme',
        batch: 'Autumn 2026',
        auth_user_id: null
      }]
    });
    await page.goto('/lms/student-access.html');
    await expect(page.getByText(/administrator permission required/i)).toBeVisible();
    await expect(page.getByText('Private Student')).toHaveCount(0);
  });
});
