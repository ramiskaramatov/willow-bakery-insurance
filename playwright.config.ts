import { defineConfig } from '@playwright/test';

// Runs against the Vite dev server. Locally it uses the installed Chrome
// (no browser download); set PW_CHANNEL= to use Playwright's own Chromium.
export default defineConfig({
  testDir: 'e2e',
  timeout: 30_000,
  fullyParallel: true,
  reporter: 'list',
  use: {
    baseURL: 'http://localhost:5180/',
    channel: process.env.PW_CHANNEL ?? 'chrome',
    reducedMotion: 'reduce',
    viewport: { width: 1280, height: 900 },
    trace: 'off',
  },
  webServer: {
    command: 'npx vite --port 5180 --strictPort',
    url: 'http://localhost:5180/',
    reuseExistingServer: true,
  },
});
