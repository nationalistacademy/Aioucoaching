const { test, expect } = require('@playwright/test');
test('Pomodoro timer starts, pauses and resets selected duration', async ({ page }) => {
 await page.goto('/lms/study-workspace.html');
 await expect(page.locator('#timerDisplay')).toHaveText('25:00');
 await page.getByRole('button',{name:'Start focus'}).click();
 await expect(page.locator('#timerStatus')).toHaveText('In progress');
 await page.getByRole('button',{name:'Pause'}).click();
 await expect(page.locator('#timerStatus')).toHaveText('Paused');
 await page.getByRole('button',{name:'Reset'}).click();
 await expect(page.locator('#timerDisplay')).toHaveText('25:00');
 await page.getByRole('button',{name:'Short break · 5 min'}).click();
 await expect(page.locator('#timerDisplay')).toHaveText('05:00');
});
test('study notes autosave and restore locally', async ({ page }) => {
 await page.goto('/lms/study-workspace.html');
 await page.locator('#studyNotes').fill('Revision: formative assessment');
 await expect(page.locator('#noteCount')).toHaveText('32 / 12000');
 await page.reload();
 await expect(page.locator('#studyNotes')).toHaveValue('Revision: formative assessment');
 await page.getByRole('button',{name:'Clear notes'}).click();
 await expect(page.locator('#studyNotes')).toHaveValue('');
});
test('flashcards reveal answers and navigate', async ({ page }) => {
 await page.goto('/lms/study-workspace.html');
 await expect(page.locator('#flashText')).toHaveText('What is education?');
 await page.getByRole('button',{name:'Reveal flashcard answer'}).click();
 await expect(page.locator('#flashSide')).toHaveText('ANSWER');
 await expect(page.locator('#flashProgress')).toContainText('1 of 4');
 await page.getByRole('button',{name:'Next card'}).click();
 await expect(page.locator('#flashText')).toHaveText('What can shape educational aims?');
});
test('study workspace fits mobile widths and supports dark mode', async ({ page }) => {
 await page.goto('/lms/study-workspace.html');
 await page.locator('[data-theme-toggle]').click();
 await expect(page.locator('body')).toHaveAttribute('data-theme','dark');
 for(const width of [320,375,430,768]){await page.setViewportSize({width,height:850});const d=await page.evaluate(()=>({viewport:document.documentElement.clientWidth,content:document.documentElement.scrollWidth}));expect(d.content,width+'px workspace').toBeLessThanOrEqual(d.viewport)}
});