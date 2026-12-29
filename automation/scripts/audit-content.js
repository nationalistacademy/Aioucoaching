#!/usr/bin/env node
'use strict';

/* Read-only weekly audit. No network calls and no dependencies. */
const fs = require('node:fs');
const path = require('node:path');
const ROOT = path.resolve(__dirname, '..', '..');
const REPORT = path.join(ROOT, 'content-audit-report.md');
const STALE_DAYS = 90;
const FULL_DIRS = ['site/portal', 'tools'];
const FRAGMENT_DIRS = ['p', 'post'];
const DISCLAIMER = /not\s+affiliated|independent|not\s+endorsed|not\s+an\s+official/i;
const CRITICAL = new Set(['broken-link', 'missing-disclaimer', 'invalid-json']);
const findings = [];
const counts = { html: 0, links: 0, json: 0 };

function add(severity, file, message) { findings.push({ severity, file, message }); }
function walk(dir, out) {
  if (!fs.existsSync(dir)) return;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else if (entry.isFile()) out.push(full);
  }
}
function resolveLocalUrl(url, fromFile) {
  if (!url || /^(#|mailto:|tel:|javascript:|https?:|data:|\/\/)/i.test(url)) return null;
  let clean = url.split(/[?#]/, 1)[0];
  try { clean = decodeURIComponent(clean); } catch { return { missing: url }; }
  if (!clean) return null;
  const candidates = clean.startsWith('/')
    ? [path.join(ROOT, clean.replace(/^\/+/, '')), path.join(ROOT, 'site/portal', clean.replace(/^\/+/, ''))]
    : [path.resolve(path.dirname(fromFile), clean)];
  for (const candidate of candidates) {
    const resolved = path.resolve(candidate);
    if (!resolved.startsWith(ROOT + path.sep)) continue;
    if (fs.existsSync(resolved)) return resolved;
    if (fs.existsSync(resolved + '.html')) return resolved + '.html';
    if (fs.existsSync(path.join(resolved, 'index.html'))) return path.join(resolved, 'index.html');
  }
  return { missing: clean };
}
function checkHtml(file, isFragment) {
  const rel = path.relative(ROOT, file);
  const html = fs.readFileSync(file, 'utf8');
  counts.html++;
  const hrefRe = /href\s*=\s*(["'])(.*?)\1/gi;
  let match;
  while ((match = hrefRe.exec(html)) !== null) {
    const target = resolveLocalUrl(match[2].trim(), file);
    if (target === null) continue;
    counts.links++;
    if (target.missing) add('broken-link', rel, 'Missing local target: ' + match[2]);
  }
  if (!isFragment && !DISCLAIMER.test(html)) {
    add('missing-disclaimer', rel, 'No visible AIOU-independence disclaimer found');
  }
  if (/<script\b[^>]*\bsrc\s*=\s*["']https?:\/\//i.test(html)) {
    add('review-external-script', rel, 'External script; verify necessity, integrity and privacy impact');
  }
  if (/<link\b[^>]*\bhref\s*=\s*["']https?:\/\/[^"']+\.css(?:[?#][^"']*)?["']/i.test(html)) {
    add('review-external-css', rel, 'External stylesheet; verify necessity and privacy impact');
  }
  if (/\son[a-z]+\s*=\s*["']/i.test(html)) {
    add('review-inline-handler', rel, 'Inline event handler; review CSP and accessibility');
  }
}
function checkDataStaleness() {
  const dir = path.join(ROOT, 'data');
  if (!fs.existsSync(dir)) return;
  const cutoff = Date.now() - STALE_DAYS * 86400000;
  for (const name of fs.readdirSync(dir)) {
    if (!name.endsWith('.json')) continue;
    const file = path.join(dir, name);
    let doc;
    try { doc = JSON.parse(fs.readFileSync(file, 'utf8')); }
    catch (error) { add('invalid-json', path.relative(ROOT, file), 'JSON parse error: ' + error.message); continue; }
    counts.json++;
    const last = doc && doc._meta && doc._meta.lastUpdated;
    if (!last) continue;
    const time = Date.parse(last + 'T00:00:00Z');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(last) || !Number.isFinite(time)) {
      add('invalid-date', path.relative(ROOT, file), 'Invalid _meta.lastUpdated: ' + last);
    } else if (time < cutoff) {
      add('stale-data', path.relative(ROOT, file), '_meta.lastUpdated is ' +
        Math.floor((Date.now() - time) / 86400000) + ' days old (threshold ' + STALE_DAYS + ')');
    }
  }
}
function cell(value) { return String(value).replace(/\|/g, '\\|').replace(/\r?\n/g, ' '); }
function main() {
  for (const dir of FULL_DIRS) {
    const files = [];
    walk(path.join(ROOT, dir), files);
    for (const file of files) if (file.endsWith('.html')) checkHtml(file, false);
  }
  for (const dir of FRAGMENT_DIRS) {
    const files = [];
    walk(path.join(ROOT, dir), files);
    for (const file of files) if (file.endsWith('.html')) checkHtml(file, true);
  }
  for (const name of fs.readdirSync(ROOT)) {
    const file = path.join(ROOT, name);
    if (name.endsWith('.html') && fs.statSync(file).isFile()) checkHtml(file, false);
  }
  checkDataStaleness();
  const critical = findings.filter(item => CRITICAL.has(item.severity));
  const warnings = findings.filter(item => !CRITICAL.has(item.severity));
  const lines = [
    '# Weekly content audit', '',
    'Run at: ' + new Date().toISOString(), '',
    'Scanned: ' + counts.html + ' HTML file(s), ' + counts.links + ' local link(s), ' + counts.json + ' JSON file(s).',
    'Critical findings: ' + critical.length + '. Review warnings: ' + warnings.length + '.', ''
  ];
  if (!findings.length) lines.push('**No issues found.**');
  else {
    lines.push('| Severity | File | Finding |', '|---|---|---|');
    for (const item of findings) lines.push('| ' + cell(item.severity) + ' | ' + cell(item.file) + ' | ' + cell(item.message) + ' |');
  }
  lines.push('', '---', '', 'Generated by automation/scripts/audit-content.js.');
  fs.writeFileSync(REPORT, lines.join('\n') + '\n');
  console.log('Audited ' + counts.html + ' HTML file(s): ' + critical.length +
    ' critical finding(s), ' + warnings.length + ' review warning(s).');
  if (critical.length) {
    console.error('Audit failed. See content-audit-report.md.');
    process.exitCode = 1;
  }
}
main();
