const { test, expect } = require('@playwright/test');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

// These specs cover the export handlers that were repaired for inline-script
// syntax errors, so the buttons are exercised end to end instead of only
// compiling the inline JavaScript.

function assertDocx(download, filePath) {
  expect(download.suggestedFilename()).toMatch(/\.docx$/i);
  const bytes = fs.readFileSync(filePath);
  expect(bytes.length).toBeGreaterThan(1000);
  expect(bytes.subarray(0, 2).toString()).toBe('PK');
  const listing = execFileSync('unzip', ['-l', filePath], { encoding: 'utf8' });
  expect(listing).toContain('word/document.xml');
  return execFileSync('unzip', ['-p', filePath, 'word/document.xml'], { encoding: 'utf8' });
}

function assertMsWordDoc(download, filePath, expectedText) {
  expect(download.suggestedFilename()).toMatch(/\.doc$/i);
  const bytes = fs.readFileSync(filePath);
  expect(bytes.length).toBeGreaterThan(500);
  // Word HTML exports start with a UTF-8 BOM so Word detects the encoding.
  expect(bytes.subarray(0, 3)).toEqual(Buffer.from([0xef, 0xbb, 0xbf]));
  const html = bytes.subarray(3).toString('utf8');
  expect(html).toContain('urn:schemas-microsoft-com:office:word');
  expect(html).toContain(expectedText);
  expect(html.trimEnd().endsWith('</html>')).toBe(true);
  return html;
}

function zipEntryEndingWith(filePath, suffix) {
  const entries = execFileSync('unzip', ['-Z1', filePath], { encoding: 'utf8' })
    .split('\n').map(entry => entry.trim()).filter(Boolean);
  const match = entries.find(entry => entry.endsWith(suffix));
  expect(match, `no ${suffix} inside ${entries.join(', ')}`).toBeTruthy();
  return match;
}

// The bulk downloader packs .docx files inside the ZIP, so the entry itself is a
// second ZIP that has to be unpacked before reading word/document.xml.
function documentXmlFromZipEntry(zipPath, entry) {
  const tempFile = path.join(os.tmpdir(), `qa-docx-${Date.now()}-${Math.random().toString(16).slice(2)}.docx`);
  fs.writeFileSync(tempFile, execFileSync('unzip', ['-p', zipPath, entry]));
  try {
    return execFileSync('unzip', ['-p', tempFile, 'word/document.xml'], { encoding: 'utf8' });
  } finally {
    fs.unlinkSync(tempFile);
  }
}

function collectDialogs(page) {
  const messages = [];
  page.on('dialog', dialog => {
    messages.push(dialog.message());
    dialog.dismiss().catch(() => {});
  });
  return messages;
}

async function expectPdfDownload(page, trigger) {
  const downloadPromise = page.waitForEvent('download');
  await trigger();
  const download = await downloadPromise;
  const filePath = await download.path();
  const pdf = fs.readFileSync(filePath);
  expect(pdf.subarray(0, 4).toString()).toBe('%PDF');
  expect(pdf.length).toBeGreaterThan(1000);
  return download;
}

test('academic report generator exports Word and print-to-PDF with chapter content', async ({ page, context }) => {
  const dialogs = collectDialogs(page);
  await page.goto('/tools/academic-report-generator.html');
  await expect(page.getByRole('heading', { name: /Complete Academic Report Generator/i })).toBeVisible();
  await page.locator('#program').fill('BS Economics');
  await page.locator('#topic').fill('Digital learning and student engagement');
  await page.locator('#agree').check();

  // The structure step calls the AI worker; opening the chapter workspace
  // directly keeps the export path testable offline with the seeded chapters.
  await page.evaluate(() => document.getElementById('next').click());
  await page.locator('#chapters textarea').nth(1).fill('QA chapter marker: export pipeline check.');
  await page.locator('#export').click();
  await expect(page.locator('#preview')).toContainText('QA chapter marker');

  const wordDownloadPromise = page.waitForEvent('download');
  await page.locator('#word').click();
  const wordDownload = await wordDownloadPromise;
  const documentXml = assertDocx(wordDownload, await wordDownload.path());
  expect(documentXml).toContain('QA chapter marker');
  expect(documentXml).toContain('Digital learning and student engagement');

  const popupPromise = context.waitForEvent('page');
  await page.locator('#pdf').click();
  const popup = await popupPromise;
  await popup.waitForLoadState('domcontentloaded');
  await expect(popup.locator('body')).toContainText('QA chapter marker');
  const pdf = await popup.pdf({ format: 'A4', printBackground: true });
  expect(pdf.subarray(0, 4).toString()).toBe('%PDF');
  expect(pdf.length).toBeGreaterThan(1000);

  expect(dialogs, dialogs.join('\n')).toEqual([]);
});

test('capstone report builder exports Word and print-to-PDF from generated outline and draft', async ({ page, context }) => {
  const dialogs = collectDialogs(page);
  await page.goto('/tools/report-builder.html');
  await page.locator('#topic').fill('Internship report export QA');
  await page.locator('#ethical').check();
  // Keep the export test offline: the AI call is stubbed, the outline/draft
  // buttons and both download handlers stay the real ones.
  await page.evaluate(() => {
    window.AIOU.ai.ask = () => Promise.resolve({ ok: true, text: 'QA outline marker line one\nQA outline marker line two' });
  });

  await page.locator('#outline').click();
  await expect(page.locator('#output')).toContainText('QA outline marker');
  await page.locator('#draft').click();
  await expect(page.locator('#sectionOut')).toContainText('QA outline marker');

  const wordDownloadPromise = page.waitForEvent('download');
  await page.locator('#word').click();
  const wordDownload = await wordDownloadPromise;
  const documentXml = assertDocx(wordDownload, await wordDownload.path());
  expect(documentXml).toContain('QA outline marker line one');
  expect(wordDownload.suggestedFilename()).toBe('Internship-report-export-QA.docx');

  const popupPromise = context.waitForEvent('page');
  await page.locator('#pdf').click();
  const popup = await popupPromise;
  await popup.waitForLoadState('domcontentloaded');
  await expect(popup.locator('body')).toContainText('QA outline marker');
  const pdf = await popup.pdf({ format: 'A4', printBackground: true });
  expect(pdf.subarray(0, 4).toString()).toBe('%PDF');
  expect(pdf.length).toBeGreaterThan(1000);

  expect(dialogs, dialogs.join('\n')).toEqual([]);
});

test('assignment writer downloads a standalone editable HTML file with the edited content', async ({ page }) => {
  const dialogs = collectDialogs(page);
  await page.goto('/tools/assignment-writer.html');
  await page.locator('#output').evaluate(el => {
    el.innerHTML = '<h2>QA assignment heading</h2><p>QA assignment body text.</p><table><tr><th>Concept</th><td>Scarcity</td></tr></table>';
  });

  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: /Download Editable HTML/i }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe('AIOU-assignment.html');
  const html = fs.readFileSync(await download.path(), 'utf8');
  expect(html.startsWith('<!doctype html>')).toBe(true);
  expect(html).toContain('QA assignment heading');
  expect(html).toContain('QA assignment body text.');
  expect(html).toContain('<td>Scarcity</td>');
  expect(html.trimEnd().endsWith('</html>')).toBe(true);

  expect(dialogs, dialogs.join('\n')).toEqual([]);
});

test('guess paper exports editable Word file and PDF with the added question', async ({ page }) => {
  const dialogs = collectDialogs(page);
  await page.goto('/tools/guess-paper.html');
  await expect(page.locator('#ag-paper')).toBeVisible();
  await page.locator('#ag-qText').fill('QA question marker for Word export');
  await page.locator('#ag-addBtn').click();
  await expect(page.locator('#ag-paper')).toContainText('QA question marker for Word export');

  const wordDownloadPromise = page.waitForEvent('download');
  await page.locator('#ag-bWord').click();
  const wordDownload = await wordDownloadPromise;
  assertMsWordDoc(wordDownload, await wordDownload.path(), 'QA question marker for Word export');

  await expectPdfDownload(page, () => page.locator('#ag-bPdf').click());

  expect(dialogs, dialogs.join('\n')).toEqual([]);
});

test('studio downloads a Word assignment with the draft and student details', async ({ page }) => {
  const dialogs = collectDialogs(page);
  await page.goto('/tools/studio.html');
  await page.evaluate(() => window.AIOU_STUDIO_GO(4));
  await page.locator('#sName').fill('QA Student');
  await page.locator('#sRoll').fill('QA-1234');
  await page.locator('#sCourse').fill('QA Export Course');
  await page.locator('#sCode').fill('9999');
  await page.locator('#sDraft').fill('QA studio draft marker line one.\n# QA studio heading\nQA studio draft marker line two.');

  const downloadPromise = page.waitForEvent('download');
  await page.locator('#btnDoc').click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe('QA_Student_9999_Assignment.docx');
  const documentXml = assertDocx(download, await download.path());
  expect(documentXml).toContain('QA studio draft marker line one.');
  expect(documentXml).toContain('QA studio heading');
  expect(documentXml).toContain('QA studio draft marker line two.');
  expect(documentXml).toContain('QA Export Course');
  expect(documentXml).toContain('QA-1234');
  await expect(page.locator('#st4')).toContainText('Download ho gayi');

  expect(dialogs, dialogs.join('\n')).toEqual([]);
});

test('bulk downloader packs per-student Word files into a ZIP', async ({ page }) => {
  const dialogs = collectDialogs(page);
  await page.goto('/tools/bulk-downloader.html');
  await page.locator('.student-item .s-name').fill('QA Bulk Student');
  await page.locator('.student-item .s-roll').fill('QA-777');
  await page.locator('.student-item .s-course').fill('QA Bulk Course');
  await page.locator('.student-item .s-text').fill('QA bulk assignment marker.\nSecond QA bulk line.');

  const downloadPromise = page.waitForEvent('download');
  await page.locator('#generateBtn').click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe('AIOU_Assignments_Batch.zip');
  await expect(page.locator('#status')).toContainText('Successfully generated 1 files in ZIP');
  const filePath = await download.path();
  const entry = zipEntryEndingWith(filePath, '.docx');
  expect(entry).toContain('qa_bulk_student');
  const documentXml = documentXmlFromZipEntry(filePath, entry);
  expect(documentXml).toContain('QA Bulk Student');
  expect(documentXml).toContain('QA Bulk Course');
  expect(documentXml).toContain('QA bulk assignment marker.');

  expect(dialogs, dialogs.join('\n')).toEqual([]);
});

test('pdf tools converts extracted PDF text into a Word document', async ({ page }) => {
  const dialogs = collectDialogs(page);
  await page.goto('/tools/pdf-tools.html');
  // Build a real one-page PDF in the browser so the extractor has selectable text.
  const pdfBytes = await page.evaluate(async () => {
    const pdf = await PDFLib.PDFDocument.create();
    const font = await pdf.embedFont(PDFLib.StandardFonts.Helvetica);
    const firstPage = pdf.addPage([595, 842]);
    firstPage.drawText('QA extract marker for Word export', { x: 60, y: 760, size: 14, font });
    return Array.from(await pdf.save());
  });
  await page.setInputFiles('#pdf', { name: 'qa.pdf', mimeType: 'application/pdf', buffer: Buffer.from(pdfBytes) });
  await page.locator('#extract').click();
  await expect(page.locator('#out')).toContainText('QA extract marker for Word export', { timeout: 20000 });

  const downloadPromise = page.waitForEvent('download');
  await page.locator('#word').click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe('extracted-pdf-text.docx');
  const documentXml = assertDocx(download, await download.path());
  expect(documentXml).toContain('QA extract marker for Word export');

  expect(dialogs, dialogs.join('\n')).toEqual([]);
});

test('BS/BBA guess paper exports editable Word file and PDF with sample paper content', async ({ page }) => {
  const dialogs = collectDialogs(page);
  await page.goto('/tools/bs-bba-guess-paper.html');
  await expect(page.locator('#apg-host .apg-pg').first()).toBeVisible();
  await page.locator('#b-sample').click();
  await page.locator('#m-course').fill('QA Course Export');
  await page.locator('#m-course').blur();

  const wordDownloadPromise = page.waitForEvent('download');
  await page.locator('#e-doc').click();
  const wordDownload = await wordDownloadPromise;
  assertMsWordDoc(wordDownload, await wordDownload.path(), 'QA Course Export');

  await expectPdfDownload(page, () => page.locator('#e-pdf').click());

  expect(dialogs, dialogs.join('\n')).toEqual([]);
});
