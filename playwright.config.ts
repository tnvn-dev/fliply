import { defineConfig, devices } from '@playwright/test';
import { existsSync } from 'node:fs';
import { chromium } from 'playwright';

const baseURL = 'http://127.0.0.1:5196';
const channel = existsSync(chromium.executablePath()) ? undefined : 'chrome';

export default defineConfig({
  testDir: './e2e',
  timeout: 45_000,
  workers: 2,
  reporter: 'list',
  use: { baseURL, screenshot: 'only-on-failure', actionTimeout: 8_000 },
  webServer: {
    command: 'npm run dev -- --host 127.0.0.1 --port 5196 --strictPort',
    url: baseURL,
    reuseExistingServer: false,
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], channel } },
    { name: 'phone-chrome', use: { ...devices['Pixel 5'], channel } },
    { name: 'phone-webkit', use: { ...devices['iPhone SE'], viewport: { width: 320, height: 568 } } },
  ],
});
