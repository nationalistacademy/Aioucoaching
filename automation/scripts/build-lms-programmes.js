#!/usr/bin/env node
'use strict';

// Generate lms/programmes-registry.js from data/programmes.json, so the LMS
// onboarding wizard suggests programme names from the one existing AIOU
// programme registry instead of a second hardcoded list.
//
// Run:  node automation/scripts/build-lms-programmes.js
// Check: node automation/scripts/build-lms-programmes.js --check

const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..', '..');
const dataFile = path.join(root, 'data', 'programmes.json');
const output = path.join(root, 'lms', 'programmes-registry.js');
const check = process.argv.includes('--check');
const LEVELS = [
  'Matric',
  'Intermediate',
  'Associate Degree',
  'Bachelor',
  'B.Ed',
  'Master',
  'MPhil',
  'PhD',
  'Certificate / Diploma',
  'Short Course'
];
const KEBAB = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const STATUSES = ['unverified', 'in-review', 'verified'];

function fail(message) {
  console.error(message);
  process.exit(1);
}

function build(data) {
  if (!data || !Array.isArray(data.programmes)) {
    fail('data/programmes.json must contain a programmes array');
  }
  const ids = new Set();
  const programmes = data.programmes.map((entry) => {
    if (!entry || typeof entry.id !== 'string' || !KEBAB.test(entry.id) || ids.has(entry.id)) {
      fail('Every programme needs a unique kebab-case id');
    }
    ids.add(entry.id);
    if (typeof entry.name !== 'string' || !entry.name.trim()) {
      fail('Programme ' + entry.id + ' needs a name');
    }
    if (!LEVELS.includes(entry.level)) {
      fail('Programme ' + entry.id + ' has an unknown level: ' + entry.level);
    }
    const status = (entry.verification && entry.verification.status) || 'unverified';
    if (!STATUSES.includes(status)) {
      fail('Programme ' + entry.id + ' has an invalid verification status');
    }
    return {
      id: entry.id,
      name: entry.name.trim(),
      level: entry.level,
      status: status
    };
  });

  const meta = data._meta || {};
  return {
    _meta: {
      schemaVersion: 1,
      generatedFrom: 'data/programmes.json',
      sourceLastUpdated: typeof meta.lastUpdated === 'string' ? meta.lastUpdated : null,
      entryCount: programmes.length,
      notes: [
        'Generated file. Edit data/programmes.json and run npm run build:lms-programmes.',
        'These are the registry entries as they stand; the registry is still a draft and most entries are unverified.'
      ]
    },
    programmes: programmes
  };
}

function render(doc) {
  return (
    '/* Generated from data/programmes.json by automation/scripts/build-lms-programmes.js. Do not edit by hand. */\n' +
    '(function (root) {\n' +
    "  'use strict';\n" +
    '  var data = ' + JSON.stringify(doc, null, 2) + ';\n' +
    "  if (typeof module === 'object' && module && module.exports) module.exports = data;\n" +
    "  if (root) root.AIOU_PROGRAMMES = data;\n" +
    "})(typeof window !== 'undefined' ? window : null);\n"
  );
}

function main() {
  if (!fs.existsSync(dataFile)) fail('Missing data/programmes.json');
  const data = JSON.parse(fs.readFileSync(dataFile, 'utf8'));
  const doc = build(data);
  const next = render(doc);

  if (check) {
    if (!fs.existsSync(output) || fs.readFileSync(output, 'utf8') !== next) {
      fail('lms/programmes-registry.js is missing or stale; run npm run build:lms-programmes');
    }
    console.log('OK: ' + doc.programmes.length + ' registry programme(s) up to date.');
    return;
  }

  fs.mkdirSync(path.dirname(output), { recursive: true });
  fs.writeFileSync(output, next);
  console.log('Wrote lms/programmes-registry.js');
  console.log('  registry programmes: ' + doc.programmes.length);
  console.log('  source last updated: ' + (doc._meta.sourceLastUpdated || 'unknown'));
}

try {
  main();
} catch (error) {
  fail(error.message);
}
