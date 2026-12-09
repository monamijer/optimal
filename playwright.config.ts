import { defineConfig, devices } from '@playwright/test';

// End-to-end tests run against the production build (`npm run build:e2e`), served under /optimal/ like GitHub Pages.
// E2E_CHROMIUM lets a machine with its own Chromium skip `playwright install`.
const executablePath = process.env['E2E_CHROMIUM'] || undefined;

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: !!process.env['CI'],
  retries: process.env['CI'] ? 1 : 0,
  reporter: process.env['CI'] ? [['github'], ['list']] : 'list',
  use: {
    baseURL: 'http://localhost:4300/optimal/',
    serviceWorkers: 'block',
    trace: 'retain-on-failure',
    launchOptions: { executablePath },
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: 'node scripts/e2e-server.mjs dist/optimal/browser 4300',
    url: 'http://localhost:4300/optimal/',
    reuseExistingServer: !process.env['CI'],
  },
});
