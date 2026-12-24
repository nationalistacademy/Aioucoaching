#!/usr/bin/env node
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..', '..');
const input = path.join(root, 'data', 'services.json');
const output = path.join(root, 'site', 'portal', 'index.html');
const check = process.argv.includes('--check');
const esc = value => String(value == null ? '' : value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function safeHttps(value, label) {
  let parsed;
  try { parsed = new URL(value); } catch { throw new Error(label + ' must be an absolute URL'); }
  if (parsed.protocol !== 'https:' || parsed.username || parsed.password) throw new Error(label + ' must be a credential-free HTTPS URL');
  return parsed.href;
}
function validate(data) {
  if (!data || typeof data !== 'object' || !data.site) throw new Error('site configuration is required');
  for (const key of ['contactUrl','toolsUrl','bloggerUrl','officialAiouUrl']) safeHttps(data.site[key], 'site.' + key);
  if (!Array.isArray(data.supportAreas) || data.supportAreas.length === 0) throw new Error('supportAreas must be a non-empty array');
  if (!Array.isArray(data.boundaries) || data.boundaries.length === 0) throw new Error('boundaries must be a non-empty array');
  const ids = new Set();
  for (const item of data.supportAreas) {
    if (!item || !/^[a-z0-9-]+$/.test(item.id || '') || ids.has(item.id)) throw new Error('support area IDs must be unique lowercase slugs');
    ids.add(item.id);
    if (!item.title || !item.description) throw new Error('each support area needs a title and description');
  }
  for (const item of data.boundaries) if (!item || !item.title || !item.description) throw new Error('each boundary needs a title and description');
}
function build(data) {
  validate(data);
  const site = data.site;
  const areas = data.supportAreas.map(item => '<article class="area"><span class="number" aria-hidden="true">✦</span><h3>' + esc(item.title) + '</h3><p>' + esc(item.description) + '</p></article>').join('\n');
  const boundaries = data.boundaries.map(item => '<article class="boundary"><h3>' + esc(item.title) + '</h3><p>' + esc(item.description) + '</p></article>').join('\n');
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="theme-color" content="#f67938">
<meta name="description" content="${esc(site.description)}">
<title>${esc(site.brand)} — Independent Study Support</title>
<style>
:root{color-scheme:light;--orange:var(--aio-accent,#f67938);--orange-dark:var(--aio-accent-dark,#bd4e16);--ink:#171717;--muted:#666;--line:#e8e5e2;--paper:#fff;--soft:#fff4ed;--dark:#171717}
*{box-sizing:border-box}html{scroll-behavior:smooth}body{margin:0;background:var(--paper);color:var(--ink);font:16px/1.6 system-ui,-apple-system,Segoe UI,sans-serif}a{color:var(--orange-dark);text-underline-offset:3px}a:focus-visible,button:focus-visible{outline:3px solid #1b65c9;outline-offset:3px}.wrap{width:min(1120px,100% - 36px);margin:auto}.site-header{display:flex;align-items:center;justify-content:space-between;gap:18px;padding:22px 0}.brand{font-size:1.15rem;font-weight:850;color:var(--ink);text-decoration:none;letter-spacing:-.03em}.brand span{color:var(--orange)}nav{display:flex;gap:16px;flex-wrap:wrap}nav a{font-size:.9rem;font-weight:650;text-decoration:none}.hero{background:var(--dark);color:white;border-radius:22px;padding:clamp(28px,6vw,68px);position:relative;overflow:hidden}.eyebrow{display:inline-block;color:#ffd0b4;font-size:.78rem;font-weight:800;letter-spacing:.12em;text-transform:uppercase}.hero h1{max-width:760px;font-size:clamp(2.1rem,6vw,4.4rem);line-height:1.06;letter-spacing:-.055em;margin:16px 0}.hero p{max-width:650px;color:#e5e5e5;font-size:1.08rem}.actions{display:flex;gap:12px;flex-wrap:wrap;margin-top:26px}.button{display:inline-flex;align-items:center;justify-content:center;min-height:46px;padding:11px 18px;border-radius:999px;background:var(--orange);color:#171717;font-weight:800;text-decoration:none}.button.secondary{background:transparent;color:white;border:1px solid #777}.notice{margin:20px 0;padding:16px 18px;border:1px solid #f0c9b2;background:var(--soft);border-radius:14px;font-size:.92rem}.section{padding:54px 0}.section-head{max-width:720px;margin-bottom:24px}.section h2{font-size:clamp(1.7rem,4vw,2.5rem);line-height:1.15;letter-spacing:-.04em;margin:0 0 10px}.section-head p,.muted{color:var(--muted)}.areas{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr));gap:14px}.area,.boundary{border:1px solid var(--line);border-radius:16px;padding:20px;background:white}.number{display:grid;place-items:center;width:34px;height:34px;border-radius:10px;background:var(--soft);color:var(--orange-dark)}.area h3,.boundary h3{font-size:1.05rem;margin:14px 0 6px}.area p,.boundary p{font-size:.93rem;color:var(--muted);margin:0}.steps{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,220px),1fr));gap:16px;counter-reset:step}.step{padding:18px 0;border-top:3px solid var(--orange)}.step strong{display:block;margin-bottom:6px}.boundaries{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,280px),1fr));gap:12px}.cta{background:#191919;color:white;border-radius:20px;padding:clamp(24px,5vw,44px);display:flex;align-items:center;justify-content:space-between;gap:22px;flex-wrap:wrap}.cta p{color:#ddd;max-width:620px;margin-bottom:0}.site-footer{border-top:1px solid var(--line);padding:26px 0 36px;color:var(--muted);font-size:.86rem}.site-footer p{margin:7px 0}@media(max-width:640px){.wrap{width:min(100% - 26px,1120px)}.site-header{align-items:flex-start;flex-direction:column}.hero{border-radius:16px}.section{padding:38px 0}nav{gap:12px}.cta{align-items:flex-start}}@media(prefers-reduced-motion:reduce){html{scroll-behavior:auto}*,*::before,*::after{animation-duration:.01ms!important;animation-iteration-count:1!important;transition-duration:.01ms!important}}
</style>
<script src="../../js/palette-theme.js"></script></head>
<body>
<div class="wrap">
<header class="site-header"><a class="brand" href="${esc(site.bloggerUrl)}">AIOU <span>Coaching</span></a><nav aria-label="Main navigation"><a href="${esc(site.toolsUrl)}">Free tools</a><a href="${esc(site.bloggerUrl)}">Study resources</a><a href="${esc(site.contactUrl)}">Contact</a></nav></header>
<main>
<section class="hero" aria-labelledby="hero-title"><span class="eyebrow">Independent student support</span><h1 id="hero-title">Learn with clarity. Build your own academic confidence.</h1><p>${esc(site.description)}</p><div class="actions"><a class="button" href="${esc(site.contactUrl)}">Ask about guidance</a><a class="button secondary" href="${esc(site.toolsUrl)}">Explore free tools</a></div></section>
<div class="notice"><strong>Important:</strong> AIOU Coaching is an independent educational support platform. It is not affiliated with, endorsed by, or an official representative of Allama Iqbal Open University. For official notices, dates, admissions and programme requirements, always check <a href="${esc(site.officialAiouUrl)}" rel="noopener noreferrer">AIOU's official website</a>.</div>
<section class="section" aria-labelledby="areas-title"><div class="section-head"><h2 id="areas-title">How we can support your learning</h2><p>These are areas of educational guidance, not a promise that every request is currently available. Contact us to confirm scope, timing and any applicable fee before proceeding.</p></div><div class="areas">${areas}</div></section>
<section class="section" aria-labelledby="steps-title"><div class="section-head"><h2 id="steps-title">A simple, transparent process</h2><p>Start with a clear question and agree on the scope before sharing any work.</p></div><div class="steps"><div class="step"><strong>1. Explain your learning need</strong><span class="muted">Share the course topic or the kind of guidance you are seeking. Do not send passwords or sensitive identity documents.</span></div><div class="step"><strong>2. Confirm the scope</strong><span class="muted">Check availability, expected response, deliverables and any fee before you agree.</span></div><div class="step"><strong>3. Learn and review</strong><span class="muted">Use explanations and feedback to improve your own understanding and student-authored work.</span></div></div></section>
<section class="section" aria-labelledby="integrity-title"><div class="section-head"><h2 id="integrity-title">Clear boundaries protect students</h2><p>Our approach is learning-first, honest and privacy-conscious.</p></div><div class="boundaries">${boundaries}</div></section>
<section class="section"><div class="cta"><div><h2>Have a study-related question?</h2><p>Send a general enquiry through the existing contact page. Confirm the details before sharing personal information or starting any paid work.</p></div><a class="button" href="${esc(site.contactUrl)}">Visit contact page</a></div></section>
</main>
<footer class="site-footer"><p><strong>AIOU — All In One University Coaching</strong> — independent educational support.</p><p>For official academic and administrative information, visit <a href="${esc(site.officialAiouUrl)}" rel="noopener noreferrer">Allama Iqbal Open University</a>.</p><p>Generated from <code>data/services.json</code>. Do not edit this generated file directly.</p></footer>
</div>
</body>
</html>
`;
}
if (!fs.existsSync(input)) { console.error('Missing data/services.json'); process.exit(1); }
let data;
try { data = JSON.parse(fs.readFileSync(input, 'utf8')); } catch (error) { console.error('Invalid data/services.json: ' + error.message); process.exit(1); }
let html;
try { html = build(data); } catch (error) { console.error(error.message); process.exit(1); }
if (check) {
  if (!fs.existsSync(output) || fs.readFileSync(output, 'utf8') !== html) { console.error('Generated landing page is missing or stale. Run node automation/scripts/build-portal-landing.js'); process.exit(1); }
  console.log('OK: generated portal landing page is up to date.');
} else {
  fs.mkdirSync(path.dirname(output), { recursive: true });
  fs.writeFileSync(output, html);
  console.log('Wrote site/portal/index.html');
}
