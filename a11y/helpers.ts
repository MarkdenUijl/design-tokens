// Shared helpers for the accessibility tests.
import AxeBuilder from '@axe-core/playwright';
import { expect, type Page } from '@playwright/test';

// WCAG 2.0, 2.1 and 2.2, levels A and AA. Every violation fails the test,
// whatever its impact: the pipeline publishes automatically, so nothing that
// can be measured is allowed through.
const WCAG_AA = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

export async function expectNoViolations(page: Page): Promise<void> {
  const { violations } = await new AxeBuilder({ page }).withTags(WCAG_AA).analyze();
  // Report rule id, impact and the elements involved, so a failure is readable.
  const summary = violations.map((v) => `${v.id} (${v.impact}): ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`);
  expect(summary).toEqual([]);
}

/** Moves focus with Tab and returns a short description of the focused element. */
export async function tab(page: Page): Promise<string> {
  await page.keyboard.press('Tab');
  return page.evaluate(() => {
    const el = document.activeElement as HTMLElement;
    const label = el.getAttribute('aria-label') ?? (el as HTMLInputElement).labels?.[0]?.textContent ?? el.textContent;
    return `${el.tagName.toLowerCase()}:${(label ?? '').trim()}`;
  });
}

/** True if the focused element draws a visible focus indicator (an outline). */
export async function focusIsVisible(page: Page): Promise<boolean> {
  return page.evaluate(() => {
    const style = getComputedStyle(document.activeElement as Element);
    return style.outlineStyle !== 'none' && parseFloat(style.outlineWidth) > 0;
  });
}

/** A #rrggbb colour as the rgb(...) string that getComputedStyle reports. */
export function hexToRgb(hex: string): string {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return `rgb(${r}, ${g}, ${b})`;
}

type ThemeColours = { color: Record<string, Record<string, string>> };

/** The built token values (dist/index.js), so tests do not repeat colour values. */
export async function builtTokens(): Promise<{ light: ThemeColours; dark: ThemeColours }> {
  const module = (await import(new URL('../dist/index.js', import.meta.url).href)) as {
    tokens: { light: ThemeColours; dark: ThemeColours };
  };
  return module.tokens;
}
