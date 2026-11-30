const { test, expect } = require('@playwright/test');

async function mockAdminClient(page, role = 'admin') {
  const script = `(() => {
    const user = { id: 'admin-test-id', email: 'admin@example.test', email_confirmed_at: '2026-11-30T10:00:00.000Z' };
    const profile = { role: ${JSON.stringify(role)}, full_name: 'Test Admin' };
    const courses = [{
      id: 8425,
      course_code: '8425',
      course_title: 'Educational Psychology',
      programme: 'BS Education',
      level: 'Bachelor',
      credit_hours: 3,
      is_published: true
    }];
    const from = table => ({
      select() {
        const query = {
          eq() { return query; },
          order() { return query; },
          single: async () => ({ data: profile, error: null }),
          limit: async () => ({ data: table === 'courses' ? courses : [], error: null })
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
          from
        };
      }
    };
  })();`;
  await page.route('**/supabase-js@2', route => route.fulfill({
    status: 200,
    contentType: 'application/javascript',
    body: script
  }));
  await page.route('**/lms/supabase-config.js', route => route.fulfill({
    status: 200,
    contentType: 'application/javascript',
    body: "window.AIOU_SUPABASE_URL='https://example.supabase.co';window.AIOU_SUPABASE_PUBLISHABLE_KEY='sb_publishable_test';"
  }));
}

test('admin workspace reads the AIOU catalogue without legacy quiz writes', async ({ page }) => {
  await mockAdminClient(page, 'admin');
  await page.goto('/lms/admin.html');
  await expect(page.getByRole('heading', { name: /academy administration/i })).toBeVisible();
  await expect(page.getByText('Educational Psychology')).toBeVisible();
  await expect(page.getByText('8425')).toBeVisible();
  await expect(page.getByText(/schema integration pending/i)).toBeVisible();
  await expect(page.getByRole('link', { name: /student access codes/i }).first()).toHaveAttribute('href', './student-access.html');
});

test('student account is redirected away from the admin workspace', async ({ page }) => {
  await mockAdminClient(page, 'student');
  await page.route('**/lms/dashboard.html', route => route.fulfill({
    status: 200,
    contentType: 'text/html',
    body: '<!doctype html><title>Student dashboard</title><h1>Student dashboard</h1>'
  }));
  await page.goto('/lms/admin.html');
  await expect(page).toHaveURL(/dashboard\.html$/);
  await expect(page.getByRole('heading', { name: /student dashboard/i })).toBeVisible();
});
