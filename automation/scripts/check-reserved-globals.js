#!/usr/bin/env node
'use strict';

// Guards against the LMS's most expensive silent failure: a page (or script)
// that declares a *top-level* `const`/`let` named `supabase`.
//
// The Supabase CDN's UMD build declares `var supabase` globally. A top-level
// lexical declaration of the same name in another classic script is a
// SyntaxError ("Identifier 'supabase' has already been declared") that rejects
// the entire script: no UI error, no console noise the page itself shows, the
// page just stays on its loading state. That is how the dashboard, course,
// lesson, quiz, quiz-result, reset-password and admin pages broke.
//
// A regex would miss it (the declarations sat mid-line in minified one-line
// scripts), so this reproduces the browser's rule with V8: run each classic
// script inside a context that already has `var supabase`. V8 throws that same
// SyntaxError during instantiation. Any other error (e.g. ReferenceError for
// `document`) means instantiation succeeded and the script is fine.
//
// ES modules are skipped on purpose: module scope never touches the global
// object, so `const supabase` there cannot collide.

const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const repoRoot = path.resolve(__dirname, '..', '..');
const RESERVED_NAMES = ['supabase'];

// The check instantiates scripts in a bare context, so their async bodies reject
// on the missing DOM. Those rejections are expected, not results.
process.on('unhandledRejection', () => {});
const JS_TYPES = new Set([
  '',
  'text/javascript',
  'application/javascript',
  'text/ecmascript',
  'application/ecmascript'
]);

function trackedFiles() {
  const output = execFileSync('git', ['ls-files', '-z', '--', '*.html', '*.js'], {
    cwd: repoRoot,
    encoding: 'utf8'
  });
  return output.split('\0').filter(Boolean).sort();
}

function attribute(attrs, name) {
  const match = attrs.match(
    new RegExp(`(?:^|\\s)${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s"'=<>]+))`, 'i')
  );
  if (!match) return null;
  return match[1] ?? match[2] ?? match[3] ?? '';
}

function scriptType(attrs) {
  const raw = attribute(attrs, 'type');
  if (raw === null) return '';
  return raw.split(';')[0].trim().toLowerCase();
}

function looksLikeModule(code) {
  return /(^|\n)\s*(?:export|import)\s/.test(code);
}

/** Classic inline scripts of one HTML file, with the line each one starts on. */
function inlineScripts(html) {
  const withoutComments = html.replace(/<!--[\s\S]*?-->/g, (comment) => '\n'.repeat((comment.match(/\n/g) || []).length));
  const scripts = [];
  const pattern = /<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi;
  let match;
  while ((match = pattern.exec(withoutComments)) !== null) {
    const attrs = match[1];
    if (attribute(attrs, 'src') !== null) continue;
    const type = scriptType(attrs);
    if (!JS_TYPES.has(type)) continue;
    const code = match[2];
    if (looksLikeModule(code)) continue;
    const line = withoutComments.slice(0, match.index).split('\n').length;
    scripts.push({ code, line, type });
  }
  return scripts;
}

/**
 * Returns the V8 message when `code` declares a reserved name at top level,
 * or null when it instantiates cleanly.
 */
function reservedDeclarationError(code, filename) {
  for (const name of RESERVED_NAMES) {
    // A declaration of the name must mention it, so skip the vast majority of
    // scripts without paying for a V8 instantiation.
    if (!code.includes(name)) continue;
    const context = vm.createContext({ window: {} });
    vm.runInContext(`var ${name};`, context);
    try {
      new vm.Script(code, { filename }).runInContext(context, { timeout: 2000 });
    } catch (error) {
      const message = String((error && error.message) || error);
      if (error && error.name === 'SyntaxError' && message.includes(`'${name}'`)) return message;
    }
  }
  return null;
}

function main() {
  const files = trackedFiles();
  const failures = [];
  let checked = 0;

  for (const file of files) {
    const source = fs.readFileSync(path.join(repoRoot, file), 'utf8');
    const targets = file.endsWith('.html')
      ? inlineScripts(source).map((script) => ({ code: script.code, line: script.line }))
      : looksLikeModule(source)
        ? []
        : [{ code: source, line: 1 }];

    for (const target of targets) {
      if (!target.code.trim()) continue;
      const message = reservedDeclarationError(target.code, file);
      if (message) failures.push({ file, line: target.line, message });
      checked += 1;
    }
  }

  if (failures.length > 0) {
    console.error(
      `Reserved global check failed: ${failures.length} top-level declaration(s) of ${RESERVED_NAMES.join(', ')}.`
    );
    for (const failure of failures) {
      console.error(`\n${failure.file}:${failure.line}: ${failure.message}`);
      console.error('    Wrap the script in a function/async IIFE, or rename the binding (e.g. supabaseClient).');
    }
    process.exitCode = 1;
    return;
  }

  console.log(
    `Reserved global check passed: ${checked} classic script(s) across ${files.length} tracked file(s) declare no top-level ${RESERVED_NAMES.join(', ')}.`
  );
}

main();
