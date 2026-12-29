#!/usr/bin/env node
'use strict';

/* Pre-publish guard. PRs check changed public HTML; --all scans all public HTML. */
const fs = require('node:fs');
const path = require('node:path');
const ROOT = path.resolve(__dirname, '..', '..');
const FULL_DIRS = ['site/portal', 'tools'];
const FRAGMENT_DIRS = ['p', 'post'];
const FORBIDDEN = [
  /guaranteed\s+marks/ig,
  /guaranteed\s+results/ig,
  /guaranteed\s+admission/ig,
  /guaranteed\s+approval/ig,
  /endorsed\s+by\s+aiou/ig,
  /approved\s+by\s+aiou/ig,
  /official\s+aiou\s+(?:site|portal|partner|representative)/ig
];
const DISCLAIMER = /not\s+affiliated|independent|not\s+endorsed|not\s+an\s+official/i;
const violations = [];
const warnings = [];
let scanned = 0;

function walk(dir, out) {
  if (!fs.existsSync(dir)) return;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else if (entry.isFile() && entry.name.endsWith('.html')) out.push(full);
  }
}
function isNegated(text, index) {
  const context = text.slice(Math.max(0, index - 55), index).toLowerCase();
  return /\b(?:not|never|no|isn't|is\s+not|are\s+not|is\s+independent|independent)\b[\s\S]{0,45}$/.test(context);
}
function isFragment(file) {
  return FRAGMENT_DIRS.includes(path.relative(ROOT, file).split(path.sep)[0]);
}
function check(file) {
  if (!file.endsWith('.html') || !fs.existsSync(file)) return;
  const resolved = path.resolve(file);
  if (!resolved.startsWith(ROOT + path.sep)) {
    violations.push({ file: String(file), rule: 'unsafe-path', detail: 'File path escapes repository root' });
    return;
  }
  const rel = path.relative(ROOT, file);
  const html = fs.readFileSync(file, 'utf8');
  scanned++;
  for (const regex of FORBIDDEN) {
    regex.lastIndex = 0;
    let match;
    while ((match = regex.exec(html)) !== null) {
      if (!isNegated(html, match.index)) {
        violations.push({ file: rel, rule: 'unsupported-claim', detail: match[0] });
      }
      if (!match[0].length) regex.lastIndex++;
    }
  }
  if (!isFragment(file) && !DISCLAIMER.test(html)) {
    violations.push({ file: rel, rule: 'missing-disclaimer', detail: 'No AIOU-independence disclaimer found' });
  }
  if (/<script\b[^>]*\bsrc\s*=\s*["']https?:\/\//i.test(html)) {
    warnings.push({ file: rel, detail: 'External script detected; verify provider, necessity and privacy impact' });
  }
}
function main() {
  let files;
  if (process.argv.includes('--all')) {
    files = [];
    for (const dir of FULL_DIRS.concat(FRAGMENT_DIRS)) walk(path.join(ROOT, dir), files);
    for (const name of fs.readdirSync(ROOT)) {
      const file = path.join(ROOT, name);
      if (name.endsWith('.html') && fs.statSync(file).isFile()) files.push(file);
    }
  } else {
    const changed = (process.env.CHANGED_FILES || '').split(/\r?\n/).filter(Boolean);
    files = changed.map(name => path.resolve(ROOT, name)).filter(file =>
      file.startsWith(ROOT + path.sep) &&
      (FULL_DIRS.concat(FRAGMENT_DIRS).some(dir => file.startsWith(path.join(ROOT, dir) + path.sep)) ||
       path.dirname(file) === ROOT));
  }
  files = [...new Set(files)].filter(file => fs.existsSync(file));
  for (const file of files) check(file);
  console.log('Scanned ' + scanned + ' changed/public HTML file(s).');
  if (warnings.length) {
    console.warn('\nReview warnings:');
    for (const item of warnings) console.warn('  [external-script] ' + item.file + ': ' + item.detail);
  }
  if (!violations.length) {
    console.log('No blocking public-content violations found.');
    return;
  }
  console.error('\n' + violations.length + ' blocking violation(s):');
  for (const item of violations) console.error('  [' + item.rule + '] ' + item.file + ': ' + item.detail);
  process.exitCode = 1;
}
main();
