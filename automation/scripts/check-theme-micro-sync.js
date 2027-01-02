#!/usr/bin/env node
'use strict';

// Check that the Blogger theme keeps exact copies of the shared micro-interaction
// files. The theme cannot host files of its own, so the CSS and JS are inlined.
// This check fails when either inlined copy drifts from css/ or js/.

const fs = require('node:fs');
const path = require('node:path');

const repoRoot = path.resolve(__dirname, '..', '..');
const themePath = path.join(repoRoot, 'theme', 'Blogger XML', 'aioucoaching.xml');
const cssPath = path.join(repoRoot, 'css', 'micro-interactions.css');
const jsPath = path.join(repoRoot, 'js', 'micro-interactions.js');

const cssMarker = '/* ===== shared micro-interactions (from css/micro-interactions.css) ===== */';
const sharedCss = read(cssPath).trim();
const sharedJs = read(jsPath).trim();
const jsMarker = sharedJs.split('*/', 1)[0] + '*/';

function read(file) {
  return fs.readFileSync(file, 'utf8');
}

function fail(message) {
  console.error('Theme micro-interaction sync check failed: ' + message);
  process.exitCode = 1;
}

function firstDifference(a, b) {
  const aLines = a.split('\n');
  const bLines = b.split('\n');
  const max = Math.max(aLines.length, bLines.length);
  for (let i = 0; i < max; i++) {
    if (aLines[i] !== bLines[i]) {
      return {
        line: i + 1,
        expected: aLines[i] === undefined ? '<end of file>' : aLines[i],
        actual: bLines[i] === undefined ? '<end of file>' : bLines[i]
      };
    }
  }
  return null;
}

const xml = read(themePath);
// CSS: from the marker to the closing skin tag.
const cssMarkerIndex = xml.indexOf(cssMarker);
if (cssMarkerIndex === -1) {
  fail('CSS marker is missing from the theme.');
} else if (xml.indexOf(cssMarker, cssMarkerIndex + 1) !== -1) {
  fail('CSS marker appears more than once.');
} else {
  const skinEnd = xml.indexOf(']]></b:skin>', cssMarkerIndex);
  if (skinEnd === -1) {
    fail('CSS skin closing tag is missing after the marker.');
  } else {
    const inlinedCss = xml.slice(cssMarkerIndex + cssMarker.length, skinEnd).trim();
    if (inlinedCss !== sharedCss) {
      const diff = firstDifference(sharedCss, inlinedCss);
      fail('inlined CSS differs from css/micro-interactions.css at line ' + diff.line + '.\n  expected: ' + diff.expected + '\n  actual:   ' + diff.actual);
    }
  }
}

// JS: from the shared marker to the closing CDATA/script tag.
const jsMarkerIndex = xml.indexOf(jsMarker);
if (jsMarkerIndex === -1) {
  fail('JS marker is missing from the theme.');
} else if (xml.indexOf(jsMarker, jsMarkerIndex + 1) !== -1) {
  fail('JS marker appears more than once.');
} else {
  const scriptEnd = xml.indexOf('/*]]>*/</script>', jsMarkerIndex);
  if (scriptEnd === -1) {
    fail('JS closing tag is missing after the marker.');
  } else {
    const inlinedJs = xml.slice(jsMarkerIndex, scriptEnd).trim();
    if (inlinedJs !== sharedJs) {
      const diff = firstDifference(sharedJs, inlinedJs);
      fail('inlined JS differs from js/micro-interactions.js at line ' + diff.line + '.\n  expected: ' + diff.expected + '\n  actual:   ' + diff.actual);
    }
  }
}

if (xml.includes('ui/micro')) {
  fail('theme still references ui/micro.');
}

if (process.exitCode) {
  return;
}

console.log('Theme micro-interaction sync check passed: inlined CSS and JS match the shared files.');