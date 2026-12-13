import { defineConfig } from '@playwright/test';

// Locally this uses the Edge that ships with Windows, so nothing is downloaded.
// CI sets BROWSER_CHANNEL=chromium and installs Playwright's own browser.
const channel = process.env.BROWSER_CHANNEL ?? 'msedge';

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  reporter: 'list',
  use: {
    baseURL: 'http://127.0.0.1:4180/isledesk/',
    channel,
    viewport: { width: 1366, height: 900 },
    trace: 'retain-on-failure',
  },
  webServer: {
    command: 'node scripts/serve-subpath.mjs',
    url: 'http://127.0.0.1:4180/isledesk/',
    reuseExistingServer: !process.env.CI,
  },
});
