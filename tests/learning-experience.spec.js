const { test, expect } = require('@playwright/test');

test('course detail opens the lesson path and shows local progress', async ({ page }) => {
  await page.goto('/lms/course-detail.html');
  await expect(page.getByRole('heading', { name: 'Education Foundations' })).toBeVisible();
  await expect(page.getByRole('link', { name: /Understanding Education/ })).toHaveAttribute('href', './lesson-reader.html?lesson=0');
  await page.getByRole('link', { name: /Start learning/ }).click();
  await expect(page.getByRole('heading', { name: 'Understanding Education' })).toBeVisible();
  await page.getByRole('button', { name: /Mark lesson complete/ }).click();
  await expect(page.getByRole('button', { name: /Lesson completed/ })).toBeDisabled();
});

test('lesson reader navigates to the next unit and practice quiz', async ({ page }) => {
  await page.goto('/lms/lesson-reader.html?lesson=1');
  await expect(page.getByRole('heading', { name: 'Aims and Functions of Education' })).toBeVisible();
  await page.getByRole('link', { name: /Next lesson/ }).click();
  await expect(page.getByRole('heading', { name: 'Learning and the Learner' })).toBeVisible();
  await page.getByRole('link', { name: /Next lesson/ }).click();
  await expect(page.getByRole('heading', { name: 'Test your understanding' })).toBeVisible();
});

test('practice quiz provides explanations and can be retried', async ({ page }) => {
  await page.goto('/lms/quiz-player.html');
  await expect(page.locator('#quizForm .lx-question')).toHaveCount(3);
  await page.locator('input[name="q0"][value="0"]').check();
  await page.locator('input[name="q1"][value="1"]').check();
  await page.locator('input[name="q2"][value="2"]').check();
  await page.getByRole('button', { name: 'Submit answers' }).click();
  await expect(page.locator('#quizResult')).toContainText('3 / 3 correct');
  await expect(page.locator('#feedback0')).toBeVisible();
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(page.locator('#quizResult')).toBeHidden();
  await expect(page.locator('input[name="q0"]:checked')).toHaveCount(0);
});

test('course, lesson and quiz screens support persistent dark mode', async ({ page }) => {
  await page.goto('/lms/learning-hub.html');
  for (const path of ['/lms/course-detail.html', '/lms/lesson-reader.html', '/lms/quiz-player.html']) {
    await page.evaluate(() => localStorage.removeItem('aio-coaching-study-theme'));
    await page.goto(path);
    const toggle = page.locator('[data-theme-toggle]');
    await expect(toggle).toBeVisible();
    await toggle.click();
    await expect(page.locator('body')).toHaveAttribute('data-theme', 'dark');
    await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(23, 22, 21)');
    await page.reload();
    await expect(page.locator('body')).toHaveAttribute('data-theme', 'dark');
  }
});

test('learning screens fit small phone, standard phone and tablet widths', async ({ page }) => {
  for (const width of [320, 375, 430, 768]) {
    await page.setViewportSize({ width, height: 850 });
    for (const path of ['/lms/course-detail.html','/lms/lesson-reader.html','/lms/quiz-player.html']) {
      await page.goto(path);
      const dimensions = await page.evaluate(() => ({ viewport: document.documentElement.clientWidth, content: document.documentElement.scrollWidth }));
      expect(dimensions.content, width + 'px ' + path).toBeLessThanOrEqual(dimensions.viewport);
    }
  }
});
