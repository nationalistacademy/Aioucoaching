const { test, expect } = require('@playwright/test');

test('community page renders accessible core UI and links from the Learning Hub', async ({ page }) => {
  await page.goto('/lms/community.html');
  await expect(page).toHaveTitle(/Student Community/);
  await expect(page.locator('h1')).toHaveText('Community & Q&A');
  await expect(page.getByRole('navigation', { name: 'Student navigation' })).toBeVisible();
  await expect(page.getByRole('button', { name: /Ask a question/ })).toBeVisible();
  await expect(page.getByRole('group', { name: 'Filter discussions by course' })).toBeVisible();
  await page.goto('/lms/learning-hub.html');
  await expect(page.getByRole('link', { name: /Student community/ })).toHaveAttribute('href', './community.html');
});

test('course filters and search update discussion results', async ({ page }) => {
  await page.goto('/lms/community.html');
  await expect(page.locator('.thread-card')).toHaveCount(4);
  await page.getByRole('button', { name: '8601', exact: true }).click();
  await expect(page.locator('.thread-card')).toHaveCount(1);
  await expect(page.locator('.thread-card h3')).toContainText('assignment answer');
  await page.getByRole('button', { name: 'All topics' }).click();
  await page.getByRole('searchbox', { name: 'Search questions or topics' }).fill('literature');
  await expect(page.locator('.thread-card')).toHaveCount(1);
  await expect(page.locator('.thread-card h3')).toContainText('key themes');
});

test('student can add a local demo question and helpful vote is reversible', async ({ page }) => {
  await page.goto('/lms/community.html');
  await page.getByRole('button', { name: /Ask a question/ }).click();
  await page.getByLabel('Course', { exact: true }).selectOption('8602');
  await page.getByLabel('Question title').fill('How can I plan a revision session?');
  await page.getByLabel('Details').fill('I want to break a large topic into smaller tasks. What is a clear way to begin?');
  await page.getByRole('button', { name: 'Post question' }).click();
  await expect(page.getByText('Question added to this browser\'s demo community.')).toBeVisible();
  const card = page.locator('.thread-card').filter({ hasText: 'How can I plan a revision session?' });
  await expect(card).toBeVisible();
  const helpful = card.getByRole('button', { name: /Helpful/ });
  await helpful.click();
  await expect(helpful).toHaveAttribute('aria-pressed', 'true');
  await helpful.click();
  await expect(helpful).toHaveAttribute('aria-pressed', 'false');
});

test('community layout has no horizontal overflow at phone, tablet and desktop widths', async ({ page }) => {
  for (const width of [320, 360, 390, 430, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/lms/community.html');
    const dimensions = await page.evaluate(() => ({
      viewport: document.documentElement.clientWidth,
      content: document.documentElement.scrollWidth
    }));
    expect(dimensions.content, width + 'px community').toBeLessThanOrEqual(dimensions.viewport);
  }
});
