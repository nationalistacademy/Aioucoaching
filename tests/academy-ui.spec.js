const { test, expect } = require('@playwright/test');

const mockSupabase = `
window.supabase = {
  createClient: () => ({
    auth: {
      getUser: async () => ({
        data: { user: { id: 'student-qa-1', email: 'student@example.test', app_metadata: { role: window.__academyRole || 'student' } } },
        error: null
      }),
      signOut: async () => ({ error: null })
    },
    from: (table) => {
      let inserted = null;
      const builder = {
        select: () => builder,
        eq: () => builder,
        order: () => builder,
        insert: (value) => { inserted = value; return builder; },
        update: () => builder,
        single: async () => ({ data: { id: 'request-qa-1', status: 'pending', created_at: '2026-12-05T12:00:00.000Z' }, error: null }),
        maybeSingle: async () => ({ data: { id: 'request-qa-1' }, error: null }),
        then: (resolve, reject) => Promise.resolve({
          data: table === 'academy_offerings' ? [{
            id: 'offering-qa-1',
            slug: 'research-skills',
            title: 'Research Skills Workshop',
            summary: 'Build a clear research plan and academic writing skills.',
            description: 'Sample test offering.',
            institution_name: 'Multi-university',
            programme_name: 'Academic skills',
            course_code: null,
            category: 'research_skills',
            delivery_mode: 'live_group',
            language: 'Bilingual',
            starts_at: null,
            ends_at: null,
            schedule_summary: 'Weekend sessions · PKT',
            timezone: 'Asia/Karachi',
            enrollment_opens_at: null,
            enrollment_closes_at: null,
            fee_amount: 2500,
            currency: 'PKR',
            status: 'published'
          }] : [],
          error: null
        }).then(resolve, reject)
      };
      return builder;
    }
  })
};
`;

async function mockSupabaseFor(page, role = 'student') {
  await page.addInitScript((value) => { window.__academyRole = value; }, role);
  await page.route('**/npm/@supabase/supabase-js@2', route => route.fulfill({
    status: 200,
    contentType: 'application/javascript',
    body: mockSupabase
  }));
}

test('student academy catalogue renders, filters and submits a request', async ({ page }) => {
  await mockSupabaseFor(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/lms/academy.html');

  await expect(page.getByRole('heading', { name: 'Learn with a clear plan.' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Research Skills Workshop' })).toBeVisible();
  await expect(page.getByText('PKR')).toHaveCount(0); // Currency is formatted by Intl, not hard-coded as a label.

  await page.getByRole('button', { name: 'Request a place' }).click();
  await page.getByLabel('Message to the academy (optional)').fill('Please share the weekend timetable.');
  await page.getByRole('button', { name: 'Submit request' }).click();
  await expect(page.locator('#requests')).toContainText('pending');
  await expect(page.locator('#notice')).toContainText('not a payment or course-access confirmation');

  const dimensions = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    content: document.documentElement.scrollWidth
  }));
  expect(dimensions.content).toBeLessThanOrEqual(dimensions.viewport + 1);
});

test('academy admin workspace rejects a normal student account', async ({ page }) => {
  await mockSupabaseFor(page, 'student');
  await page.goto('/lms/academy-admin.html');
  await expect(page.locator('#notice')).toContainText('trusted app_metadata.role = admin');
  await expect(page.locator('#workspace')).toBeHidden();
});

test('trusted admin can open academy offering and enrollment management', async ({ page }) => {
  await mockSupabaseFor(page, 'admin');
  await page.setViewportSize({ width: 1365, height: 900 });
  await page.goto('/lms/academy-admin.html');
  await expect(page.getByRole('heading', { name: 'Create academy offering' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Enrollment requests' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#identity')).toContainText('Trusted administrator');

  const dimensions = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    content: document.documentElement.scrollWidth
  }));
  expect(dimensions.content).toBeLessThanOrEqual(dimensions.viewport + 1);
});
