import { defineConfig, devices } from '@playwright/test';

// Accessibility tests of the built preview page (dist/site/), in a real browser.
// Run with: npm run test:a11y (builds first). Files are named *.a11y.ts so that
// Vitest does not pick them up.
export default defineConfig({
  testDir: 'a11y',
  testMatch: '**/*.a11y.ts',
  forbidOnly: !!process.env.CI,
  reporter: process.env.CI ? 'list' : [['list'], ['html', { open: 'never' }]],
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
});
