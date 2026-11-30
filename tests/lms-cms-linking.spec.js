const { test, expect } = require('@playwright/test');

test('CMS staff can issue a one-time code for an existing student record', async ({ page }) => {
  const mock = `(() => {
    window.supabase = {
      createClient() {
        return {
          auth: { getSession: async () => ({ data: { session: { access_token: 'cms-session' } }, error: null }) },
          rpc: async () => ({ data: { is_super_admin: true, roles: [] }, error: null }),
          from(table) {
            return {
              select() {
                const query = {
                  eq() { return query; },
                  order() { return query; },
                  limit: async () => ({ data: table === 'people' ? [{ id: 'person-1', full_name: 'Test Student', email: 'student@example.test' }] : [], error: null })
                };
                return query;
              }
            };
          },
          functions: { invoke: async (name, options) => ({
            data: name === 'student-identity-link' && options.body.action === 'issue'
              ? { code: 'AIOU-LINK-' + 'A'.repeat(48), expires_at: '2026-12-07T12:00:00.000Z' }
              : null,
            error: null
          }) }
        };
      }
    };
  })();`;
  await page.route('**/supabase-js@2', route => route.fulfill({ status: 200, contentType: 'application/javascript', body: mock }));
  await page.route('**/cms/supabase-config.js', route => route.fulfill({
    status: 200, contentType: 'application/javascript',
    body: "window.AIOU_CMS_SUPABASE_URL='https://cms.example';window.AIOU_CMS_SUPABASE_PUBLISHABLE_KEY='sb_publishable_test';"
  }));
  await page.goto('/cms/student-linking.html');
  await expect(page.getByText('Authorized. Select the existing CMS student record.')).toBeVisible();
  await page.locator('#student').selectOption('person-1');
  await page.getByRole('button', { name: 'Issue one-time link code' }).click();
  await expect(page.locator('#code')).toContainText('AIOU-LINK-');
});

test('CMS student-link code issuer denies a non-authorized account', async ({ page }) => {
  const mock = `(() => {
    window.supabase = {
      createClient() {
        return {
          auth: { getSession: async () => ({ data: { session: { access_token: 'cms-session' } }, error: null }) },
          rpc: async () => ({ data: { is_super_admin: false, roles: ['teacher'] }, error: null })
        };
      }
    };
  })();`;
  await page.route('**/supabase-js@2', route => route.fulfill({ status: 200, contentType: 'application/javascript', body: mock }));
  await page.route('**/cms/supabase-config.js', route => route.fulfill({
    status: 200, contentType: 'application/javascript',
    body: "window.AIOU_CMS_SUPABASE_URL='https://cms.example';window.AIOU_CMS_SUPABASE_PUBLISHABLE_KEY='sb_publishable_test';"
  }));
  await page.goto('/cms/student-linking.html');
  await expect(page.getByText(/Only Super Admin or authorized receptionist/)).toBeVisible();
  await expect(page.locator('#controls')).toBeHidden();
});

test('LMS student can redeem a CMS link code using the verified LMS session', async ({ page }) => {
  const mock = `(() => {
    const user = { id: 'lms-user-1', email: 'student@example.test', email_confirmed_at: '2026-11-30T10:00:00.000Z' };
    window.supabase = {
      createClient() {
        return {
          auth: {
            getUser: async () => ({ data: { user }, error: null }),
            getSession: async () => ({ data: { session: { access_token: 'lms-session' } }, error: null })
          },
          from(table) {
            return {
              select() {
                const query = {
                  eq() { return query; },
                  maybeSingle: async () => ({ data: table === 'profiles' ? { role: 'student', student_id: 'AIOU-001' } : null, error: null })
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
  const calls = [];
  await page.route('https://cms.example/functions/v1/student-identity-link', async route => {
    const body = route.request().postDataJSON(); calls.push(body);
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body.action === 'status' ? { linked: false } : { linked: true }) });
  });
  await page.goto('/lms/link-cms-student.html');
  await expect(page.getByText(/Your LMS student account is verified/)).toBeVisible();
  await page.locator('#code').fill('AIOU-LINK-' + 'A'.repeat(48));
  await page.getByRole('button', { name: 'Link my CMS student record' }).click();
  await expect(page.getByText(/identities are now linked/)).toBeVisible();
  expect(calls.map(call => call.action)).toEqual(['status', 'redeem']);
});
