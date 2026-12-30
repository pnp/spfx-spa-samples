import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: './tests', timeout: 60000, use: { baseURL: 'http://127.0.0.1:5198', browserName: 'chromium', viewport: { width: 1440, height: 1000 }, launchOptions: { channel: 'msedge' } },
  workers: 1, reporter: [['list'], ['html', { open: 'never', outputFolder: 'playwright-report' }]],
  webServer: { command: 'npm run preview', url: 'http://127.0.0.1:5198', reuseExistingServer: true }
});
