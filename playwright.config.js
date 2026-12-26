const { defineConfig, devices } = require('@playwright/test');
const nodeMajor=Number(process.versions.node.split('.')[0]);
const qaServer=nodeMajor>=20
  ? 'npm --prefix frontend install --no-audit --no-fund && npm --prefix frontend run build && node scripts/qa-server.js'
  : 'python3 -m http.server 4173 --bind 127.0.0.1';
module.exports = defineConfig({
  testDir: './tests',
  timeout: 45000,
  expect: { timeout: 10000 },
  fullyParallel: true,
  reporter: [['list']],
  use: {
    baseURL: 'http://127.0.0.1:4173',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    ...devices['Desktop Chrome']
  },
  webServer: {
    command: qaServer,
    url: 'http://127.0.0.1:4173',
    reuseExistingServer: !process.env.CI,
    timeout: 180000
  }
});
