#!/usr/bin/env node
/* Builds site-directory.html (every HTML file, grouped) and adds a small
   "All pages" footer to every standalone HTML document.
   Blogger body fragments (p/, post/, posts/, geo/, workshop/ and the root
   home fragment) are listed but not modified, because their relative paths
   resolve against Blogger, not this repository.
   Run: node scripts/build-site-directory.js */
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const IGNORE = new Set(['node_modules', '.git', '.next', 'dist', 'build', 'out', 'artifacts', 'vendor']);
const EXCLUDE_FILES = new Set(['site-directory.html']);
const GROUPS = [
  ['root', 'Start here'],
  ['academic-library', 'Academic library (Matric → PhD)'],
  ['app', 'Study App (PWA)'],
  ['tools', 'Student tools'],
  ['lms', 'LMS'],
  ['p', 'Blogger page sources'],
  ['post', 'Blogger post sources'],
  ['posts', 'Blogger post templates'],
  ['ui', 'Student hub UI'],
  ['workshop', 'Workshops'],
  ['geo', 'GEO / quick answers'],
  ['firebase', 'Firebase starter (inactive)'],
  ['pages', 'Redirect / page helpers'],
  ['cms', 'College management (separate product)'],
  ['supabase', 'LMS database files'],
  ['theme', 'Blogger theme'],
  ['seo', 'SEO files'],
  ['google-search', 'Search Console files'],
  ['worker', 'Cloudflare worker (paused)'],
  ['functions', 'Firebase functions'],
  ['scripts', 'Build scripts'],
  ['tests', 'Tests']
];

function walk(dir, files = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith('.') || IGNORE.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, files);
    else if (entry.isFile() && entry.name.toLowerCase().endsWith('.html')) files.push(full);
  }
  return files;
}

const files = walk(root).filter(file => !EXCLUDE_FILES.has(path.basename(file))).sort();
const items = files.map(file => {
  const rel = path.relative(root, file).split(path.sep).join('/');
  const html = fs.readFileSync(file, 'utf8');
  const standalone = /<html[\s>]/i.test(html) && /<\/body>/i.test(html);
  const titleMatch = html.match(/<title[^>]*>([^<]+)<\/title>/i);
  const title = titleMatch ? titleMatch[1].replace(/\s+/g, ' ').trim() : rel.split('/').pop();
  const top = rel.includes('/') ? rel.split('/')[0] : 'root';
  return { rel, standalone, title, top };
});

const grouped = new Map();
for (const item of items) {
  if (!grouped.has(item.top)) grouped.set(item.top, []);
  grouped.get(item.top).push(item);
}

function esc(value) {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

let sections = '';
let count = 0;
for (const [key, label] of GROUPS) {
  const group = grouped.get(key);
  if (!group || !group.length) continue;
  grouped.delete(key);
  group.sort((a, b) => a.rel.localeCompare(b.rel));
  count += group.length;
  sections += `<section><h2>${esc(label)} <span class="count">${group.length}</span></h2><ul>${group.map(item => `<li data-name="${esc((item.rel + ' ' + item.title).toLowerCase())}"><a href="${esc(item.rel)}">${esc(item.title)}</a><span class="path">${esc(item.rel)}</span>${item.standalone ? '' : '<span class="tag">Blogger fragment</span>'}</li>`).join('')}</ul></section>`;
}
for (const [key, group] of grouped) {
  count += group.length;
  sections += `<section><h2>${esc(key)} <span class="count">${group.length}</span></h2><ul>${group.map(item => `<li data-name="${esc((item.rel + ' ' + item.title).toLowerCase())}"><a href="${esc(item.rel)}">${esc(item.title)}</a><span class="path">${esc(item.rel)}</span>${item.standalone ? '' : '<span class="tag">Blogger fragment</span>'}</li>`).join('')}</ul></section>`;
}

const directory = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>All Pages — AIOU Coaching Site Directory</title><meta name="description" content="Complete directory of every AIOU Coaching page: study tools, academic library from Matric to PhD, LMS, app and Blogger sources."><meta name="robots" content="index,follow">
<link rel="canonical" href="https://nationalistacademy.github.io/AIOUN-Coaching/site-directory.html">
<style>
:root{--bg:#f4f7fb;--paper:#fff;--ink:#172338;--muted:#58677d;--line:#dce4ef;--blue:#174d7a;--soft:#edf4fa}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.7 system-ui,Segoe UI,Arial,sans-serif}
main{max-width:1080px;margin:26px auto;padding:clamp(18px,4vw,42px);background:var(--paper);border:1px solid var(--line);border-radius:18px}
h1,h2{line-height:1.25;color:var(--blue)}h1{font-size:clamp(1.8rem,4vw,2.5rem);margin-bottom:.2rem}h2{font-size:1.1rem;margin:2rem 0 .5rem;border-bottom:1px solid var(--line);padding-bottom:.3rem}
p{max-width:85ch}.muted{color:var(--muted)}a{color:#075f9e}
.hero{background:linear-gradient(120deg,#eaf3fb,#e9f7f6);padding:20px;border-radius:14px}
.search{width:100%;padding:10px 12px;border:1px solid var(--line);border-radius:10px;font:inherit;margin:1rem 0;background:var(--paper);color:inherit}
ul{list-style:none;padding:0;margin:0}li{padding:7px 0;border-bottom:1px dashed var(--line);display:flex;gap:10px;flex-wrap:wrap;align-items:baseline}
.path{color:var(--muted);font-size:.82rem;font-family:ui-monospace,SFMono-Regular,Menlo,monospace}
.tag{font-size:.72rem;border:1px solid var(--line);background:var(--soft);border-radius:999px;padding:0 7px;color:var(--muted)}
.count{color:var(--muted);font-weight:400;font-size:.85rem}
footer{border-top:1px solid var(--line);margin-top:32px;padding-top:14px;color:var(--muted);font-size:.9rem}
@media(max-width:650px){main{margin:0;border:0;border-radius:0}}
@media(prefers-color-scheme:dark){:root{--bg:#0e1723;--paper:#172334;--ink:#e9eff8;--muted:#b0bfd2;--line:#34465d;--blue:#9bcaf4;--soft:#223349}.hero{background:linear-gradient(120deg,#20364c,#1d3b3b)}a{color:#9bcaf4}}
</style></head><body><main>
<header class="hero"><p class="muted" style="margin:0">AIOU COACHING · SITE DIRECTORY</p><h1>All pages, aik jagah</h1>
<p>Har public page, tool, library level aur app screen ka index. Search box se naam ya path filter karein. ${count} HTML files listed.</p>
<p class="muted">Quick links: <a href="app/index.html">Study App</a> · <a href="academic-library/index.html">Academic Library</a> · <a href="academic-library/programmes/index.html">Programme Directory (Matric → MPhil/PhD)</a> · <a href="programs.html">Tools home</a> · <a href="offline.html">Offline page</a></p></header>
<input class="search" id="filter" type="search" placeholder="Filter pages… e.g. guess paper, MPhil, privacy" aria-label="Filter pages">
<p class="muted" id="status" aria-live="polite"></p>
${sections}
<footer><b>Linking policy:</b> Standalone pages carry an "All pages" footer link back to this directory. Blogger body-fragment sources (<code>p/</code>, <code>post/</code>, <code>posts/</code>, <code>geo/</code>, <code>workshop/</code>) are listed here but keep their Blogger-safe absolute links because relative paths resolve against Blogger, not this repository.<br>
AIOU Coaching is an independent study-support project, not affiliated with or endorsed by Allama Iqbal Open University. <a href="p/disclaimer.html">Disclaimer source</a> · <a href="p/privacy.html">Privacy source</a> · <a href="docs/REPO-STRUCTURE.md">Repository structure</a></footer>
</main><script>
(function(){var input=document.getElementById('filter'),status=document.getElementById('status'),items=[].slice.call(document.querySelectorAll('li[data-name]')),sections=[].slice.call(document.querySelectorAll('main section'));
function run(){var q=input.value.trim().toLowerCase(),shown=0;items.forEach(function(li){var hit=!q||li.getAttribute('data-name').indexOf(q)>-1;li.hidden=!hit;if(hit)shown++;});sections.forEach(function(s){var any=[].slice.call(s.querySelectorAll('li[data-name]')).some(function(li){return !li.hidden});s.hidden=!any;});status.textContent=q?shown+' matching page'+(shown===1?'':'s'):'';}
input.addEventListener('input',run);})();
</script></body></html>`;
fs.writeFileSync(path.join(root, 'site-directory.html'), directory);
console.log(`site-directory.html written with ${count} pages`);

/* ---------- footer injection ---------- */
const footerFor = prefix => `<footer data-aiou-footer="1" style="max-width:1080px;margin:28px auto 0;padding:16px 18px;border-top:1px solid #dce4ef;font:14px/1.6 system-ui,Segoe UI,Arial,sans-serif;color:#58677d;text-align:center">
<p style="margin:0 0 6px">AIOU Coaching · Independent study support · Not affiliated with Allama Iqbal Open University.</p>
<p style="margin:0"><a href="${prefix}site-directory.html" style="color:#075f9e">All pages</a> · <a href="${prefix}app/index.html" style="color:#075f9e">Study App</a> · <a href="${prefix}academic-library/index.html" style="color:#075f9e">Academic Library</a> · <a href="${prefix}academic-library/programmes/index.html" style="color:#075f9e">Programme Directory</a> · <a href="${prefix}tools/Aiou-solved-assignment-builder.html" style="color:#075f9e">Tools</a></p>
</footer>`;

function lastBodyCloseOutsideScripts(html) {
  const ranges = [];
  const scriptPattern = /<script\b[^>]*>[\s\S]*?<\/script\s*>/gi;
  let script;
  while ((script = scriptPattern.exec(html)) !== null) {
    ranges.push([script.index, scriptPattern.lastIndex]);
  }

  const lower = html.toLowerCase();
  let bodyClose = lower.lastIndexOf('</body>');
  while (bodyClose !== -1 && ranges.some(([start, end]) => bodyClose >= start && bodyClose < end)) {
    bodyClose = lower.lastIndexOf('</body>', bodyClose - 1);
  }
  return bodyClose;
}

let injected = 0;
for (const item of items) {
  if (!item.standalone || EXCLUDE_FILES.has(item.rel)) continue;
  const file = path.join(root, item.rel);
  let html = fs.readFileSync(file, 'utf8');
  if (html.includes('data-aiou-footer') || html.includes('site-directory.html')) continue;
  const depth = item.rel.split('/').length - 1;
  const prefix = '../'.repeat(depth);
  const bodyClose = lastBodyCloseOutsideScripts(html);
  if (bodyClose !== -1) html = html.slice(0, bodyClose) + `${footerFor(prefix)}\n` + html.slice(bodyClose);
  fs.writeFileSync(file, html);
  injected++;
}
console.log(`footer injected into ${injected} standalone pages`);
