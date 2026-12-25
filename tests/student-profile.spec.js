const { test, expect } = require('@playwright/test');
const fs = require('node:fs');
const path = require('node:path');
const pagePath = path.join(__dirname, '..', 'lms', 'student-profile.html');
const migrationPath = path.join(__dirname, '..', 'supabase', 'migrations', '20261225000000_student_learning_profile_fields.sql');

test('student profile fails closed on a mismatched Supabase project', async ({ page }) => {
  await page.route('**/supabase-config.js', route => route.fulfill({
    status: 200, contentType: 'application/javascript',
    body: "window.AIOU_SUPABASE_URL='https://tjfqkawhojobdartjoki.supabase.co';window.AIOU_SUPABASE_PUBLISHABLE_KEY='public-test-key';"
  }));
  await page.route('https://cdn.jsdelivr.net/**', route => route.abort());
  await page.goto('file://' + pagePath);
  await expect(page.locator('#notice')).toContainText('Profile saving temporarily disabled');
  await expect(page.locator('#profileForm')).toBeHidden();
});

test('profile page has no role, student-id, marks or marketing-consent inputs', async () => {
  const html = fs.readFileSync(pagePath, 'utf8');
  expect(html).toContain("EXPECTED_PROJECT_REF = 'ktmeipbspavgvgecqzwg'");
  expect(html).toContain(".eq('id',authData.user.id)");
  expect(html).not.toMatch(/name=["'](?:role|student_id|marks|marketing_consent)["']/i);
  expect(html).toContain('email_confirmed_at');
});

test('profile migration grants updates only to learner pathway fields', async () => {
  const sql = fs.readFileSync(migrationPath, 'utf8');
  expect(sql).toContain('grant update (');
  for (const field of ['education_level','institution_type','institution_name','academic_session','subjects']) expect(sql).toContain(field);
  expect(sql).not.toMatch(/grant update\s+on\s+table\s+public\.profiles\s+to\s+authenticated/i);
  expect(sql).not.toMatch(/\b(role|student_id|password_changed_at)\s*,/i);
});
