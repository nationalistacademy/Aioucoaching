const { test, expect } = require('@playwright/test');

async function installDashboardFixtures(page) {
  await page.route('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2', route => route.fulfill({
    contentType: 'application/javascript',
    body: `window.supabase = { createClient: () => ({
      auth: {
        getUser: async () => ({ data: { user: { id: 'demo-student', email: 'demo@student.test', user_metadata: { full_name: 'Demo Student' } } }, error: null }),
        onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }),
        signOut: async () => ({ error: null })
      },
      from: (table) => {
        const data = {
          profiles: { full_name: 'Demo Student', student_id: 'DEMO-001', programme: 'BS English', password_changed_at: '2026-01-01T00:00:00Z' },
          semesters: [],
          academic_records: [],
          study_plans: [],
          courses: [
            { id: 'course-1', course_code: '8601', course_title: 'Education Foundations', programme: 'B.Ed', credit_hours: 3 },
            { id: 'course-2', course_code: 'BSENG-101', course_title: 'Introduction to English', programme: 'BS English', credit_hours: 3 }
          ],
          enrollments: []
        };
        const builder = {
          select() { return this; }, eq() { return this; }, order() { return this; }, limit() { return this; },
          maybeSingle: async () => ({ data: data[table] || null, error: null }),
          then(resolve, reject) { return Promise.resolve({ data: data[table] || [], error: null }).then(resolve, reject); }
        };
        return builder;
      }
    }) }; `
  }));
  await page.route('**/lms/supabase-config.js', route => route.fulfill({
    contentType: 'application/javascript',
    body: "window.AIOU_SUPABASE_URL='https://demo.supabase.co';window.AIOU_SUPABASE_PUBLISHABLE_KEY='demo-key';"
  }));
}

test('student dashboard renders the premium workspace and filters courses', async ({ page }) => {
  await installDashboardFixtures(page);
  await page.goto('/lms/dashboard.html');
  await expect(page.getByRole('heading', { name: /Learn with focus/i })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Welcome back, Demo Student' })).toBeVisible();
  await expect(page.locator('.rail-nav')).toBeVisible();
  await expect(page.locator('#courseSearch')).toBeVisible();
  await expect(page.locator('#courses')).toContainText('Education Foundations');
  await expect(page.locator('#courses')).toContainText('Introduction to English');
  await page.getByRole('searchbox', { name: 'Search courses' }).fill('8601');
  await expect(page.locator('#courses')).toContainText('Education Foundations');
  await expect(page.locator('#courses')).not.toContainText('Introduction to English');
});

test('student dashboard is usable at a 375px mobile viewport', async ({ page }) => {
  await installDashboardFixtures(page);
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/lms/dashboard.html');
  await expect(page.getByRole('heading', { name: /Learn with focus/i })).toBeVisible();
  await expect(page.locator('.rail-nav')).toBeVisible();
  await expect(page.locator('#courseSearch')).toBeVisible();
  const dimensions = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    content: document.documentElement.scrollWidth
  }));
  expect(dimensions.content).toBeLessThanOrEqual(dimensions.viewport);
});
