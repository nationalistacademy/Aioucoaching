#!/usr/bin/env node
'use strict';

/* Read-only 90-day reminder for verified programme entries. */
const fs = require('node:fs');
const path = require('node:path');
const ROOT = path.resolve(__dirname, '..', '..');
const FILE = path.join(ROOT, 'data', 'programmes.json');
const STALE_DAYS = 90;
const now = Date.now();
const stale = [];
const errors = [];

function ageDays(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const time = Date.parse(value + 'T00:00:00Z');
  if (!Number.isFinite(time) || new Date(time).toISOString().slice(0, 10) !== value) return null;
  return Math.floor((now - time) / 86400000);
}
function main() {
  if (!fs.existsSync(FILE)) {
    console.error('Missing data/programmes.json');
    process.exitCode = 1;
    return;
  }
  let doc;
  try { doc = JSON.parse(fs.readFileSync(FILE, 'utf8')); }
  catch (error) {
    console.error('Invalid data/programmes.json: ' + error.message);
    process.exitCode = 1;
    return;
  }
  if (!doc || !Array.isArray(doc.programmes)) {
    console.error('data/programmes.json must contain a programmes array.');
    process.exitCode = 1;
    return;
  }
  for (const programme of doc.programmes) {
    const verification = programme && programme.verification || {};
    if (verification.status !== 'verified') continue;
    const age = ageDays(verification.lastVerified);
    if (age === null) {
      errors.push((programme.name || programme.id || 'Unknown programme') +
        ': verified entry has an invalid/missing lastVerified date');
    } else if (age > STALE_DAYS) {
      stale.push({
        id: programme.id || '—',
        name: programme.name || 'Unnamed programme',
        last: verification.lastVerified,
        age,
        url: verification.officialUrl || '—'
      });
    }
  }
  const lines = [
    '# Programme re-verification reminder', '',
    'Run at: ' + new Date(now).toISOString(),
    'Threshold: ' + STALE_DAYS + ' days', ''
  ];
  if (!stale.length && !errors.length) lines.push('**No verified programme is due for re-verification.**');
  if (errors.length) {
    lines.push('## Verification data errors', '');
    for (const error of errors) lines.push('- ' + error);
    lines.push('');
  }
  if (stale.length) {
    lines.push('## Entries older than ' + STALE_DAYS + ' days', '');
    lines.push('| Programme | Last verified | Age | Official source |', '|---|---|---:|---|');
    for (const item of stale) {
      lines.push('| ' + item.id + ' — ' + item.name.replace(/\|/g, '\\|') + ' | ' +
        item.last + ' | ' + item.age + ' days | ' + item.url.replace(/\|/g, '\\|') + ' |');
    }
    lines.push('', 'Owner action: open each exact official AIOU source and re-check the programme. Update verification.lastVerified and verification.checkedBy only after a human has confirmed the details. If the source no longer supports the entry, downgrade it to unverified.');
  }
  console.log(lines.join('\n'));
  if (stale.length || errors.length) process.exitCode = 1;
}
main();
