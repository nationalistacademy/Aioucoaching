const { test, expect } = require('@playwright/test');

test('progress dashboard starts with honest empty states', async ({ page }) => {
  await page.goto('/lms/progress.html');
  await expect(page.getByRole('heading', { name: 'Progress you can trust.' })).toBeVisible();
  await expect(page.locator('#lessonTotal')).toHaveText('0');
  await expect(page.locator('#quizTotal')).toHaveText('0');
  await expect(page.locator('#focusTotal')).toHaveText('0');
  await expect(page.locator('#coursePercent')).toHaveText('0%');
  await expect(page.locator('#weeklyChart')).toContainText('Your weekly activity will appear');
  await expect(page.locator('#topicInsights')).toContainText('No practice attempts yet');
  await expect(page.locator('#recentActivity')).toContainText('Your completed lessons');
});

test('progress dashboard reflects saved lessons, quiz attempts and focus sessions', async ({ page }) => {
  await page.addInitScript(() => {
    const now = new Date().toISOString();
    localStorage.setItem('aio-coaching-learning-demo', JSON.stringify({
      done: [0, 2],
      completedAt: {0: now, 2: now},
      attempts: [{score: 2, total: 3, at: now}, {score: 3, total: 3, at: now}]
    }));
    localStorage.setItem('aio-coaching-focus-sessions', '4');
  });
  await page.goto('/lms/progress.html');
  await expect(page.locator('#lessonTotal')).toHaveText('2');
  await expect(page.locator('#quizTotal')).toHaveText('2');
  await expect(page.locator('#focusTotal')).toHaveText('4');
  await expect(page.locator('#coursePercent')).toHaveText('67%');
  await expect(page.locator('#courseFraction')).toHaveText('2 / 3');
  await expect(page.locator('#topicInsights')).toContainText('83%');
  await expect(page.locator('#weeklyChart .chart-day')).toHaveCount(7);
  await expect(page.locator('#recentActivity .recent-item')).toHaveCount(4);
});

test('progress dashboard theme persists and layout fits supported widths', async ({ page }) => {
  await page.goto('/lms/progress.html');
  await page.locator('[data-theme-toggle]').click();
  await expect(page.locator('body')).toHaveAttribute('data-theme', 'dark');
  await page.reload();
  await expect(page.locator('body')).toHaveAttribute('data-theme', 'dark');
  for (const width of [320, 375, 430, 768]) {
    await page.setViewportSize({ width, height: 850 });
    const dimensions = await page.evaluate(() => ({viewport:document.documentElement.clientWidth,content:document.documentElement.scrollWidth}));
    expect(dimensions.content, width + 'px').toBeLessThanOrEqual(dimensions.viewport);
  }
});
