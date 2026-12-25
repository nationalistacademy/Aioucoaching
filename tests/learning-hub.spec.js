const { test, expect } = require('@playwright/test');

test('unified learning hub presents the student workspace and real LMS destinations', async ({ page }) => {
  await page.goto('/lms/learning-hub.html');
  await expect(page).toHaveTitle(/Learning Hub — Nationalist Academy AIOU Coaching/);
  await expect(page.getByRole('heading', { name: /A clearer path to your next academic milestone/i })).toBeVisible();
  await expect(page.getByRole('link', { name: /Open student dashboard/i })).toHaveAttribute('href', './dashboard.html');
  await expect(page.getByRole('link', { name: 'Explore courses' })).toHaveAttribute('href', './dashboard.html#course-catalog');
  await expect(page.getByRole('link', { name: 'Study planner', exact: true })).toHaveAttribute('href', './dashboard.html#study-planner');
  await expect(page.getByRole('link', { name: 'Academic record', exact: true })).toHaveAttribute('href', './dashboard.html#academic-record');
  await expect(page.getByRole('link', { name: 'Notices', exact: true })).toHaveAttribute('href', './dashboard.html#announcements');
});

test('learning hub theme preference toggles and survives reload', async ({ page }) => {
  await page.goto('/lms/learning-hub.html');
  const toggle = page.locator('[data-theme-toggle]');
  await expect(toggle).toHaveAttribute('aria-pressed', 'false');
  await toggle.click();
  await expect(page.locator('body')).toHaveAttribute('data-theme', 'dark');
  await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  await expect(toggle).toHaveAttribute('aria-label', 'Switch to light mode');
  await page.reload();
  await expect(page.locator('body')).toHaveAttribute('data-theme', 'dark');
  await toggle.click();
  await expect(page.locator('body')).toHaveAttribute('data-theme', 'light');
});

test('learning hub remains usable on a narrow mobile viewport', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/lms/learning-hub.html');
  await expect(page.getByRole('navigation', { name: 'Main navigation' })).toBeVisible();
  await expect(page.getByRole('link', { name: /Student sign in/i })).toBeVisible();
  await expect(page.locator('.quick-grid')).toBeVisible();
  const dimensions = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    content: document.documentElement.scrollWidth
  }));
  expect(dimensions.content).toBeLessThanOrEqual(dimensions.viewport);
});
