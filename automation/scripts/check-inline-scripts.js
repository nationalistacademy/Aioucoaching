#!/usr/bin/env node
'use strict';

// Compile inline JavaScript in every tracked HTML file without executing it.
// This catches the class of HTML/JS syntax breakage that can silently disable
// an entire page while static link checks still pass.

const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const repoRoot = path.resolve(__dirname, '..', '..');
const JS_TYPES = new Set([
  '',
  'module',
  'text/javascript',
  'application/javascript',
  'text/ecmascript',
  'application/ecmascript'
]);

function listHtmlFiles() {
  const output = execFileSync('git', ['ls-files', '-z', '--', '*.html'], {
    cwd: repoRoot,
    encoding: 'utf8'
  });
  return output.split('\0').filter(Boolean).sort();
}

function attribute(attrs, name) {
  const pattern = new RegExp(
    `(?:^|\\s)${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s"'=<>]+))`,
    'i'
  );
  const match = attrs.match(pattern);
  if (!match) return null;
  return match[1] ?? match[2] ?? match[3] ?? '';
}

function scriptType(attrs) {
  const raw = attribute(attrs, 'type');
  if (raw === null) return '';
  return raw.split(';')[0].trim().toLowerCase();
}

function lineAt(text, index) {
  return text.slice(0, index).split('\n').length;
}

function extractInlineScripts(html) {
  const scripts = [];
  const tokenPattern = /<!--|<script\b/gi;
  let token;

  while ((token = tokenPattern.exec(html)) !== null) {
    if (token[0] === '<!--') {
      const commentEnd = html.indexOf('-->', token.index + 4);
      if (commentEnd === -1) break;
      tokenPattern.lastIndex = commentEnd + 3;
      continue;
    }

    const openEnd = html.indexOf('>', token.index + 7);
    if (openEnd === -1) break;

    const attrs = html.slice(token.index + 7, openEnd);
    const closePattern = /<\/script\s*>/gi;
    closePattern.lastIndex = openEnd + 1;
    const close = closePattern.exec(html);

    if (!close) {
      scripts.push({
        attrs,
        code: html.slice(openEnd + 1),
        line: lineAt(html, openEnd + 1),
        unclosed: true
      });
      break;
    }

    scripts.push({
      attrs,
      code: html.slice(openEnd + 1, close.index),
      line: lineAt(html, openEnd + 1)
    });
    tokenPattern.lastIndex = close.index + close[0].length;
  }

  return scripts;
}

function syntaxLineOffset(error) {
  const stack = String(error.stack || '');
  const match = stack.match(/^.*?:(\d+)(?::\d+)?$/m);
  return Number(match?.[1] || error.lineNumber) || 1;
}

function compileScript(file, script) {
  if (attribute(script.attrs, 'src') !== null) return { external: true };

  const type = scriptType(script.attrs);
  if (!JS_TYPES.has(type)) return { skippedType: type || 'unknown' };

  if (script.unclosed) {
    return { error: new Error('missing closing </script> tag') };
  }

  try {
    if (type === 'module') {
      if (typeof vm.SourceTextModule !== 'function') {
        throw new Error(
          'module script requires Node.js --experimental-vm-modules; run npm run check:inline-scripts'
        );
      }
      new vm.SourceTextModule(script.code, { identifier: file });
    } else {
      new vm.Script(script.code, { filename: file, displayErrors: false });
    }
  } catch (error) {
    return { error };
  }

  return { checked: true };
}

function main() {
  const files = listHtmlFiles();
  const failures = [];
  const skippedTypes = new Map();
  let checked = 0;
  let external = 0;

  for (const file of files) {
    const html = fs.readFileSync(path.join(repoRoot, file), 'utf8');
    const scripts = extractInlineScripts(html);

    for (const script of scripts) {
      const result = compileScript(file, script);
      if (result.external) {
        external += 1;
        continue;
      }
      if (result.skippedType) {
        skippedTypes.set(result.skippedType, (skippedTypes.get(result.skippedType) || 0) + 1);
        continue;
      }
      if (result.error) {
        const lineOffset = syntaxLineOffset(result.error);
        const sourceLine = script.code.split(/\r?\n/)[lineOffset - 1] || '';
        failures.push({
          file,
          line: script.line + lineOffset - 1,
          message: result.error.message,
          excerpt: sourceLine.trim().slice(0, 180)
        });
        continue;
      }

      checked += 1;
    }
  }

  const checkedMessage = `${checked} inline JavaScript block(s) across ${files.length} HTML file(s)`;
  const skippedTotal = [...skippedTypes.values()].reduce((sum, count) => sum + count, 0);
  const skippedMessage = skippedTotal
    ? ` Skipped ${skippedTotal} non-JavaScript block(s): ${[...skippedTypes.entries()]
        .map(([type, count]) => `${type} (${count})`)
        .join(', ')}.`
    : '';
  const externalMessage = external ? ` Skipped ${external} external script(s).` : '';

  if (failures.length > 0) {
    console.error(`Inline script syntax check failed: ${failures.length} error(s).`);
    for (const failure of failures) {
      console.error(`\n${failure.file}:${failure.line}: ${failure.message}`);
      if (failure.excerpt) console.error(`    ${failure.excerpt}`);
    }
    process.exitCode = 1;
    return;
  }

  console.log(`Inline script syntax check passed: ${checkedMessage}.${skippedMessage}${externalMessage}`);
}

main();
