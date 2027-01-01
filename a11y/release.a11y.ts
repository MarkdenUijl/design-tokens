import { readFile } from 'node:fs/promises';
import { extname } from 'node:path';
import { expect, test, type Page } from '@playwright/test';
import { expectNoViolations, focusIsVisible, tab } from './helpers.ts';

// The released preview page, from the fixture site that `npm run build:fixture`
// assembles with fake versions 1.0.0, 1.1.0 and 2.0.0. The page uses absolute
// paths such as /v2/tokens.css, so it is served from the root of a made-up
// origin: Playwright answers every request from dist/fixture-site/ on disk.
const SITE = new URL('../dist/fixture-site/', import.meta.url);
const ORIGIN = 'https://tokens.test';
const TYPES: Record<string, string> = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2' };

async function openReleasePage(page: Page): Promise<void> {
  await page.route(`${ORIGIN}/**`, async (route) => {
    const path = new URL(route.request().url()).pathname;
    const file = path.endsWith('/') ? `${path}index.html` : path;
    try {
      const body = await readFile(new URL(`.${file}`, SITE));
      await route.fulfill({ body, contentType: TYPES[extname(file)] ?? 'application/octet-stream' });
    } catch {
      await route.fulfill({ status: 404, body: 'Not found' });
    }
  });
  await page.goto(`${ORIGIN}/`);
}

test.describe('released page', () => {
  test('A8a: no WCAG 2.2 A or AA violations in the light and the dark theme', async ({ page }) => {
    for (const colorScheme of ['light', 'dark'] as const) {
      await page.emulateMedia({ colorScheme });
      await openReleasePage(page);
      await expectNoViolations(page);
    }
  });

  test('A8b: loads the tokens.css of the current major, and its tokens are active', async ({ page }) => {
    await openReleasePage(page);
    await expect(page.locator('link[rel="stylesheet"]')).toHaveAttribute('href', '/v2/tokens.css');
    const text = await page.evaluate(() =>
      getComputedStyle(document.documentElement).getPropertyValue('--oo-color-text-default').trim(),
    );
    expect(text).not.toBe('');
  });

  test('A8c: Tab reaches the release notes and every major, each with a visible focus indicator', async ({ page }) => {
    await openReleasePage(page);
    const reached: string[] = [];
    // Tab through the page; the Versions links are the last ones.
    for (let i = 0; i < 50 && reached.length < 3; i++) {
      const focused = await tab(page);
      if (await page.evaluate(() => !!document.activeElement?.closest('#versions ~ p, #versions ~ ul'))) {
        expect(await focusIsVisible(page), `focus indicator on ${focused}`).toBe(true);
        reached.push(focused);
      }
    }
    expect(reached).toEqual(['a:Release notes for 2.0.0', 'a:/v2/tokens.css', 'a:/v1/tokens.css']);
  });

  test('A8d: loads the Red Hat fonts from the fonts folder of the current major', async ({ page }) => {
    const fontRequests: string[] = [];
    page.on('request', (request) => {
      if (request.url().endsWith('.woff2')) fontRequests.push(new URL(request.url()).pathname);
    });
    await openReleasePage(page);
    const loaded = await page.evaluate(async () => (await document.fonts.load('16px "Red Hat Text"')).length);
    expect(loaded).toBeGreaterThan(0);
    expect(fontRequests.length).toBeGreaterThan(0);
    for (const path of fontRequests) expect(path).toMatch(/^\/v2\/fonts\//);
  });
});

