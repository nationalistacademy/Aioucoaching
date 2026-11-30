const { test, expect } = require('@playwright/test');

async function mockDashboard(page) {
  const mock = `(() => {
    window.supabase = {
      createClient() {
        return {
          auth: {
            getUser: async () => ({ data: { user: { id: 'student-1', email: 'student@example.test', user_metadata: { full_name: 'Demo Student' } } }, error: null }),
            getSession: async () => ({ data: { session: { access_token: 'test-token' } }, error: null }),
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
                  maybeSingle: async () => ({ data: table === 'profiles' ? { role: 'student', student_id: 'AIOU-TEST-1', full_name: 'Demo Student' } : null, error: null })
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
    body: "window.AIOU_SUPABASE_URL='https://lms.example';window.AIOU_SUPABASE_PUBLISHABLE_KEY='public-test-key';"
  }));
  await page.route('**/cms/supabase-config.js', route => route.fulfill({
    status: 200, contentType: 'application/javascript',
    body: "window.AIOU_CMS_SUPABASE_URL='';window.AIOU_CMS_SUPABASE_PUBLISHABLE_KEY='';"
  }));
  await page.goto('/lms/dashboard.html');
  await expect(page.locator('.wrap')).toBeVisible();
}

test('premium dashboard keeps existing academic sections visible', async ({ page }) => {
  await mockDashboard(page);
  await expect(page.getByRole('heading', { name: 'Academic records' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Study plan' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Assignment submissions' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Study & attendance log' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'AIOU course catalogue' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Transcript import history' })).toBeVisible();
});

test('student can switch dashboard theme and language', async ({ page }) => {
  await mockDashboard(page);
  await page.locator('#themeToggle').click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.locator('#languageToggle').click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'ur');
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await expect(page.getByRole('heading', { name: 'تعلیمی ریکارڈ' })).toBeVisible();
});

test('mobile dashboard uses bottom navigation and hides desktop sidebar', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await mockDashboard(page);
  await expect(page.locator('.mobile-nav')).toBeVisible();
  await expect(page.locator('.sidebar')).toBeHidden();
  await expect(page.locator('.wrap')).toBeVisible();
});
