const base = require('@playwright/test');
const { expect } = base;
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

// These specs drive the export buttons that were repaired for inline-script
// syntax errors, so the downloads are checked instead of only compiling them.

// Any alert/confirm means an export refused to run; dismiss it so the test
// fails on the missing download instead of hanging, and report the message.
const test = base.test.extend({
  page: async ({ page }, use) => {
    const dialogs = [];
    page.on('dialog', dialog => {
      dialogs.push(dialog.message());
      dialog.dismiss().catch(() => {});
    });
    await use(page);
    expect(dialogs, `unexpected page dialogs: ${dialogs.join(' | ')}`).toEqual([]);
  }
});

async function downloadFrom(page, trigger) {
  const [download] = await Promise.all([page.waitForEvent('download'), trigger()]);
  return download;
}

async function docxXml(download) {
  expect(download.suggestedFilename()).toMatch(/\.docx$/i);
  const filePath = await download.path();
  const entries = execFileSync('unzip', ['-Z1', filePath], { encoding: 'utf8' });
  expect(entries).toContain('word/document.xml');
  return execFileSync('unzip', ['-p', filePath, 'word/document.xml'], { encoding: 'utf8' });
}

// Word HTML exports are a BOM-prefixed document; the repaired strings used to
// end inside a script, which truncated this document.
async function wordHtml(download) {
  expect(download.suggestedFilename()).toMatch(/\.doc$/i);
  const bytes = fs.readFileSync(await download.path());
  expect(bytes.subarray(0, 3)).toEqual(Buffer.from([0xef, 0xbb, 0xbf]));
  const html = bytes.subarray(3).toString('utf8');
  expect(html).toContain('urn:schemas-microsoft-com:office:word');
  expect(html.trimEnd().endsWith('</html>')).toBe(true);
  return html;
}

// The bulk downloader packs .docx files inside its ZIP, so the matching entry is
// itself a second ZIP that has to be unpacked before reading document.xml.
async function nestedDocxXml(download) {
  expect(download.suggestedFilename()).toBe('AIOU_Assignments_Batch.zip');
  const zipPath = await download.path();
  const entry = execFileSync('unzip', ['-Z1', zipPath], { encoding: 'utf8' })
    .split('\n').map(line => line.trim()).find(name => name.endsWith('.docx'));
  expect(entry, 'no .docx entry inside the ZIP').toBeTruthy();
  const tempFile = path.join(os.tmpdir(), `qa-docx-${Date.now()}.docx`);
  fs.writeFileSync(tempFile, execFileSync('unzip', ['-p', zipPath, entry]));
  try {
    return execFileSync('unzip', ['-p', tempFile, 'word/document.xml'], { encoding: 'utf8' });
  } finally {
    fs.unlinkSync(tempFile);
  }
}

async function pdfDownload(page, trigger) {
  const download = await downloadFrom(page, trigger);
  expect(download.suggestedFilename()).toMatch(/\.pdf$/i);
  const bytes = fs.readFileSync(await download.path());
  expect(bytes.subarray(0, 4).toString()).toBe('%PDF');
  return download;
}

async function imageDownload(page, trigger, ext) {
  const download = await downloadFrom(page, trigger);
  expect(download.suggestedFilename()).toMatch(new RegExp(`\\.${ext}$`));
  const bytes = fs.readFileSync(await download.path());
  const signature = ext === 'png' ? [0x89, 0x50, 0x4e, 0x47] : [0xff, 0xd8, 0xff];
  expect([...bytes.subarray(0, signature.length)]).toEqual(signature);
  return download;
}

async function printPopup(page, context, trigger) {
  const popupPromise = context.waitForEvent('page');
  await trigger();
  const popup = await popupPromise;
  await popup.waitForLoadState('domcontentloaded');
  return popup;
}

test('academic report generator exports Word and print-to-PDF with chapter content', async ({ page, context }) => {
  await page.goto('/tools/academic-report-generator.html');
  await page.locator('#program').fill('BS Economics');
  await page.locator('#topic').fill('Digital learning and student engagement');
  await page.locator('#agree').check();
  // The structure step calls the AI worker; opening the chapter workspace
  // directly keeps the export path testable offline with the seeded chapters.
  await page.evaluate(() => document.getElementById('next').click());
  await page.locator('#chapters textarea').nth(1).fill('QA chapter marker: export pipeline check.');
  await page.locator('#export').click();
  await expect(page.locator('#preview')).toContainText('QA chapter marker');

  const word = await downloadFrom(page, () => page.locator('#word').click());
  expect(await docxXml(word)).toContain('QA chapter marker');

  const popup = await printPopup(page, context, () => page.locator('#pdf').click());
  await expect(popup.locator('body')).toContainText('QA chapter marker');
});

test('capstone report builder exports Word and print-to-PDF from generated outline and draft', async ({ page, context }) => {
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
  await expect(page.locator('#sectionOut')).toContainText('QA outline marker line two');

  const word = await downloadFrom(page, () => page.locator('#word').click());
  expect(word.suggestedFilename()).toBe('Internship-report-export-QA.docx');
  expect(await docxXml(word)).toContain('QA outline marker line one');

  const popup = await printPopup(page, context, () => page.locator('#pdf').click());
  await expect(popup.locator('body')).toContainText('QA outline marker line two');
});

test('assignment writer downloads a standalone editable HTML file', async ({ page }) => {
  await page.goto('/tools/assignment-writer.html');
  await page.locator('#output').evaluate(el => {
    el.innerHTML = '<h2>QA assignment heading</h2><p>QA assignment body text.</p><table><tr><th>Concept</th><td>Scarcity</td></tr></table>';
  });
  const download = await downloadFrom(page, () => page.getByRole('button', { name: /Download Editable HTML/i }).click());
  expect(download.suggestedFilename()).toBe('AIOU-assignment.html');
  const html = fs.readFileSync(await download.path(), 'utf8');
  expect(html.startsWith('<!doctype html>')).toBe(true);
  expect(html).toContain('QA assignment heading');
  expect(html).toContain('QA assignment body text.');
  expect(html).toContain('<td>Scarcity</td>');
  expect(html.trimEnd().endsWith('</html>')).toBe(true);
});

test('guess paper exports editable Word file and PDF with the added question', async ({ page }) => {
  await page.goto('/tools/guess-paper.html');
  await page.locator('#ag-qText').fill('QA question marker for Word export');
  await page.locator('#ag-addBtn').click();

  const word = await downloadFrom(page, () => page.locator('#ag-bWord').click());
  expect(await wordHtml(word)).toContain('QA question marker for Word export');

  await pdfDownload(page, () => page.locator('#ag-bPdf').click());
});

// Urdu is the default medium. The Word export used to lose its charset meta when
// the document's only <meta charset> was moved, so Urdu opened as mojibake in
// Word; PDF/JPG go through html2canvas and were never charset dependent, but a
// broken export path would stop the download.
test('guess paper Urdu export keeps charset meta and Urdu text, and triggers PDF/JPG downloads', async ({ page }) => {
  const university = 'وفاقی اردو یونیورسٹی اسلام آباد';
  const course = 'معاشیات (402)';
  const question = 'اردو سوال کا متن QA';

  await page.goto('/tools/guess-paper.html');
  await page.locator('#ag-univ').fill(university);
  await page.locator('#ag-course').fill(course);
  await page.locator('#ag-qText').fill(question);
  await page.locator('#ag-addBtn').click();

  // The paper heading must carry the Urdu university, not a hardcoded default.
  await expect(page.locator('#ag-pUniv')).toHaveText(university);

  const word = await downloadFrom(page, () => page.locator('#ag-bWord').click());
  const html = await wordHtml(word);
  expect(html).toContain('<meta charset="utf-8">');
  expect(html).toContain(university);
  expect(html).toContain(course);
  expect(html).toContain(question);
  expect(html).toMatch(/direction:\s*rtl/);

  await pdfDownload(page, () => page.locator('#ag-bPdf').click());
  await imageDownload(page, () => page.locator('#ag-bJpg').click(), 'jpg');
});

test('studio downloads a Word assignment with the draft and student details', async ({ page }) => {
  await page.goto('/tools/studio.html');
  await page.evaluate(() => window.AIOU_STUDIO_GO(4));
  await page.locator('#sName').fill('QA Student');
  await page.locator('#sRoll').fill('QA-1234');
  await page.locator('#sCourse').fill('QA Export Course');
  await page.locator('#sCode').fill('9999');
  await page.locator('#sDraft').fill('QA studio draft marker line one.\n# QA studio heading\nQA studio draft marker line two.');

  const download = await downloadFrom(page, () => page.locator('#btnDoc').click());
  expect(download.suggestedFilename()).toBe('QA_Student_9999_Assignment.docx');
  const documentXml = await docxXml(download);
  expect(documentXml).toContain('QA studio draft marker line one.');
  expect(documentXml).toContain('QA studio heading');
  expect(documentXml).toContain('QA studio draft marker line two.');
});

test('bulk downloader packs per-student Word files into a ZIP', async ({ page }) => {
  await page.goto('/tools/bulk-downloader.html');
  await page.locator('.student-item .s-name').fill('QA Bulk Student');
  await page.locator('.student-item .s-roll').fill('QA-777');
  await page.locator('.student-item .s-course').fill('QA Bulk Course');
  await page.locator('.student-item .s-text').fill('QA bulk assignment marker.');

  const download = await downloadFrom(page, () => page.locator('#generateBtn').click());
  const documentXml = await nestedDocxXml(download);
  expect(documentXml).toContain('QA Bulk Student');
  expect(documentXml).toContain('QA Bulk Course');
  expect(documentXml).toContain('QA bulk assignment marker.');
});

test('pdf tools converts extracted PDF text into a Word document', async ({ page }) => {
  await page.goto('/tools/pdf-tools.html');
  // Build a real one-page PDF in the browser so the extractor has selectable text.
  const pdfBytes = await page.evaluate(async () => {
    const pdf = await PDFLib.PDFDocument.create();
    const font = await pdf.embedFont(PDFLib.StandardFonts.Helvetica);
    pdf.addPage([595, 842]).drawText('QA extract marker for Word export', { x: 60, y: 760, size: 14, font });
    return Array.from(await pdf.save());
  });
  await page.setInputFiles('#pdf', { name: 'qa.pdf', mimeType: 'application/pdf', buffer: Buffer.from(pdfBytes) });
  await page.locator('#extract').click();
  await expect(page.locator('#out')).toContainText('QA extract marker for Word export', { timeout: 20000 });

  const download = await downloadFrom(page, () => page.locator('#word').click());
  expect(download.suggestedFilename()).toBe('extracted-pdf-text.docx');
  expect(await docxXml(download)).toContain('QA extract marker for Word export');
});

test('assignment builder exports Word, single PDF and both-assignment PDFs', async ({ page }) => {
  await page.goto('/tools/Aiou-solved-assignment-builder.html');
  await page.locator('#s-sample').click();
  await page.locator('#s-name').fill('QA Builder Student');
  await page.locator('#s-code').fill('AIOU 9001');

  const word = await downloadFrom(page, () => page.locator('#s-doc').click());
  expect(word.suggestedFilename()).toBe('Assignment_1.doc');
  const html = await wordHtml(word);
  expect(html).toContain('QA Builder Student');
  expect(html).toContain('What is economics?');

  const pdf = await pdfDownload(page, () => page.locator('#s-pdf').click());
  expect(pdf.suggestedFilename()).toBe('Assignment_1_AIOU9001_QA_Builder_Student.pdf');

  await page.locator('#s-t2').click();
  await page.locator('#s-sample').click();
  // Two downloads from one click, so collect the events instead of awaiting
  // two waitForEvent promises (both would resolve on the first file).
  const both = [];
  page.on('download', download => both.push(download));
  await page.locator('#s-both').click();
  await expect.poll(() => both.length, { timeout: 20000 }).toBe(2);
  expect(both.map(download => download.suggestedFilename())).toEqual([
    'Assignment_1_AIOU9001_QA_Builder_Student.pdf',
    'Assignment_2_AIOU9001_QA_Builder_Student.pdf'
  ]);
});

test('assignment cover sheet exports PDF, JPEG and PNG', async ({ page }) => {
  await page.goto('/tools/assignment-cover-sheet.html');
  await page.locator('#i-sname').fill('QA Cover Student');
  await page.locator('#i-code').fill('9002');

  const pdf = await pdfDownload(page, () => page.locator('#b-pdf').click());
  expect(pdf.suggestedFilename()).toBe('AIOU_QA_Cover_Student_9002.pdf');
  const jpg = await imageDownload(page, () => page.locator('#b-jpg').click(), 'jpg');
  expect(jpg.suggestedFilename()).toBe('AIOU_QA_Cover_Student_9002.jpg');
  const png = await imageDownload(page, () => page.locator('#b-png').click(), 'png');
  expect(png.suggestedFilename()).toBe('AIOU_QA_Cover_Student_9002.png');
});

test('image tools converts an uploaded image and downloads it', async ({ page }) => {
  await page.goto('/tools/image-tools.html');
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=', 'base64');
  await page.setInputFiles('#file', { name: 'qa.png', mimeType: 'image/png', buffer: png });
  await page.locator('#preview').waitFor({ state: 'visible' });
  const download = await imageDownload(page, () => page.locator('#convert').click(), 'jpg');
  expect(download.suggestedFilename()).toMatch(/^aiou-image-\d+\.jpg$/);
});

test('pdf tools converts uploaded images into a PDF', async ({ page }) => {
  await page.goto('/tools/pdf-tools.html');
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=', 'base64');
  await page.setInputFiles('#imgs', { name: 'qa.png', mimeType: 'image/png', buffer: png });
  const download = await pdfDownload(page, () => page.locator('#makePdf').click());
  expect(download.suggestedFilename()).toMatch(/^aiou-images-\d+\.pdf$/);
});

test('BS/BBA guess paper exports editable Word file and PDF', async ({ page }) => {
  await page.goto('/tools/bs-bba-guess-paper.html');
  await page.locator('#b-sample').click();
  await page.locator('#m-course').fill('QA Course Export');

  const word = await downloadFrom(page, () => page.locator('#e-doc').click());
  expect(await wordHtml(word)).toContain('QA Course Export');

  await pdfDownload(page, () => page.locator('#e-pdf').click());
});
