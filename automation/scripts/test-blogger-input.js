#!/usr/bin/env node
'use strict';

// Mirrors the source-folder, filename, realpath, regular-file and non-empty
// checks in .github/workflows/blogger-draft.yml. No shell command is executed.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

function validateSource(source, filename, workspace) {
  if (!['p/', 'post/'].includes(source)) throw new Error('Invalid source folder');
  if (!filename || !filename.startsWith(source)) throw new Error('Filename must be inside the selected source folder');
  if (/(^\/|(^|\/)\.\.(\/|$)|\\)/.test(filename)) throw new Error('Unsafe filename');
  const candidate = path.resolve(workspace, filename);
  const realWorkspace = fs.realpathSync(workspace);
  const real = fs.realpathSync(candidate);
  if (!real.startsWith(realWorkspace + path.sep)) throw new Error('Resolved source escapes the repository workspace');
  if (!fs.statSync(real).isFile()) throw new Error('Source must be a regular file');
  if (!fs.readFileSync(real, 'utf8').trim()) throw new Error('Source file is empty');
  return true;
}

const workspace = fs.mkdtempSync(path.join(os.tmpdir(), 'blogger-input-test-'));
try {
  fs.mkdirSync(path.join(workspace, 'p'), { recursive: true });
  fs.mkdirSync(path.join(workspace, 'post'), { recursive: true });
  fs.writeFileSync(path.join(workspace, 'p', 'contact.html'), '<p>Contact</p>');
  fs.writeFileSync(path.join(workspace, 'p', 'ok.html'), '<p>OK</p>');
  fs.writeFileSync(path.join(workspace, 'post', 'intro.html'), '<p>Intro</p>');
  const cases = [
    ['valid p/contact.html', 'p/', 'p/contact.html', true],
    ['semicolon injection filename', 'p/', 'p/ok.html; rm -rf /tmp/x', false],
    ['cross-folder post path', 'p/', 'post/intro/post.html', false],
    ['path traversal', 'p/', 'p/../data/programmes.json', false],
    ['backslash path', 'p/', 'p\\ok.html', false],
    ['disallowed tools source', 'tools/', 'tools/x.html', false],
    ['nonexistent source file', 'p/', 'p/missing.html', false]
  ];
  let failed = 0;
  for (const [label, source, filename, expected] of cases) {
    let accepted = false;
    try { validateSource(source, filename, workspace); accepted = true; } catch (_) {}
    const passed = accepted === expected;
    console.log((passed ? 'PASS' : 'FAIL') + ': ' + label + (passed ? '' : ' (expected ' + (expected ? 'accept' : 'reject') + ', got ' + (accepted ? 'accept' : 'reject') + ')'));
    if (!passed) failed++;
  }
  if (failed) process.exitCode = 1;
  else console.log('All 7 Blogger input validation tests passed.');
} finally {
  fs.rmSync(workspace, { recursive: true, force: true });
}
