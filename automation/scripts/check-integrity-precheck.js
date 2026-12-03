#!/usr/bin/env node
'use strict';

/**
 * Static QA for the local-only Integrity Pre-check page.
 * Verifies inline JavaScript syntax and guards against common outbound
 * transport / persistence APIs being added accidentally.
 */
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..', '..');
const file = path.join(root, 'site', 'portal', 'integrity.html');
if (!fs.existsSync(file)) {
  console.error('FAIL: site/portal/integrity.html is missing.');
  process.exit(1);
}
const html = fs.readFileSync(file, 'utf8');
const errors = [];
if (/<script\\b[^>]*\\bsrc\\s*=/i.test(html)) errors.push('External script tags are not allowed.');
const scripts = Array.from(html.matchAll(/<script(?:\\s[^>]*)?>([\\s\\S]*?)<\\/script>/gi)).map(x => x[1]);
if (!scripts.length) errors.push('No inline application script found.');
try {
  scripts.forEach((source, index) => new vm.Script(source, { filename: 'integrity-precheck-inline-' + index + '.js' }));
} catch (error) {
  errors.push('Inline JavaScript syntax error: ' + error.message);
}
const guards = [
  [/\\bfetch\\s*\\(/, 'fetch()'],
  [/\\bXMLHttpRequest\\b/, 'XMLHttpRequest'],
  [/\\bWebSocket\\b/, 'WebSocket'],
  [/\\bEventSource\\b/, 'EventSource'],
  [/\\bnavigator\\.sendBeacon\\b/, 'navigator.sendBeacon'],
  [/\\blocalStorage\\b|\\bsessionStorage\\b|\\bindexedDB\\b/, 'browser persistence API']
];
for (const [pattern, label] of guards) {
  if (pattern.test(html)) errors.push('Local-only guard failed: ' + label + ' found.');
}
for (const required of ['No account', 'No upload', 'Not an official similarity report', 'Text A', 'Text B']) {
  if (!html.includes(required)) errors.push('Required disclosure or interface text missing: ' + required);
}
if (errors.length) {
  errors.forEach(error => console.error('FAIL: ' + error));
  process.exit(1);
}
console.log('OK: inline JavaScript syntax is valid; no external script or common network/persistence APIs detected.');
