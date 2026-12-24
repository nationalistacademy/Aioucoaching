#!/usr/bin/env node
/* One entry point for automation: node automation/run.js build|check */
const { spawnSync, execSync } = require('child_process'), fs = require('fs'), path = require('path');
process.chdir(path.join(__dirname, '..'));
const mode = process.argv[2] === 'build' ? 'build' : 'check';
const flag = mode === 'check' ? ['--check'] : [];
const steps = ['build-portal', 'build-portal-landing', 'build-portal-programmes', 'build-app-pages', 'build-guess-papers']
  .map(n => [n, ['automation/scripts/' + n + '.js', ...flag]]);
steps.push(['data', ['automation/scripts/validate-data.js']]);
steps.push(['inline scripts', ['--experimental-vm-modules', 'automation/scripts/check-inline-scripts.js']]);
execSync('git ls-files "*.js"').toString().trim().split('\n')
  .filter(f => /^(js|app|automation)\//.test(f)).forEach(f => steps.push(['syntax ' + f, ['--check', f]]));
let failed = 0;
for (const [name, args] of steps) {
  const r = spawnSync(process.execPath, args, { encoding: 'utf8' });
  if (r.status) { failed++; console.error('FAIL ' + name + '\n' + r.stdout + r.stderr); }
}
const brand = require('../config/brand.json');
for (const f of ['manifest.webmanifest', 'app/manifest.webmanifest']) {
  if (!fs.readFileSync(f, 'utf8').includes(brand.fullName)) { failed++; console.error('FAIL brand name in ' + f); }
}
console.log(failed ? failed + ' step(s) failed' : 'All ' + mode + ' steps passed');
process.exit(failed ? 1 : 0);
