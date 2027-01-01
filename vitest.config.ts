import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    // Build once before the tests that read dist/ (the package contents and the fonts).
    globalSetup: ['./test/global-setup.ts'],
  },
});
