const { test, expect } = require('@playwright/test');

const corePages = [
  '/lms/learning-hub.html',
  '/lms/course-detail.html',
  '/lms/lesson-reader.html',
  '/lms/quiz-player.html',
  '/lms/study-workspace.html',
  '/lms/progress.html'
];

test('core learning routes render with document language, title and primary heading', async ({ page }) => {
  for (const route of corePages) {
    await page.goto(route);
    await expect(page).toHaveTitle(/.+/);
    await expect(page.locator('html')).toHaveAttribute('lang', /.+/);
    await expect(page.locator('h1').first(), route + ' primary heading').toBeVisible();
  }
});

test('core learning routes have named controls and valid internal navigation targets', async ({ page, request }) => {
  for (const route of corePages) {
    await page.goto(route);
    const audit = await page.evaluate(() => {
      const controls = [...document.querySelectorAll('button, input, select, textarea')];
      const unnamed = controls.filter(el => {
        if (el.disabled || el.type === 'hidden') return false;
        const name = el.getAttribute('aria-label') || el.getAttribute('title') ||
          (el.labels && [...el.labels].map(label => label.innerText).join(' ')) ||
          (el.innerText || el.value || '');
        return !String(name).trim();
      }).map(el => el.outerHTML.slice(0, 160));
      const invalidLinks = [...document.querySelectorAll('a[href]')]
        .filter(a => !a.getAttribute('href').trim());
      const imagesWithoutAlt = [...document.images].filter(img => !img.hasAttribute('alt'));
      const mainLandmarks = document.querySelectorAll('main').length;
      return {
        unnamed,
        emptyLinks: invalidLinks.length,
        imagesWithoutAlt: imagesWithoutAlt.length,
        mainLandmarks
      };
    });
    expect(audit.unnamed, route + ' unnamed controls').toEqual([]);
    expect(audit.emptyLinks, route + ' empty links').toBe(0);
    expect(audit.imagesWithoutAlt, route + ' images without alt attributes').toBe(0);
    expect(audit.mainLandmarks, route + ' main landmark').toBeGreaterThanOrEqual(1);

    const links = await page.locator('a[href]').evaluateAll(anchors =>
      [...new Set(anchors.map(a => a.href).filter(href => href.startsWith(location.origin) && !href.includes('#')))]
    );
    for (const href of links) {
      const response = await request.get(href);
      expect(response.status(), route + ' link ' + href).toBeLessThan(400);
    }
  }
});

test('core learning routes remain free of horizontal overflow on common device widths', async ({ page }) => {
  for (const width of [320, 360, 375, 390, 430, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    for (const route of corePages) {
      await page.goto(route);
      const dimensions = await page.evaluate(() => ({
        viewport: document.documentElement.clientWidth,
        content: document.documentElement.scrollWidth
      }));
      expect(dimensions.content, width + 'px ' + route).toBeLessThanOrEqual(dimensions.viewport);
    }
  }
});

test('primary journeys remain keyboard operable', async ({ page }) => {
  await page.goto('/lms/learning-hub.html');
  await page.keyboard.press('Tab');
  const firstFocus = await page.evaluate(() => {
    const el = document.activeElement;
    return !!el && el !== document.body && (el.matches('a,button,input,select,textarea,[tabindex]:not([tabindex="-1"])'));
  });
  expect(firstFocus).toBeTruthy();

  await page.goto('/lms/study-workspace.html');
  const start = page.getByRole('button', { name: 'Start focus' });
  await start.focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#timerStatus')).toHaveText('In progress');
});
