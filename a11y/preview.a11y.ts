import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

// The preview page as built by `npm run build`. Loaded from disk: it only needs
// its own index.html and tokens.css, so no server is required.
const PAGE = new URL('../dist/site/index.html', import.meta.url).href;

// WCAG 2.0, 2.1 and 2.2, levels A and AA. Every violation fails the test,
// whatever its impact: the pipeline publishes automatically, so nothing that
// can be measured is allowed through.
const WCAG_AA = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

async function expectNoViolations(page: Page): Promise<void> {
  const { violations } = await new AxeBuilder({ page }).withTags(WCAG_AA).analyze();
  // Report rule id, impact and the elements involved, so a failure is readable.
  const summary = violations.map((v) => `${v.id} (${v.impact}): ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`);
  expect(summary).toEqual([]);
}

/** Moves focus with Tab and returns a short description of the focused element. */
async function tab(page: Page): Promise<string> {
  await page.keyboard.press('Tab');
  return page.evaluate(() => {
    const el = document.activeElement as HTMLElement;
    const label = el.getAttribute('aria-label') ?? (el as HTMLInputElement).labels?.[0]?.textContent ?? el.textContent;
    return `${el.tagName.toLowerCase()}:${(label ?? '').trim()}`;
  });
}

/** True if the focused element draws a visible focus indicator (an outline). */
async function focusIsVisible(page: Page): Promise<boolean> {
  return page.evaluate(() => {
    const style = getComputedStyle(document.activeElement as Element);
    return style.outlineStyle !== 'none' && parseFloat(style.outlineWidth) > 0;
  });
}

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
    // The page background follows the chosen theme.
    await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(18, 18, 21)');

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
