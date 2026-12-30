const { test, expect } = require('@playwright/test');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const root = path.resolve(__dirname, '..');
const htmlFiles = [];
function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith('.') || entry.name === 'node_modules' || entry.name === 'theme' || entry.name === 'dist') continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else if (entry.isFile() && entry.name.toLowerCase().endsWith('.html')) htmlFiles.push(full);
  }
}
walk(root);

test('repository-local HTML links and in-page anchors resolve', async () => {
  const missing = [];
  for (const file of htmlFiles) {
    const html = fs.readFileSync(file, 'utf8');
    const ids = new Set([...html.matchAll(/\bid\s*=\s*["']([^"']+)["']/gi)].map(m => m[1]));
    for (const match of html.matchAll(/\b(?:href|src)\s*=\s*["']([^"']+)["']/gi)) {
      const raw = match[1].trim();
      // Firebase config is injected only during Pages deployment from repository variables.
      if (raw === './config.js' && path.relative(root, file).split(path.sep).join('/') === 'firebase/index.html') continue;
      if (!raw || ['http:', 'https:', '//', 'mailto:', 'tel:', 'javascript:', 'data:', 'blob:'].some(prefix => raw.toLowerCase().startsWith(prefix))) continue;
      if (raw.includes('$' + '{') || /PASTE_YOUR_|YOUR_.*_HERE/i.test(raw)) continue;
      // /p/ URLs are Blogger-hosted page routes, not repository file paths.
      if (/^\/p\//i.test(raw)) continue;
      const clean = raw.split('#')[0].split('?')[0];
      if (!clean) {
        const hash = raw.includes('#') ? decodeURIComponent(raw.slice(raw.indexOf('#') + 1)) : '';
        if (hash && !ids.has(hash)) missing.push(path.relative(root, file) + ' -> missing anchor #' + hash);
        continue;
      }
      let target;
      try {
        // Vite entrypoints are source files under frontend/, not root-level public assets.
        const relativeFile = path.relative(root, file).split(path.sep).join('/');
        target = relativeFile === 'frontend/index.html' && clean.startsWith('/src/')
          ? path.resolve(root, 'frontend', decodeURIComponent(clean).slice(1))
          : clean.startsWith('/')
            ? path.resolve(root, decodeURIComponent(clean).slice(1))
            : path.resolve(path.dirname(file), decodeURIComponent(clean));
      } catch {
        missing.push(path.relative(root, file) + ' -> invalid path ' + raw);
        continue;
      }
      if (target === root) target = path.join(root, 'index.html');
      if (fs.existsSync(target) && fs.statSync(target).isDirectory()) {
        target = path.join(target, 'index.html');
      }
      if (!target.startsWith(root + path.sep)) {
        missing.push(path.relative(root, file) + ' -> path escapes repository: ' + raw);
      } else if (!fs.existsSync(target) || !fs.statSync(target).isFile()) {
        missing.push(path.relative(root, file) + ' -> missing local target ' + raw);
      }
    }
  }
  expect(missing, missing.join('\n')).toEqual([]);
});

test('homepage renders on desktop and mobile without horizontal overflow', async ({ page }) => {
  for (const viewport of [{ width: 1365, height: 900 }, { width: 390, height: 844 }]) {
    await page.setViewportSize(viewport);
    await page.goto('/');
    await expect(page.getByRole('heading', { name: /AIOU Coaching/i }).first()).toBeVisible();
    await expect(page.getByRole('link', { name: /Report Engine/i }).first()).toHaveAttribute('href', '/p/tools.html');
    const dimensions = await page.evaluate(() => ({
      viewport: document.documentElement.clientWidth,
      content: document.documentElement.scrollWidth
    }));
    expect(dimensions.content, `horizontal overflow at ${viewport.width}px: ${JSON.stringify(dimensions)}`).toBeLessThanOrEqual(dimensions.viewport + 1);
  }
});


test('mobile navigation and site search are interactive', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/ui/index.html');
  const menu = page.locator('.menu');
  await menu.click();
  await expect(menu).toHaveAttribute('aria-expanded', 'true');
  await page.locator('.mobile-nav a[href="#assignments"]').click();
  await expect(menu).toHaveAttribute('aria-expanded', 'false');
  await expect(page.locator('#assignments')).toBeVisible();

  const search = page.getByRole('button', { name: 'Search this site' });
  await search.click();
  await page.getByRole('searchbox', { name: 'Search AIOU Coaching' }).fill('Assignment Writer');
  await page.getByRole('button', { name: 'Search', exact: true }).click();
  await expect(page.locator('.search-status')).toContainText('matching section');
});

test('report engine supports mobile and desktop layouts and report generation flow', async ({ page }) => {
  for (const viewport of [{ width: 390, height: 844 }, { width: 1365, height: 900 }]) {
  await page.setViewportSize(viewport);
  await page.goto('/tools/aiou-report-engine.html');
  await expect(page.getByRole('heading', { name: /Project setup/i })).toBeVisible();
  await page.locator('#program').fill('BS Economics');
  await page.locator('#student').fill('QA Student');
  await page.locator('#topic').fill('Effects of digital learning on student engagement');
  await page.locator('#agree').check();
  await page.locator('#generate').click();
  await expect(page.locator('#structurePanel')).toBeVisible();
  await page.locator('#toContent').click();
  await expect(page.locator('#contentPanel')).toBeVisible();
  await expect(page.locator('#sections textarea').first()).toBeVisible();
  const dimensions = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    content: document.documentElement.scrollWidth
  }));
  expect(dimensions.content, `report engine horizontal overflow at ${viewport.width}px: ${JSON.stringify(dimensions)}`).toBeLessThanOrEqual(dimensions.viewport + 1);
  }
});

test('DOCX export downloads a non-empty Office document', async ({ page }) => {
  await page.goto('/tools/aiou-report-engine.html');
  await expect.poll(() => page.evaluate(() => Boolean(window.docx && window.docx.Packer && typeof window.saveAs === 'function')), { timeout: 20000, message: 'DOCX/FileSaver libraries failed to load from primary and fallback CDNs' }).toBe(true);
  await page.locator('#program').fill('BS Economics');
  await page.locator('#student').fill('QA Student');
  await page.locator('#topic').fill('Effects of digital learning on student engagement');
  await page.locator('#agree').check();
  await page.locator('#generate').click();
  await page.locator('#toContent').click();
  await page.locator('#toExport').click();
  await expect(page.locator('#preview')).toContainText('Effects of digital learning');
  const downloadPromise = page.waitForEvent('download');
  await page.locator('#word').click();
  const download = await downloadPromise;
  const filePath = await download.path();
  expect(filePath).toBeTruthy();
  const bytes = fs.readFileSync(filePath);
  expect(bytes.length).toBeGreaterThan(1000);
  expect(bytes.subarray(0, 2).toString()).toBe('PK');
  const zipListing = execFileSync('unzip', ['-l', filePath], { encoding: 'utf8' });
  expect(zipListing).toContain('word/document.xml');
  const documentXml = execFileSync('unzip', ['-p', filePath, 'word/document.xml'], { encoding: 'utf8' });
  expect(documentXml).toContain('Effects of digital learning');
  expect(download.suggestedFilename()).toMatch(/\.docx$/i);
});

test('PDF export opens a populated print document that Chromium can render as PDF', async ({ page, context }) => {
  await page.goto('/tools/aiou-report-engine.html');
  await page.locator('#program').fill('BS Economics');
  await page.locator('#student').fill('QA Student');
  await page.locator('#topic').fill('Effects of digital learning on student engagement');
  await page.locator('#agree').check();
  await page.locator('#generate').click();
  await page.locator('#toContent').click();
  await page.locator('#toExport').click();
  const popupPromise = context.waitForEvent('page');
  await page.locator('#pdf').click();
  const popup = await popupPromise;
  await popup.waitForLoadState('domcontentloaded');
  await expect(popup.locator('body')).toContainText('Effects of digital learning');
  const pdf = await popup.pdf({ format: 'A4', printBackground: true });
  expect(pdf.subarray(0, 4).toString()).toBe('%PDF');
  expect(pdf.length).toBeGreaterThan(1000);
  const pdfSource = pdf.toString('latin1');
  const pageObjects = pdfSource.match(/\/Type\s*\/Page\b/g) || [];
  expect(pageObjects.length, 'PDF should paginate cover, contents and report sections').toBeGreaterThanOrEqual(3);
  await expect(popup.locator('body')).toContainText('Chapter 1 — Introduction');
  await expect(popup.locator('body')).toContainText('References');
});


test('PWA manifest and offline shell are wired without exposing LMS routes to cache', async ({ page, request }) => {
  // PWA support is attached to the standalone app, not the Blogger homepage fragment.
  await page.goto('/tools/aiou-report-engine.html');
  const manifestResponse = await request.get('/manifest.webmanifest');
  expect(manifestResponse.ok()).toBeTruthy();
  const manifest = await manifestResponse.json();
  expect(manifest.name).toContain('AIOU Coaching');
  expect(manifest.start_url).toContain('source=pwa');
  expect(manifest.scope).toBe('./');
  expect(manifest.theme_color).toBe('#f67938');

  const swResponse = await request.get('/sw.js');
  expect(swResponse.ok()).toBeTruthy();
  const sw = await swResponse.text();
  expect(sw).toContain('offline.html');
  expect(sw).toMatch(/isLms\s*=\s*url\s*=>/);
  expect(sw).toContain('/lms');
  expect(sw).toContain('isFirebase');
  expect(sw).toContain('/firebase');
  await expect(page.locator('link[rel="manifest"]')).toHaveAttribute('href', '../manifest.webmanifest');
  await expect(page.locator('script[src="../js/pwa.js"]')).toHaveCount(1);
  await expect.poll(() => page.evaluate(async () => Boolean(await navigator.serviceWorker.getRegistration()))).toBe(true);
});


test('React Assignment Writer route supports outline editing and editable HTML export', async ({ page }) => {
  test.skip(Number(process.versions.node.split('.')[0]) < 20, 'Vite 7 browser preview requires Node 20+; covered by Node 20/22 and Browser QA.');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/study/assignment');
  await expect(page.getByRole('heading', { name: 'Assignment Writer' })).toBeVisible();
  await page.getByLabel('Assignment questions / task instructions').fill('Q1. Explain the topic.\\nQ2. Give one practical example.');
  await page.getByRole('button', { name: 'Build my outline' }).click();
  const editor = page.getByLabel('Draft content');
  await expect(editor).toContainText('Question 1: Q1. Explain the topic.');
  await editor.fill('My own verified draft content.');
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download editable HTML' }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe('aiou-assignment-draft.html');
  const dimensions = await page.evaluate(() => ({ viewport: document.documentElement.clientWidth, content: document.documentElement.scrollWidth }));
  expect(dimensions.content).toBeLessThanOrEqual(dimensions.viewport + 1);
});

test('React Report Builder route supports section drafting, HTML export and print preview', async ({ page, context }) => {
  test.skip(Number(process.versions.node.split('.')[0]) < 20, 'Vite 7 browser preview requires Node 20+; covered by Node 20/22 and Browser QA.');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/study/report');
  await expect(page.getByRole('heading', { name: 'Academic Report Builder' })).toBeVisible();
  await page.getByLabel('Programme / department').fill('BS English');
  await page.getByLabel('Topic (approved or proposed)').fill('A student-proposed research topic');
  await page.getByRole('button', { name: 'Build section workspace' }).click();
  const section = page.getByLabel(/01 · Introduction and background/);
  await section.fill('My verified introduction notes.');
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download editable HTML' }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe('aiou-report-draft.html');
  const docxDownloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download Word (.docx)' }).click();
  const wordDownload = await docxDownloadPromise;
  expect(wordDownload.suggestedFilename()).toBe('aiou-report-draft.docx');
  const wordPath = await wordDownload.path();
  expect(fs.readFileSync(wordPath).subarray(0, 2).toString()).toBe('PK');
  const documentXml = execFileSync('unzip', ['-p', wordPath, 'word/document.xml'], { encoding: 'utf8' });
  expect(documentXml).toContain('My verified introduction notes.');

  const popupPromise = context.waitForEvent('page');
  await page.getByRole('button', { name: 'Print / Save PDF' }).click();
  const popup = await popupPromise;
  await popup.waitForLoadState('domcontentloaded');
  await expect(popup.locator('body')).toContainText('My verified introduction notes.');
  const dimensions = await page.evaluate(() => ({ viewport: document.documentElement.clientWidth, content: document.documentElement.scrollWidth }));
  expect(dimensions.content).toBeLessThanOrEqual(dimensions.viewport + 1);
});

test('React Assignment Cover Page supports live details, template selection, HTML export and print', async ({ page }) => {
  test.skip(Number(process.versions.node.split('.')[0]) < 20, 'React preview server requires Node 20+; covered by Node 20/22 and Browser QA.');
  const pageErrors = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/study/cover-page');
  expect(pageErrors, pageErrors.join('\\n')).toEqual([]);
  await expect(page.getByRole('heading', { name: 'Assignment Cover Page' })).toBeVisible();
  await page.getByLabel('Student name').fill('Ayesha Example');
  await page.getByLabel('Course code').fill('ENG-101');
  await page.getByLabel('Course title').fill('Academic Writing');
  await page.getByLabel('Include assignment row').check();
  await page.getByLabel('Assignment number').fill('Assignment 2');
  await page.getByRole('button', { name: 'Modern circles' }).click();
  await expect(page.locator('.cover-page-paper')).toContainText('Ayesha Example');
  await expect(page.locator('.cover-page-paper')).toContainText('ENG-101');
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download editable HTML' }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe('aiou-assignment-cover.html');
  const html = fs.readFileSync(await download.path(), 'utf8');
  expect(html).toContain('Ayesha Example');
  expect(html).toContain('Assignment 2');
  const pdfPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download PDF' }).click();
  const pdf = await pdfPromise;
  expect(pdf.suggestedFilename()).toBe('aiou-assignment-cover.pdf');
  expect(fs.readFileSync(await pdf.path()).subarray(0, 4).toString()).toBe('%PDF');
  const pngPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download PNG' }).click();
  const png = await pngPromise;
  expect(fs.readFileSync(await png.path()).subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a');
  const jpgPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download JPG' }).click();
  const jpg = await jpgPromise;
  expect(fs.readFileSync(await jpg.path()).subarray(0, 2).toString('hex')).toBe('ffd8');
  await page.evaluate(() => { window.print = () => { window.__printed = true; }; });
  await page.getByRole('button', { name: 'Print / Save PDF' }).click();
  await expect.poll(() => page.evaluate(() => window.__printed)).toBe(true);
  const dimensions = await page.evaluate(() => ({ viewport: document.documentElement.clientWidth, content: document.documentElement.scrollWidth }));
  expect(dimensions.content).toBeLessThanOrEqual(dimensions.viewport + 1);
});

test('React Assignment Cover Sheet preserves Urdu tutor form, uploaded logo and printable A4 export', async ({ page }) => {
  test.skip(Number(process.versions.node.split('.')[0]) < 20, 'React preview server requires Node 20+; covered by Node 20/22 and Browser QA.');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/study/cover-sheet');
  await expect(page.getByRole('heading', { name: 'Assignment Cover Sheet' })).toBeVisible();
  await page.getByLabel('Student name').fill('Muhammad Example');
  await page.getByLabel('Student ID / registration').fill('123-456-7890');
  await page.getByLabel('Student full address').fill('Karachi');
  await page.getByLabel('Course title').fill('English');
  await page.getByLabel('Course code').fill('8601');
  await page.getByLabel('Tutor name').fill('Tutor Example');
  await page.getByLabel('Tutor phone').fill('03001234567');
  await page.getByLabel('Student phone').fill('03111234567');
  await page.getByLabel('Optional logo').setInputFiles({ name: 'logo.png', mimeType: 'image/png', buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/Z9sAAAAASUVORK5CYII=', 'base64') });
  await expect(page.locator('.cover-sheet-paper')).toContainText('Muhammad Example');
  await expect(page.locator('.cover-sheet-paper')).toContainText('Tutor Example');
  await expect(page.locator('.cover-sheet-paper')).toContainText('یہ حصہ ٹیوٹر پُر کریں گے');
  await expect(page.locator('.sheet-digits')).toContainText('1234567890');
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download editable HTML' }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe('aiou-assignment-cover-sheet.html');
  const html = fs.readFileSync(await download.path(), 'utf8');
  expect(html).toContain('Tutor Example');
  expect(html).toContain('1234567890');
  expect(html).not.toContain('123-456-7890');
  expect(html).toContain('03001234567');
  expect(html).toContain('03111234567');
  expect(html).toContain('حاصل کردہ نمبر');
  expect(html).toContain('data:image/png;base64');
  const pdfPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download PDF' }).click();
  const pdf = await pdfPromise;
  expect(fs.readFileSync(await pdf.path()).subarray(0, 4).toString()).toBe('%PDF');
  const pngPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download PNG' }).click();
  const png = await pngPromise;
  expect(fs.readFileSync(await png.path()).subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a');
  const jpgPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download JPG' }).click();
  const jpg = await jpgPromise;
  expect(fs.readFileSync(await jpg.path()).subarray(0, 2).toString('hex')).toBe('ffd8');
  await page.evaluate(() => { window.print = () => { window.__printed = true; }; });
  await page.getByRole('button', { name: 'Print / Save PDF' }).click();
  await expect.poll(() => page.evaluate(() => window.__printed)).toBe(true);
  await page.emulateMedia({ media: 'print' });
  await expect(page.locator('.cover-sheet-paper')).toBeVisible();
  const dimensions = await page.evaluate(() => ({ viewport: document.documentElement.clientWidth, content: document.documentElement.scrollWidth }));
  expect(dimensions.content).toBeLessThanOrEqual(dimensions.viewport + 1);
});


test('React Image Tools route supports local image preview, aspect-ratio resize and PNG download', async ({ page }) => {
  test.skip(Number(process.versions.node.split('.')[0]) < 20, 'Vite 7 browser preview requires Node 20+; covered by Node 20/22 and Browser QA.');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/study/image-tools');
  await expect(page.getByRole('heading', { name: 'Image Tools' })).toBeVisible();
  await page.getByLabel('Choose image file').setInputFiles({
    name: 'tiny.png',
    mimeType: 'image/png',
    buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/p2sAAAAASUVORK5CYII=', 'base64')
  });
  await expect(page.getByAltText('Selected image preview')).toBeVisible();
  await expect(page.getByRole('status')).toContainText('Image ready');
  await page.getByLabel('Width (px)').fill('2');
  await expect(page.getByLabel('Height (px)')).toHaveValue('2');
  await page.getByLabel('Output format').selectOption('image/png');
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Convert & Download' }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe('aiou-image-converted.png');
  const filePath = await download.path();
  expect(filePath).toBeTruthy();
  const bytes = fs.readFileSync(filePath);
  expect(bytes.subarray(0, 8)).toEqual(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  await expect(page.getByRole('status')).toContainText('Download ready');
  const dimensions = await page.evaluate(() => ({ viewport: document.documentElement.clientWidth, content: document.documentElement.scrollWidth }));
  expect(dimensions.content).toBeLessThanOrEqual(dimensions.viewport + 1);
});


test('React PDF Tools route creates an A4 PDF from selected local images', async ({ page }) => {
  test.skip(Number(process.versions.node.split('.')[0]) < 20, 'Vite 7 browser preview requires Node 20+; covered by Node 20/22 and Browser QA.');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/study/pdf-tools');
  await expect(page.getByRole('heading', { name: 'PDF Tools' })).toBeVisible();
  await page.getByLabel('Choose JPG or PNG images').setInputFiles({ name: 'tiny.png', mimeType: 'image/png', buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/Z9sAAAAASUVORK5CYII=', 'base64') });
  await expect(page.getByText(/1 image\(s\) ready/)).toBeVisible();
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Create & Download PDF' }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe('aiou-images-to-pdf.pdf');
  const bytes = fs.readFileSync(await download.path());
  expect(bytes.subarray(0, 4).toString()).toBe('%PDF');
  expect(bytes.length).toBeGreaterThan(800);
  const dimensions = await page.evaluate(() => ({ viewport: document.documentElement.clientWidth, content: document.documentElement.scrollWidth }));
  expect(dimensions.content).toBeLessThanOrEqual(dimensions.viewport + 1);
});


test('React Calculator supports real keypad arithmetic, decimal input, errors and keyboard controls', async ({ page }) => {
  test.skip(Number(process.versions.node.split('.')[0]) < 20, 'Vite 7 browser preview requires Node 20+; covered by Node 20/22 and Browser QA.');
  const pageErrors = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/study/calculator');
  const display = page.getByLabel('Calculator display');
  await expect(page.getByRole('heading', { name: 'AIOU Coaching Calculator' })).toBeVisible();
  await expect(display).toHaveText('0');

  await page.getByRole('button', { name: '2', exact: true }).click();
  await page.getByRole('button', { name: 'Add' }).click();
  await page.getByRole('button', { name: '3', exact: true }).click();
  await page.getByRole('button', { name: 'Multiply' }).click();
  await page.getByRole('button', { name: '4', exact: true }).click();
  await page.getByRole('button', { name: 'Equals' }).click();
  await expect(display).toHaveText('14');
  await expect(page.locator('.calc-hint')).toContainText('Calculated');

  await page.getByRole('button', { name: 'AC', exact: true }).click();
  await page.getByRole('button', { name: '0', exact: true }).click();
  await page.getByRole('button', { name: '.', exact: true }).click();
  await page.getByRole('button', { name: '5', exact: true }).click();
  await page.getByRole('button', { name: 'Add' }).click();
  await page.getByRole('button', { name: '1', exact: true }).click();
  await page.getByRole('button', { name: '.', exact: true }).click();
  await page.getByRole('button', { name: '2', exact: true }).click();
  await page.getByRole('button', { name: '5', exact: true }).click();
  await page.getByRole('button', { name: 'Equals' }).click();
  await expect(display).toHaveText('1.75');

  await page.getByRole('button', { name: 'AC', exact: true }).click();
  await page.getByRole('button', { name: '8', exact: true }).click();
  await page.getByRole('button', { name: 'Divide' }).click();
  await page.getByRole('button', { name: '0', exact: true }).click();
  await page.getByRole('button', { name: 'Equals' }).click();
  await expect(page.locator('.calc-hint')).toContainText('zero');

  await page.getByRole('button', { name: 'AC', exact: true }).click();
  await page.keyboard.type('7+5');
  await page.keyboard.press('Enter');
  await expect(display).toHaveText('12');
  await expect(page.locator('.calc-hint')).toContainText('Calculated');
  const dimensions = await page.evaluate(() => ({ viewport: document.documentElement.clientWidth, content: document.documentElement.scrollWidth }));
  expect(dimensions.content).toBeLessThanOrEqual(dimensions.viewport + 1);
  expect(pageErrors, pageErrors.join('\\n')).toEqual([]);
});
