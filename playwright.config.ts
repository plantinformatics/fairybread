import { defineConfig } from '@playwright/test';

// Unusual on purpose, so the suite never meets a dev server.
const PORT = 43117;
const origin = `http://localhost:${PORT}`;

/** Browser tests, run against the production build (`bun run build` first). */
export default defineConfig({
  testDir: 'e2e',
  // `bun test` also picks up *.test.ts and *.spec.ts, so these files are named differently.
  testMatch: '**/*.e2e.ts',
  outputDir: 'test-results',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  // A retry would hide a flaky test, and this suite blocks merging.
  retries: 0,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    browserName: 'chromium',
    baseURL: origin,
    viewport: { width: 1280, height: 800 },
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    storageState: {
      // The sidebar is open and the first-visit tour, which covers the page, has been seen.
      cookies: [
        { name: 'sidebar_state', value: 'true', domain: 'localhost', path: '/', expires: -1, httpOnly: false, secure: false, sameSite: 'Lax' },
      ],
      origins: [{ origin, localStorage: [{ name: 'pca-tour-seen', value: 'true' }] }],
    },
  },
  webServer: {
    command: `bun run start --port ${PORT}`,
    url: `${origin}/icon.svg`,
    reuseExistingServer: false,
  },
});
