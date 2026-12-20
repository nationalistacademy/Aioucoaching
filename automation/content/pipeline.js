#!/usr/bin/env node
'use strict';

/**
 * SEO content pipeline for AIOU Coaching.
 *
 * Reads reviewed article briefs from automation/content/queue.json, renders
 * Blogger post fragments (post/<slug>/post.html), static blog pages
 * (site/blog/<slug>.html) and a schedule snapshot for the CMS
 * (cms/content-schedule.json).
 *
 * Commands:
 *   node automation/content/pipeline.js check              validate queue + verify outputs in sync
 *   node automation/content/pipeline.js generate           render drafts and approved sources
 *   node automation/content/pipeline.js publish [--today=YYYY-MM-DD]  publish due approved items
 *
 * No external API, no network call, no third-party dependency.
 * Publishing to this repository does NOT publish to Blogger. A Blogger post
 * fragment still needs manual paste or explicit owner approval.
 */

const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..', '..');
const QUEUE_FILE = path.join(__dirname, 'queue.json');
const DRAFT_DIR = path.join(__dirname, 'drafts');
const POST_DIR = path.join(ROOT, 'post');
const BLOG_DIR = path.join(ROOT, 'site', 'blog');
const CATALOG_FILE = path.join(__dirname, 'catalog.json');
const CMS_SCHEDULE_FILE = path.join(ROOT, 'cms', 'content-schedule.json');

const BLOGGER_SITE = 'https://aioucoaching.blogspot.com';
const STATIC_SITE = 'https://nationalistacademy.github.io/AIOUN-Coaching';
const SITE_NAME = 'AIOU Coaching';
const AUTHOR = 'AIOU Coaching Editorial';
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const BANNED_PATTERNS = [
  /guaranteed?\s+(rank|ranking|marks|pass|admission|result|approval)/i,
  /rank\s*(#|no\.?\s*)?1\b/i,
  /100%\s*(pass|guarantee|success|accurate|original)/i,
  /official\s+aiou\s+(website|page|portal)/i,
  /we\s+are\s+affiliated\s+with\s+aiou/i,
  /buy\s+(traffic|backlinks|followers)/i,
  /click\s+exchange/i
];

function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
}

function todayKarachi() {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Karachi', year: 'numeric', month: '2-digit', day: '2-digit'
  }).formatToParts(new Date());
  const get = (t) => parts.find((p) => p.type === t).value;
  return `${get('year')}-${get('month')}-${get('day')}`;
}

function validDate(value) {
  if (typeof value !== 'string' || !ISO_DATE.test(value)) return false;
  const d = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

function readQueue() {
  return JSON.parse(fs.readFileSync(QUEUE_FILE, 'utf8'));
}

function writeJson(file, value) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, `${JSON.stringify(value, null, 2)}\n`);
}

function plainText(item) {
  const chunks = [item.quick_answer || ''];
  for (const s of item.sections || []) {
    chunks.push(s.heading || '', ...(s.paragraphs || []), ...(s.bullets || []), ...(s.steps || []));
    if (s.table) {
      chunks.push(...(s.table.headers || []));
      for (const row of s.table.rows || []) chunks.push(...row);
    }
  }
  for (const f of item.faqs || []) chunks.push(f.q || '', f.a || '');
  return chunks.join(' ');
}

function wordCount(text) {
  return text.split(/\s+/).filter(Boolean).length;
}

function validateQueue(queue) {
  const errors = [];
  const warnings = [];
  const fail = (id, message) => errors.push(`${id || '(queue)'}: ${message}`);
  if (!queue || !Array.isArray(queue.items)) {
    errors.push('(queue): items must be an array');
    return { errors, warnings };
  }
  const slugs = new Set();
  const titles = new Set();

  for (const item of queue.items) {
    const id = item && item.id ? item.id : '(unknown)';
    if (!item || typeof item !== 'object') { fail(id, 'item must be an object'); continue; }
    if (!SLUG_RE.test(item.slug || '')) fail(id, 'slug must be kebab-case');
    else if (slugs.has(item.slug)) fail(id, `duplicate slug ${item.slug}`);
    else slugs.add(item.slug);
    if (!item.title || item.title.length < 25 || item.title.length > 70) fail(id, 'title must be 25-70 characters');
    else if (titles.has(item.title.toLowerCase())) fail(id, 'duplicate title');
    else titles.add(item.title.toLowerCase());
    if (!item.meta_description || item.meta_description.length < 110 || item.meta_description.length > 165) {
      fail(id, 'meta_description must be 110-165 characters');
    }
    if (!item.primary_keyword) fail(id, 'primary_keyword is required');
    if (!item.search_intent) fail(id, 'search_intent is required');
    if (!['draft', 'scheduled', 'published'].includes(item.status)) fail(id, 'status must be draft, scheduled or published');
    if (typeof item.approved !== 'boolean') fail(id, 'approved must be boolean');
    if (!validDate(item.scheduled_for)) fail(id, 'scheduled_for must be a YYYY-MM-DD date');
    if (item.status === 'scheduled' && item.approved && item.scheduled_for < todayKarachi()) {
      warnings.push(`${id}: approved and due (${item.scheduled_for}); run publish`);
    }
    if (!item.quick_answer || item.quick_answer.length < 80 || item.quick_answer.length > 420) {
      fail(id, 'quick_answer must be 80-420 characters');
    }
    if (!Array.isArray(item.sections) || item.sections.length < 3) fail(id, 'at least 3 sections are required');
    for (const [i, s] of (item.sections || []).entries()) {
      if (!s.heading || s.heading.length < 4) fail(id, `section ${i + 1} needs a heading`);
      const hasBody = (s.paragraphs && s.paragraphs.length) || (s.bullets && s.bullets.length) ||
        (s.steps && s.steps.length) || (s.table && s.table.rows && s.table.rows.length);
      if (!hasBody) fail(id, `section ${i + 1} has no content`);
    }
    if (!Array.isArray(item.faqs) || item.faqs.length < 2) fail(id, 'at least 2 FAQs are required');
    for (const [i, f] of (item.faqs || []).entries()) {
      if (!f.q || !f.a) fail(id, `FAQ ${i + 1} needs q and a`);
    }
    if (!Array.isArray(item.internal_links) || item.internal_links.length < 2) fail(id, 'at least 2 internal_links are required');
    for (const l of item.internal_links || []) {
      if (!l.label || !l.url) fail(id, 'internal link needs label and url');
      else if (!/^https:\/\/aioucoaching\.blogspot\.com\//.test(l.url)) fail(id, `internal link must use ${BLOGGER_SITE}: ${l.url}`);
    }
    if (!Array.isArray(item.sources) || item.sources.length < 1) fail(id, 'at least 1 source is required');
    for (const s of item.sources || []) {
      if (!s.label || !/^https:\/\//.test(s.url || '')) fail(id, 'source needs label and HTTPS url');
    }
    const words = wordCount(plainText(item));
    if (words < 450) fail(id, `article body is too short (${words} words, minimum 450)`);
    const combined = `${item.title} ${item.meta_description} ${plainText(item)}`;
    if (item.primary_keyword && !item.title.toLowerCase().includes(item.primary_keyword.toLowerCase())) {
      fail(id, 'primary_keyword must appear in the title');
    }
    if (item.primary_keyword && !plainText(item).toLowerCase().includes(item.primary_keyword.toLowerCase())) {
      fail(id, 'primary_keyword must appear in the article body');
    }
    for (const pattern of BANNED_PATTERNS) {
      if (pattern.test(combined)) fail(id, `banned claim pattern matched: ${pattern}`);
    }
  }
  return { errors, warnings };
}

const ARTICLE_CSS = `
.aio-article{--aio-ink:#172338;--aio-muted:#58677d;--aio-line:#dce4ef;--aio-soft:#f4f8fc;--aio-accent:#b8470f;color:var(--aio-ink);line-height:1.75}
.aio-article .aio-quick-answer{background:var(--aio-soft);border-inline-start:4px solid #f67938;border-radius:14px;padding:16px 18px;margin:0 0 24px}
.aio-article .aio-quick-answer strong{display:block;color:var(--aio-accent);margin-bottom:6px}
.aio-article h2{font-size:1.35rem;line-height:1.3;margin:28px 0 10px}
.aio-article h3{font-size:1.1rem;margin:20px 0 8px}
.aio-article p{margin:0 0 14px}
.aio-article ul,.aio-article ol{margin:0 0 16px;padding-inline-start:1.3rem}
.aio-article li{margin-bottom:6px}
.aio-article table{width:100%;border-collapse:collapse;margin:0 0 18px;font-size:.95rem}
.aio-article th,.aio-article td{border:1px solid var(--aio-line);padding:9px 11px;text-align:start;vertical-align:top}
.aio-article th{background:var(--aio-soft)}
.aio-article .aio-table-scroll{overflow-x:auto;max-width:100%}
.aio-article details{border:1px solid var(--aio-line);border-radius:12px;padding:12px 14px;margin-bottom:10px}
.aio-article summary{cursor:pointer;font-weight:600}
.aio-article .aio-meta{font-size:.88rem;color:var(--aio-muted);margin-top:24px;border-top:1px solid var(--aio-line);padding-top:12px}
`.trim();

function renderSection(s) {
  const parts = [`<h2>${esc(s.heading)}</h2>`];
  for (const p of s.paragraphs || []) parts.push(`<p>${esc(p)}</p>`);
  for (const sub of s.subsections || []) {
    parts.push(`<h3>${esc(sub.heading)}</h3>`);
    for (const p of sub.paragraphs || []) parts.push(`<p>${esc(p)}</p>`);
    for (const b of sub.bullets || []) parts.push(`<li>${esc(b)}</li>`);
    for (const st of sub.steps || []) parts.push(`<li>${esc(st)}</li>`);
  }
  if (s.bullets && s.bullets.length) {
    parts.push(`<ul>${s.bullets.map((b) => `<li>${esc(b)}</li>`).join('')}</ul>`);
  }
  if (s.steps && s.steps.length) {
    parts.push(`<ol>${s.steps.map((b) => `<li>${esc(b)}</li>`).join('')}</ol>`);
  }
  if (s.table && s.table.headers && s.table.rows) {
    const head = `<thead><tr>${s.table.headers.map((h) => `<th scope="col">${esc(h)}</th>`).join('')}</tr></thead>`;
    const rows = `<tbody>${s.table.rows.map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody>`;
    parts.push(`<div class="aio-table-scroll"><table>${head}${rows}</table></div>`);
  }
  return parts.join('\n');
}

function renderBody(item) {
  const parts = [];
  parts.push(`<div class="aio-article">`);
  parts.push(`<div class="aio-quick-answer" role="note"><strong>Quick answer</strong><p>${esc(item.quick_answer)}</p></div>`);
  for (const s of item.sections || []) parts.push(renderSection(s));
  if (item.faqs && item.faqs.length) {
    parts.push('<h2>Frequently asked questions</h2>');
    for (const f of item.faqs) {
      parts.push(`<details><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`);
    }
  }
  parts.push('<h2>Related guides on AIOU Coaching</h2>');
  parts.push(`<ul>${(item.internal_links || []).map((l) => `<li><a href="${esc(l.url)}">${esc(l.label)}</a></li>`).join('')}</ul>`);
  parts.push('<h2>Sources and further reading</h2>');
  parts.push(`<ul>${(item.sources || []).map((s) => `<li><a href="${esc(s.url)}" rel="noopener noreferrer">${esc(s.label)}</a></li>`).join('')}</ul>`);
  parts.push(`<p class="aio-meta">Written by ${esc(item.author || AUTHOR)}. Last reviewed: ${esc(item.updated || item.scheduled_for)}. AIOU Coaching is an independent study-support project and is not affiliated with or endorsed by Allama Iqbal Open University. Always check official AIOU notifications for current dates, fees and rules.</p>`);
  parts.push('</div>');
  parts.push(`<style>${ARTICLE_CSS}</style>`);
  return parts.join('\n');
}

function renderJsonLd(item, canonical) {
  const article = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: item.title,
    description: item.meta_description,
    datePublished: item.published_at || item.scheduled_for,
    dateModified: item.updated || item.published_at || item.scheduled_for,
    inLanguage: 'en',
    author: { '@type': 'Organization', name: item.author || AUTHOR },
    publisher: { '@type': 'Organization', name: SITE_NAME },
    mainEntityOfPage: { '@type': 'WebPage', '@id': canonical }
  };
  const faq = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: (item.faqs || []).map((f) => ({
      '@type': 'Question',
      name: f.q,
      acceptedAnswer: { '@type': 'Answer', text: f.a }
    }))
  };
  return [article, faq].map((doc) => `<script type="application/ld+json">\n${JSON.stringify(doc, null, 2)}\n</script>`).join('\n');
}

function renderStandalone(item, options = {}) {
  const canonical = `${STATIC_SITE}/site/blog/${item.slug}.html`;
  const rootPrefix = options.rootPrefix || '../../';
  const indexHref = options.indexHref || 'index.html';
  const body = renderBody(item)
    .replace(/<style>[\s\S]*?<\/style>\s*$/, '');
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(item.title)} | ${SITE_NAME}</title>
<meta name="description" content="${esc(item.meta_description)}">
<meta name="robots" content="index,follow">
<link rel="canonical" href="${esc(canonical)}">
<meta property="og:type" content="article">
<meta property="og:title" content="${esc(item.title)}">
<meta property="og:description" content="${esc(item.meta_description)}">
<meta property="og:url" content="${esc(canonical)}">
<style>
body{margin:0;background:#f4f7fb;color:#172338;font:16px/1.7 system-ui,Segoe UI,Arial,sans-serif}
main{max-width:820px;margin:26px auto;padding:clamp(18px,4vw,40px);background:#fff;border:1px solid #dce4ef;border-radius:18px}
a{color:#075f9e}
.aio-back{font-size:.9rem}
${ARTICLE_CSS}
</style>
${renderJsonLd(item, canonical)}
</head>
<body>
<main>
<p class="aio-back"><a href="${indexHref}">← All study guides</a> · <a href="${rootPrefix}site-directory.html">All pages</a></p>
<h1>${esc(item.title)}</h1>
${body}
<footer data-aiou-footer="1" style="max-width:1080px;margin:28px auto 0;padding:16px 18px;border-top:1px solid #dce4ef;font:14px/1.6 system-ui,Segoe UI,Arial,sans-serif;color:#58677d;text-align:center">
<p style="margin:0 0 6px">AIOU Coaching · Independent study support · Not affiliated with Allama Iqbal Open University.</p>
<p style="margin:0"><a href="${rootPrefix}site-directory.html" style="color:#075f9e">All pages</a> · <a href="${rootPrefix}app/index.html" style="color:#075f9e">Study App</a> · <a href="${rootPrefix}academic-library/index.html" style="color:#075f9e">Academic Library</a> · <a href="${rootPrefix}academic-library/programmes/index.html" style="color:#075f9e">Programme Directory</a> · <a href="${rootPrefix}tools/Aiou-solved-assignment-builder.html" style="color:#075f9e">Tools</a></p>
</footer>
</main>
</body>
</html>
`;
}

function renderBlogIndex(items) {
  const published = items.filter((i) => i.status === 'published')
    .sort((a, b) => String(b.published_at || b.scheduled_for).localeCompare(String(a.published_at || a.scheduled_for)));
  const cards = published.map((item) => `  <article class="card">
    <p class="meta">${esc(item.published_at || item.scheduled_for)} · ${esc(item.category || 'study guide')}</p>
    <h2><a href="${esc(item.slug)}.html">${esc(item.title)}</a></h2>
    <p>${esc(item.quick_answer)}</p>
  </article>`).join('\n');
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Study Guides | AIOU Coaching</title>
<meta name="description" content="Independent, practical study guides for AIOU learners: assignments, exam practice, time planning and academic integrity.">
<meta name="robots" content="index,follow">
<link rel="canonical" href="${STATIC_SITE}/site/blog/index.html">
<style>
body{margin:0;background:#f4f7fb;color:#172338;font:16px/1.7 system-ui,Segoe UI,Arial,sans-serif}
main{max-width:960px;margin:26px auto;padding:clamp(18px,4vw,40px);background:#fff;border:1px solid #dce4ef;border-radius:18px}
h1{margin:0 0 6px;font-size:clamp(1.7rem,4vw,2.3rem)}a{color:#075f9e}
.card{border:1px solid #dce4ef;border-radius:14px;padding:16px 18px;margin:14px 0;background:#fbfdff}
.card h2{margin:4px 0 8px;font-size:1.15rem}.meta{margin:0;font-size:.82rem;color:#58677d;text-transform:uppercase;letter-spacing:.04em}
</style>
</head>
<body>
<main>
<p style="font-size:.9rem"><a href="../../site-directory.html">All pages</a> · <a href="../../app/index.html">Study App</a> · <a href="../../tools/Aiou-solved-assignment-builder.html">Tools</a></p>
<h1>Study Guides</h1>
<p>Practical, independent guides for AIOU learners. Every guide states its limits and links to official sources where facts can change. AIOU Coaching is not affiliated with Allama Iqbal Open University.</p>
${cards || '<p>No guides published yet.</p>'}
<footer data-aiou-footer="1" style="max-width:1080px;margin:28px auto 0;padding:16px 18px;border-top:1px solid #dce4ef;font:14px/1.6 system-ui,Segoe UI,Arial,sans-serif;color:#58677d;text-align:center">
<p style="margin:0 0 6px">AIOU Coaching · Independent study support · Not affiliated with Allama Iqbal Open University.</p>
<p style="margin:0"><a href="../../site-directory.html" style="color:#075f9e">All pages</a> · <a href="../../app/index.html" style="color:#075f9e">Study App</a> · <a href="../../academic-library/index.html" style="color:#075f9e">Academic Library</a> · <a href="../../academic-library/programmes/index.html" style="color:#075f9e">Programme Directory</a> · <a href="../../tools/Aiou-solved-assignment-builder.html" style="color:#075f9e">Tools</a></p>
</footer>
</main>
</body>
</html>
`;
}

function buildOutputs(queue) {
  const outputs = new Map();
  const published = [];
  const scheduled = [];
  for (const item of queue.items) {
    const fragmentPath = path.join(POST_DIR, item.slug, 'post.html');
    const blogPath = path.join(BLOG_DIR, `${item.slug}.html`);
    const draftPath = path.join(DRAFT_DIR, `${item.slug}.html`);
    const fragment = renderBody(item);
    outputs.set(fragmentPath, `${fragment}\n`);
    if (item.status === 'published') {
      outputs.set(blogPath, renderStandalone(item));
      published.push({
        slug: item.slug, title: item.title, url: `${STATIC_SITE}/site/blog/${item.slug}.html`,
        path: `site/blog/${item.slug}.html`, keyword: item.primary_keyword,
        category: item.category || null, published_at: item.published_at || item.scheduled_for,
        updated: item.updated || item.published_at || item.scheduled_for
      });
    } else if (item.approved) {
      scheduled.push({
        slug: item.slug, title: item.title, keyword: item.primary_keyword,
        category: item.category || null, scheduled_for: item.scheduled_for,
        status: item.status, preview: `automation/content/drafts/${item.slug}.html`
      });
      outputs.set(draftPath, renderStandalone(item, { rootPrefix: '../../../', indexHref: '../../../site/blog/index.html' }));
    } else {
      outputs.set(draftPath, renderStandalone(item, { rootPrefix: '../../../', indexHref: '../../../site/blog/index.html' }));
    }
  }
  outputs.set(path.join(BLOG_DIR, 'index.html'), renderBlogIndex(queue.items));
  const snapshot = {
    _meta: {
      generator: 'automation/content/pipeline.js',
      note: 'Snapshot for the CMS Content Schedule panel. Edit automation/content/queue.json, not this file.',
      timezone: 'Asia/Karachi'
    },
    published: published.sort((a, b) => b.published_at.localeCompare(a.published_at)),
    scheduled: scheduled.sort((a, b) => a.scheduled_for.localeCompare(b.scheduled_for))
  };
  const catalog = {
    _meta: { ...snapshot._meta, schemaVersion: 1 },
    published: snapshot.published,
    scheduled: snapshot.scheduled
  };
  outputs.set(CATALOG_FILE, `${JSON.stringify(catalog, null, 2)}\n`);
  outputs.set(CMS_SCHEDULE_FILE, `${JSON.stringify(snapshot, null, 2)}\n`);
  return outputs;
}

function staleDraftFiles(queue) {
  const expected = new Set();
  for (const item of queue.items) {
    if (item.status !== 'published' && item.approved) expected.add(`${item.slug}.html`);
  }
  if (!fs.existsSync(DRAFT_DIR)) return [];
  return fs.readdirSync(DRAFT_DIR)
    .filter((f) => f.endsWith('.html') && !expected.has(f))
    .map((f) => path.join(DRAFT_DIR, f));
}

function writeOutputs(outputs, queue) {
  for (const [file, content] of outputs) {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, content);
  }
  for (const file of staleDraftFiles(queue)) fs.rmSync(file);
  // Remove generated blog pages that no longer belong to a published item.
  const keep = new Set(queue.items.filter((i) => i.status === 'published').map((i) => `${i.slug}.html`));
  keep.add('index.html');
  if (fs.existsSync(BLOG_DIR)) {
    for (const f of fs.readdirSync(BLOG_DIR)) {
      if (f.endsWith('.html') && !keep.has(f)) fs.rmSync(path.join(BLOG_DIR, f));
    }
  }
}

function checkOutputs(outputs) {
  const problems = [];
  for (const [file, content] of outputs) {
    const rel = path.relative(ROOT, file);
    if (!fs.existsSync(file)) problems.push(`missing generated file: ${rel}`);
    else if (fs.readFileSync(file, 'utf8') !== content) problems.push(`out of date: ${rel} (run npm run content:generate or content:publish)`);
  }
  const publishedSlugs = new Set();
  for (const file of outputs.keys()) {
    if (file.startsWith(BLOG_DIR + path.sep)) publishedSlugs.add(path.basename(file));
  }
  if (fs.existsSync(BLOG_DIR)) {
    for (const f of fs.readdirSync(BLOG_DIR)) {
      if (f.endsWith('.html') && !publishedSlugs.has(f)) problems.push(`unexpected file in site/blog: ${f}`);
    }
  }
  return problems;
}

function main() {
  const args = process.argv.slice(2);
  const command = args[0] || 'check';
  const todayArg = args.find((a) => a.startsWith('--today='));
  const today = todayArg ? todayArg.split('=')[1] : todayKarachi();
  if (!validDate(today)) { console.error(`Invalid --today date: ${today}`); process.exit(1); }

  const queue = readQueue();
  const { errors, warnings } = validateQueue(queue);
  for (const w of warnings) console.log(`WARN ${w}`);
  if (errors.length) {
    console.error('Content queue validation failed:');
    for (const e of errors) console.error(`  x ${e}`);
    process.exit(1);
  }

  if (command === 'publish') {
    let changed = 0;
    for (const item of queue.items) {
      if (item.approved && item.status === 'scheduled' && item.scheduled_for <= today) {
        item.status = 'published';
        item.published_at = item.scheduled_for;
        changed++;
        console.log(`PUBLISH ${item.slug} (scheduled ${item.scheduled_for})`);
      }
    }
    writeJson(QUEUE_FILE, queue);
    const outputs = buildOutputs(queue);
    writeOutputs(outputs, queue);
    console.log(`Published ${changed} due item(s); ${queue.items.filter((i) => i.status === 'published').length} total published, ${queue.items.filter((i) => i.status === 'scheduled').length} scheduled.`);
    return;
  }

  if (command === 'generate') {
    const outputs = buildOutputs(queue);
    writeOutputs(outputs, queue);
    console.log(`Rendered ${queue.items.length} item(s): ${queue.items.filter((i) => i.status === 'published').length} published, ${queue.items.filter((i) => i.status === 'scheduled').length} scheduled, drafts in automation/content/drafts/.`);
    return;
  }

  if (command === 'check') {
    const outputs = buildOutputs(queue);
    const problems = checkOutputs(outputs);
    if (problems.length) {
      console.error('Generated content is out of sync:');
      for (const p of problems) console.error(`  x ${p}`);
      process.exit(1);
    }
    console.log(`Content check passed: ${queue.items.length} item(s), ${queue.items.filter((i) => i.status === 'published').length} published, ${queue.items.filter((i) => i.status === 'scheduled').length} scheduled.`);
    return;
  }

  console.error(`Unknown command: ${command}. Use check, generate or publish.`);
  process.exit(1);
}

if (require.main === module) main();

module.exports = { validateQueue, renderBody, renderStandalone, wordCount, plainText, todayKarachi };
