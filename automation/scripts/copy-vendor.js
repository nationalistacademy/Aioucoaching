const fs = require('node:fs');
const path = require('node:path');

// Dependencies are installed from the repository-root package.json by CI.
// Keep generated browser assets under automation/vendor, but resolve packages
// from the repository root so this works consistently on clean checkouts.
const repoRoot = path.resolve(__dirname, '..', '..');
const automationRoot = path.join(repoRoot, 'automation');
const vendor = path.join(automationRoot, 'vendor');
fs.mkdirSync(vendor, { recursive: true });

const assets = [
  [path.join(repoRoot, 'node_modules/docx/build/index.umd.js'), path.join(vendor, 'docx.min.js')],
  [path.join(repoRoot, 'node_modules/file-saver/dist/FileSaver.min.js'), path.join(vendor, 'FileSaver.min.js')],
  [path.join(repoRoot, 'node_modules/@vercel/speed-insights/dist/index.mjs'), path.join(vendor, 'speed-insights.mjs')]
];

for (const [source, destination] of assets) {
  if (!fs.existsSync(source)) {
    throw new Error(`Required browser library missing: ${source}`);
  }
  fs.copyFileSync(source, destination);
  console.log(`Prepared ${path.relative(repoRoot, destination)}`);
}
