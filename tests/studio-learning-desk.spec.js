const { test, expect } = require('@playwright/test');

test.describe('AI Learning Desk', () => {
  test('requires consent and renders generated text safely', async ({ page }) => {
    let calls = 0;
    await page.route('https://worker.example.test/**', async route => {
      calls += 1;
      const body = route.request().postDataJSON();
      expect(body.messages[1].content).toContain('Introduction to Communication');
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({
        choices: [{ message: { content: '<img src=x onerror=alert(1)>\nStudy notes ready' } }]
      }) });
    });
    await page.goto('/tools/studio.html');
    await page.evaluate(() => localStorage.setItem('aiou_ids_v2', JSON.stringify([{
      id: 'qa-worker', name: 'QA Worker', url: 'https://worker.example.test/api', token: 'test-token',
      model: 'deepseek-chat', enabled: true
    }])));
    await page.reload();
    await page.getByRole('button', { name: /AI Learning Desk/i }).click();
    await page.locator('#ldTopic').fill('Introduction to Communication');
    await page.locator('#ldGenerate').click();
    await expect(page.locator('#aiou-toast')).toContainText('consent');
    expect(calls).toBe(0);
    await page.locator('#ldConsent').check();
    await page.locator('#ldGenerate').click();
    await expect(page.locator('#ldOutput')).toContainText('Study notes ready');
    await expect(page.locator('#ldOutput img')).toHaveCount(0);
    expect(calls).toBe(1);
    await expect(page.locator('#ldConsent')).not.toBeChecked();
  });

  test('switches tasks and requires a student-authored draft for feedback', async ({ page }) => {
    await page.goto('/tools/studio.html');
    await page.getByRole('button', { name: /AI Learning Desk/i }).click();
    await page.locator('#ldTask').selectOption('feedback');
    await expect(page.locator('#ldDraftWrap')).toBeVisible();
    await page.locator('#ldTopic').fill('Explain communication barriers');
    await page.locator('#ldConsent').check();
    await page.locator('#ldGenerate').click();
    await expect(page.locator('#aiou-toast')).toContainText('30');
    await expect(page.locator('#ldDraftWrap')).toBeVisible();
  });

  test('fits a narrow mobile viewport without horizontal overflow', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 800 });
    await page.goto('/tools/studio.html');
    await page.getByRole('button', { name: /AI Learning Desk/i }).click();
    const dimensions = await page.evaluate(() => ({
      viewport: document.documentElement.clientWidth,
      content: document.documentElement.scrollWidth,
      offenders: Array.from(document.querySelectorAll('body *')).map(el => {
        const r = el.getBoundingClientRect();
        return {tag: el.tagName, id: el.id, cls: String(el.className || '').slice(0, 80), left: Math.round(r.left), right: Math.round(r.right), width: Math.round(r.width)};
      }).filter(x => x.right > document.documentElement.clientWidth + 1).sort((a,b) => b.right-a.right).slice(0, 15)
    }));
    console.log('AI Learning Desk mobile overflow diagnostics:', JSON.stringify(dimensions));
    expect(dimensions.content).toBeLessThanOrEqual(dimensions.viewport + 1);
  });
});
