import { defineConfig, devices } from '@playwright/test';

// Playwright config for the Penny landing page.
// Serves the static root locally for `npm test`, and allows overriding the
// base URL (BASE_URL env) to verify the live https://penny.whiskey.works/ site.
const baseUrl =
  process.env.BASE_URL ||
  `http://localhost:${process.env.PORT || 4317}`;

export default defineConfig({
  testDir: './tests',
  timeout: 30_000,
  expect: { timeout: 5_000 },
  fullyParallel: false,
  retries: 0,
  reporter: 'list',
  use: {
    baseURL: baseUrl,
    trace: 'retain-on-failure',
  },
  projects: [
    {
      name: 'mobile-390',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 390, height: 844 },
        isMobile: true,
        hasTouch: true,
      },
    },
    {
      name: 'desktop-1280',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 1280, height: 900 },
      },
    },
  ],
  webServer: process.env.BASE_URL
    ? undefined
    : {
        command: `npx --yes serve -s -l ${process.env.PORT || 4317}`,
        port: Number(process.env.PORT || 4317),
        reuseExistingServer: true,
        timeout: 30_000,
      },
});
