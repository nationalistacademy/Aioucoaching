const { test, expect } = require('@playwright/test');
const fs = require('node:fs');
const path = require('node:path');
const pagePath = path.join(__dirname, '..', 'lms', 'student-profile.html');
const migrationPath = path.join(__dirname, '..', 'supabase', 'migrations', '20261225000000_student_learning_profile_fields.sql');

test('student profile fails closed on a mismatched Supabase project', async ({ page }) => {
  const html = fs.readFileSync(pagePath, 'utf8');
  const safeHtml = html.replaceAll('<script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"></script>', '').replaceAll('<script src="./supabase-config.js"></script>', '');
  await page.setContent(safeHtml);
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
  const executableSql = sql.split(String.fromCharCode(10))
    .filter(line => !line.trimStart().startsWith('--'))
    .join(String.fromCharCode(10));
  const grantPrefix = 'grant update (';
  const grantStart = executableSql.toLowerCase().indexOf(grantPrefix);
  expect(grantStart).toBeGreaterThanOrEqual(0);
  const grantEnd = executableSql.indexOf(')', grantStart);
  const grantedColumns = executableSql.slice(grantStart + grantPrefix.length, grantEnd)
    .split(',').map(column => column.trim()).sort();
  expect(grantedColumns).toEqual(['academic_session','education_level','institution_name','institution_type','subjects'].sort());
  expect(executableSql.toLowerCase()).not.toContain('grant update on table public.profiles to authenticated');
});
