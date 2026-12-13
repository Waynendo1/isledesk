import { defineConfig } from '@playwright/test';
import publicConfig from './playwright.config';

// Tests the internal build, which adds a text box for trying the keyword rules.
// Run it with `npm run test:internal`. The internal build is never deployed.
const baseURL = 'http://127.0.0.1:4182/isledesk/';

export default defineConfig({
  ...publicConfig,
  testDir: 'e2e-internal',
  use: { ...publicConfig.use, baseURL },
  webServer: {
    command: 'node scripts/serve-subpath.mjs',
    url: baseURL,
    env: { DIST: 'dist-internal', PORT: '4182' },
    reuseExistingServer: !process.env.CI,
  },
});
