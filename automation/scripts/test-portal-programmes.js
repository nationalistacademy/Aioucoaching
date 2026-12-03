#!/usr/bin/env node
'use strict';

// Exercises draft, published/unverified, and published/verified states in an
// isolated temporary project. Repository data is never modified.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const root = path.resolve(__dirname, '..', '..');
const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'programme-gate-test-'));
const pass = message => console.log('PASS: ' + message);
function run(script, label) {
  const result = spawnSync(process.execPath, [script], { encoding: 'utf8' });
  if (result.status !== 0) throw new Error(label + ' failed:\n' + result.stdout + result.stderr);
  return result.stdout;
}
function assert(condition, message) {
  if (!condition) throw new Error('FAIL: ' + message);
  pass(message);
}
try {
  const tempScript = path.join(temp, 'automation', 'scripts', 'build-portal-programmes.js');
  const tempData = path.join(temp, 'data');
  const tempOutput = path.join(temp, 'site', 'portal', 'programmes.html');
  fs.mkdirSync(path.dirname(tempScript), { recursive: true });
  fs.mkdirSync(tempData, { recursive: true });
  fs.mkdirSync(path.dirname(tempOutput), { recursive: true });
  fs.copyFileSync(path.join(root, 'automation', 'scripts', 'build-portal-programmes.js'), tempScript);
  fs.copyFileSync(path.join(root, 'data', 'services.json'), path.join(tempData, 'services.json'));
  const original = JSON.parse(fs.readFileSync(path.join(root, 'data', 'programmes.json'), 'utf8'));
  const selected = original.programmes.find(p => p.id === 'matric-ssc');
  if (!selected) throw new Error('matric-ssc fixture record not found');

  fs.writeFileSync(path.join(tempData, 'programmes.json'), JSON.stringify(original, null, 2));
  run(tempScript, 'zero-published generation');
  let html = fs.readFileSync(tempOutput, 'utf8');
  assert(!html.includes('class="progress"'), 'zero published hides Hero progress');
  assert(html.includes('Programme directory is being verified'), 'zero published shows directory review message');
  assert(html.includes('10 entries are currently in review'), 'zero published shows exact draft count');
  assert(!html.includes('Matric') && !html.includes('Still being verified'), 'zero published hides draft names and pending pills');

  selected.publication = 'published';
  fs.writeFileSync(path.join(tempData, 'programmes.json'), JSON.stringify(original, null, 2));
  run(tempScript, 'published-unverified generation');
  html = fs.readFileSync(tempOutput, 'utf8');
  assert(html.includes('class="progress"') && html.includes('0 of 1 verified'), 'published unverified shows 0 of 1 progress');
  assert(html.includes('Matric (Secondary School Certificate)') && html.includes('Still being verified'), 'published unverified shows its name and pending pill');
  assert(!html.includes('Intermediate (HSSC)'), 'other draft names remain hidden');

  selected.verification = { status: 'verified', lastVerified: '2026-12-03', officialUrl: 'https://aiou.edu.pk/', checkedBy: 'test' };
  fs.writeFileSync(path.join(tempData, 'programmes.json'), JSON.stringify(original, null, 2));
  run(tempScript, 'published-verified generation');
  html = fs.readFileSync(tempOutput, 'utf8');
  assert(html.includes('1 of 1 verified'), 'published verified label is 1 of 1 verified');
  assert(html.includes('aria-valuenow="100"') && html.includes('width:100%'), 'all published verified renders a 100% progress bar');
  assert(html.includes('class="pill ok">Verified</span>'), 'published verified shows Verified pill');
  assert(!html.includes('Intermediate (HSSC)'), 'verified state still hides all other draft names');

  console.log('All programme publication-gate tests passed.');
} finally {
  fs.rmSync(temp, { recursive: true, force: true });
}
