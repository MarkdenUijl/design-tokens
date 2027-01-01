import { expect, test } from '@playwright/test';
import { builtTokens, expectNoViolations, focusIsVisible, hexToRgb, tab } from './helpers.ts';

// The preview page as built by `npm run build`. Loaded from disk: it only needs
// its own index.html and tokens.css, so no server is required.
const PAGE = new URL('../dist/site/index.html', import.meta.url).href;

test.describe('axe: no WCAG 2.2 A or AA violations', () => {
  test('A1: light theme (system prefers light)', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'light' });
    await page.goto(PAGE);
    await expectNoViolations(page);
  });

  test('A2: dark theme (system prefers dark)', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.goto(PAGE);
    await expectNoViolations(page);
  });

  test('A3: dark theme chosen by hand on a light system', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'light' });
    await page.goto(PAGE);
    await page.getByRole('radio', { name: 'Dark', exact: true }).check();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await expectNoViolations(page);
  });

  test('A6: phone width (375 px) has no violations and no horizontal scrolling', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto(PAGE);
    await expectNoViolations(page);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  });
});

test.describe('keyboard', () => {
  test('A4: Tab reaches the theme choice, button, link and input in order, each with a visible focus indicator', async ({ page }) => {
    await page.goto(PAGE);
    const expected = ['input:System', 'button:Primary action', 'a:A link in body text', 'input:Input field'];
    for (const description of expected) {
      expect(await tab(page)).toBe(description);
      expect(await focusIsVisible(page), `focus indicator on ${description}`).toBe(true);
    }
  });

  test('A5: the theme choice works with the arrow keys and Space', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'light' });
    await page.goto(PAGE);
    const html = page.locator('html');

    await tab(page); // focus on the checked option, "System"
    await page.keyboard.press('ArrowRight');
    await expect(page.getByRole('radio', { name: 'Light', exact: true })).toBeChecked();
    await expect(html).toHaveAttribute('data-theme', 'light');

    await page.keyboard.press('ArrowRight');
    await expect(page.getByRole('radio', { name: 'Dark', exact: true })).toBeChecked();
    await expect(html).toHaveAttribute('data-theme', 'dark');
    // The page background follows the chosen theme: the dark value from the build.
    const { dark } = await builtTokens();
    await expect(page.locator('body')).toHaveCSS('background-color', hexToRgb(dark.color.bg!.default!));

    // Back to "System" removes the explicit choice.
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('Space');
    await expect(page.getByRole('radio', { name: 'System', exact: true })).toBeChecked();
    await expect(html).not.toHaveAttribute('data-theme');
  });

  test('A7: the example button reacts to Enter and Space, and the link to Enter', async ({ page }) => {
    await page.goto(PAGE);
    // Count clicks on the button: real <button> elements turn Enter and Space into clicks.
    await page.evaluate(() => {
      const button = document.querySelector('button')!;
      button.dataset.clicks = '0';
      button.addEventListener('click', () => {
        button.dataset.clicks = String(Number(button.dataset.clicks) + 1);
      });
    });
    const button = page.getByRole('button', { name: 'Primary action' });
    await button.focus();
    await page.keyboard.press('Enter');
    await page.keyboard.press('Space');
    await expect(button).toHaveAttribute('data-clicks', '2');

    await page.getByRole('link', { name: 'A link in body text' }).focus();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/#colors$/);
  });
});

test.describe('colour roles', () => {
  for (const theme of ['light', 'dark'] as const) {
    test(`A9: the theme choice uses the accent colour, not the browser's default (${theme})`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: theme });
      await page.goto(PAGE);
      const expected = hexToRgb((await builtTokens())[theme].color.accent!.default!);
      await expect(page.getByRole('radio', { name: 'System', exact: true })).toHaveCSS('accent-color', expected);
    });

    test(`A11: hovering the primary button strengthens the glow and keeps its colour (${theme})`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: theme });
      await page.goto(PAGE);
      const button = page.getByRole('button', { name: 'Primary action' });
      const look = () =>
        button.evaluate((el) => {
          const style = getComputedStyle(el);
          return { background: style.backgroundColor, shadow: style.boxShadow };
        });
      // A box-shadow reads as "<colour> <x> <y> <blur> <spread>"; the glow has a blur and an opacity.
      const glow = (shadow: string) => {
        const alpha = /rgba\([^)]*,\s*([\d.]+)\)/.exec(shadow);
        const lengths = [...shadow.matchAll(/(-?[\d.]+)px/g)].map((m) => parseFloat(m[1]!));
        return { alpha: alpha ? parseFloat(alpha[1]!) : shadow === 'none' ? 0 : 1, blur: lengths[2] ?? 0 };
      };
      const rest = await look();
      expect(glow(rest.shadow).blur, 'the primary button glows at rest').toBeGreaterThan(0);
      await button.hover();
      await expect.poll(async () => (await look()).shadow).not.toBe(rest.shadow);
      const hover = await look();
      expect(hover.background).toBe(rest.background);
      expect(glow(hover.shadow).blur).toBeGreaterThan(glow(rest.shadow).blur);
      expect(glow(hover.shadow).alpha).toBeGreaterThan(glow(rest.shadow).alpha);
    });

    test(`A10: links use the link colour, not the button accent (${theme})`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: theme });
      await page.goto(PAGE);
      const link = (await builtTokens())[theme].color.link?.default;
      expect(link, 'the build defines color.link.default').toBeDefined();
      await expect(page.getByRole('link', { name: 'A link in body text' })).toHaveCSS('color', hexToRgb(link!));
    });
  }
});

test.describe('fonts and focus', () => {
  test('A12: the preview page loads Red Hat Display, Text and Mono', async ({ page }) => {
    await page.goto(PAGE);
    const loaded = await page.evaluate(async () => {
      const families = ['Red Hat Display', 'Red Hat Text', 'Red Hat Mono'];
      return Promise.all(families.map(async (family) => (await document.fonts.load(`16px "${family}"`)).length));
    });
    expect(loaded.every((count) => count > 0), `faces loaded per family: ${loaded.join(', ')}`).toBe(true);
  });

  for (const theme of ['light', 'dark'] as const) {
    test(`A13: focus shows the focus ring and the focus glow (${theme})`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: theme });
      await page.goto(PAGE);
      const glow = (await builtTokens())[theme].color.glow?.focus;
      expect(glow, 'the build defines color.glow.focus').toBeDefined();
      await page.getByLabel('Input field').focus();
      expect(await focusIsVisible(page)).toBe(true);
      await expect(page.getByLabel('Input field')).toHaveCSS('box-shadow', new RegExp(glow!.replace(/[()]/g, '\\$&')));
    });
  }
});
