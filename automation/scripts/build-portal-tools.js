#!/usr/bin/env node
'use strict';

/**
 * Copies the live standalone tools listed in data/tools.json into the Vercel
 * project root (site/portal/tools/). A small manifest lets the script remove
 * only files it previously generated when a tool is retired or its path changes.
 *
 * Usage:
 *   node automation/scripts/build-portal-tools.js
 *   node automation/scripts/build-portal-tools.js --check
 *
 * No dependencies or network access.
 */
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..', '..');
const DATA_FILE = path.join(ROOT, 'data', 'tools.json');
const SOURCE_ROOT = path.join(ROOT, 'tools');
const DEST_ROOT = path.join(ROOT, 'site', 'portal', 'tools');
const MANIFEST = path.join(ROOT, 'automation', '.generated-tools-manifest.json');
const CHECK = process.argv.includes('--check');

function inside(base, candidate) {
  const rel = path.relative(base, candidate);
  return rel !== '' && !rel.startsWith('..' + path.sep) && rel !== '..' && !path.isAbsolute(rel);
}
function safeRelative(value) {
  if (typeof value !== 'string' || !value || value.includes('\\') || path.posix.isAbsolute(value)) return false;
  const parts = value.split('/');
  return parts.every(part => part && part !== '.' && part !== '..') && /\.html$/i.test(value);
}
function readManifest() {
  if (!fs.existsSync(MANIFEST)) return [];
  const parsed = JSON.parse(fs.readFileSync(MANIFEST, 'utf8'));
  if (!parsed || !Array.isArray(parsed.files)) throw new Error('Generated-tools manifest is invalid');
  for (const rel of parsed.files) if (!safeRelative(rel)) throw new Error('Unsafe path in generated-tools manifest');
  return parsed.files;
}
function main() {
  if (!fs.existsSync(DATA_FILE)) throw new Error('Missing data/tools.json');
  const data = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
  if (!Array.isArray(data.tools)) throw new Error('data/tools.json must contain a tools array');

  const plan = [];
  const seen = new Set();
  for (const tool of data.tools) {
    if (!tool || tool.status !== 'live' || typeof tool.path !== 'string' || !tool.path.startsWith('/tools/')) continue;
    const rel = tool.path.slice('/tools/'.length);
    if (!safeRelative(rel)) throw new Error('Unsafe live tool path for ' + (tool.id || 'unknown') + ': ' + tool.path);
    if (seen.has(rel)) throw new Error('Duplicate live tool destination: ' + rel);
    seen.add(rel);
    const src = path.resolve(SOURCE_ROOT, ...rel.split('/'));
    const dest = path.resolve(DEST_ROOT, ...rel.split('/'));
    if (!inside(SOURCE_ROOT, src) || !inside(DEST_ROOT, dest)) throw new Error('Tool path escapes a permitted directory: ' + rel);
    const realSource = fs.realpathSync(src);
    const realRoot = fs.realpathSync(SOURCE_ROOT);
    if (!inside(realRoot, realSource)) throw new Error('Tool source symlink escapes tools/: ' + rel);
    if (!fs.statSync(realSource).isFile()) throw new Error('Tool source is not a regular file: ' + rel);
    plan.push({ id: tool.id, rel, src: realSource, dest });
  }
  plan.sort((a, b) => a.rel.localeCompare(b.rel));

  const expectedManifest = JSON.stringify({ generatedBy: 'build-portal-tools.js', files: plan.map(x => x.rel) }, null, 2) + '\n';
  const previous = readManifest();
  if (CHECK) {
    const errors = [];
    for (const item of plan) {
      if (!fs.existsSync(item.dest) || !fs.statSync(item.dest).isFile()) {
        errors.push(item.rel + ': generated deploy copy is missing');
      } else if (!fs.readFileSync(item.src).equals(fs.readFileSync(item.dest))) {
        errors.push(item.rel + ': generated deploy copy is stale');
      }
    }
    if (!fs.existsSync(MANIFEST) || fs.readFileSync(MANIFEST, 'utf8') !== expectedManifest) {
      errors.push('generated-tools manifest is missing or stale');
    }
    for (const rel of previous) {
      if (!seen.has(rel)) errors.push(rel + ': stale generated copy remains; run the build script');
    }
    if (errors.length) {
      errors.forEach(x => console.error('  x ' + x));
      throw new Error('Portal standalone tool copies are not in sync. Run node automation/scripts/build-portal-tools.js');
    }
    console.log('OK: ' + plan.length + ' live standalone tool(s) are in sync.');
    return;
  }

  fs.mkdirSync(DEST_ROOT, { recursive: true });
  const realRepo = fs.realpathSync(ROOT);
  const realDestRoot = fs.realpathSync(DEST_ROOT);
  if (!inside(realRepo, realDestRoot)) throw new Error('Portal tools destination escapes the repository');
  for (const rel of previous) {
    if (seen.has(rel)) continue;
    const stale = path.resolve(DEST_ROOT, ...rel.split('/'));
    if (!inside(DEST_ROOT, stale)) throw new Error('Refusing to remove path outside generated tools directory');
    if (fs.existsSync(stale)) {
      const realParent = fs.realpathSync(path.dirname(stale));
      if (realParent !== realDestRoot && !inside(realDestRoot, realParent)) throw new Error('Stale path parent escapes generated tools directory: ' + rel);
      if (fs.lstatSync(stale).isSymbolicLink() || !fs.statSync(stale).isFile()) throw new Error('Refusing to remove non-regular stale path: ' + rel);
      fs.unlinkSync(stale);
    }
  }
  for (const item of plan) {
    fs.mkdirSync(path.dirname(item.dest), { recursive: true });
    const realParent = fs.realpathSync(path.dirname(item.dest));
    if (realParent !== realDestRoot && !inside(realDestRoot, realParent)) throw new Error('Tool destination parent escapes generated tools directory: ' + item.rel);
    if (fs.existsSync(item.dest) && fs.lstatSync(item.dest).isSymbolicLink()) throw new Error('Refusing to overwrite symlink: ' + item.rel);
    fs.copyFileSync(item.src, item.dest);
    console.log('copied tools/' + item.rel + ' -> site/portal/tools/' + item.rel + ' (' + item.id + ')');
  }
  fs.writeFileSync(MANIFEST, expectedManifest);
  console.log('Done. ' + plan.length + ' live tool(s) synced to site/portal/tools/.');
}
try { main(); } catch (error) { console.error(error.message); process.exit(1); }
