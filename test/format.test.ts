import { describe, expect, it } from 'vitest';
import { toCss, toDts, toModuleData } from '../build/format.ts';
import type { ResolvedToken, Theme } from '../build/tokens.ts';
import { block, declarations, occurrences } from './css-helpers.ts';

// Small, fixed example tokens: these tests check the rules of the output,
// so they must not change when the real token values change.
const shared: ResolvedToken[] = [
  { path: 'space.4', name: 'oo-space-4', value: '1rem' },
  { path: 'font.weight.bold', name: 'oo-font-weight-bold', value: 700 },
];
const byTheme: Record<Theme, ResolvedToken[]> = {
  light: [
    ...shared,
    { path: 'color.bg.default', name: 'oo-color-bg-default', value: '#ffffff' },
    { path: 'color.text.default', name: 'oo-color-text-default', value: '#111111' },
  ],
  dark: [
    ...shared,
    { path: 'color.bg.default', name: 'oo-color-bg-default', value: '#000000' },
    { path: 'color.text.default', name: 'oo-color-text-default', value: '#eeeeee' },
  ],
};

const css = toCss(byTheme, 'test');
const DARK_BY_SYSTEM = ':root:not([data-theme="light"])';
const DARK_BY_CHOICE = ':root[data-theme="dark"]';

describe('toCss', () => {
  it('O3: declares every shared token exactly once, in :root', () => {
    for (const token of shared) {
      expect(occurrences(css, token.name)).toBe(1);
      expect(declarations(block(css, ':root')).has(token.name)).toBe(true);
    }
  });

  it('puts the light colours in :root as the default', () => {
    const root = declarations(block(css, ':root'));
    expect(root.get('oo-color-bg-default')).toBe('#ffffff');
    expect(root.get('oo-color-text-default')).toBe('#111111');
  });

  it('O4: applies the dark colours when the system prefers dark, unless data-theme="light" is set', () => {
    expect(css).toMatch(/@media \(prefers-color-scheme: dark\) \{\s*:root:not\(\[data-theme="light"\]\) \{/);
    const dark = declarations(block(css, DARK_BY_SYSTEM));
    expect(dark.get('oo-color-bg-default')).toBe('#000000');
    expect(dark.get('oo-color-text-default')).toBe('#eeeeee');
  });

  it('O4: uses identical declarations for dark by system preference and dark by explicit choice', () => {
    expect(declarations(block(css, DARK_BY_CHOICE))).toEqual(declarations(block(css, DARK_BY_SYSTEM)));
  });

  it('O3: does not repeat shared tokens in the dark blocks', () => {
    for (const selector of [DARK_BY_SYSTEM, DARK_BY_CHOICE]) {
      const dark = declarations(block(css, selector));
      for (const token of shared) expect(dark.has(token.name)).toBe(false);
    }
  });

  it('O5: sets color-scheme in every block', () => {
    expect(block(css, ':root')).toContain('color-scheme: light;');
    expect(block(css, DARK_BY_SYSTEM)).toContain('color-scheme: dark;');
    expect(block(css, DARK_BY_CHOICE)).toContain('color-scheme: dark;');
  });
});

describe('toModuleData', () => {
  it('puts shared scales at the top level and colours under light and dark', () => {
    expect(toModuleData(byTheme)).toEqual({
      space: { 4: '1rem' },
      font: { weight: { bold: 700 } },
      light: { color: { bg: { default: '#ffffff' }, text: { default: '#111111' } } },
      dark: { color: { bg: { default: '#000000' }, text: { default: '#eeeeee' } } },
    });
  });

  it('keeps numbers as numbers and strings as strings', () => {
    const data = toModuleData(byTheme) as { font: { weight: { bold: unknown } }; space: { 4: unknown } };
    expect(data.font.weight.bold).toBe(700);
    expect(data.space[4]).toBe('1rem');
  });
});

describe('toDts', () => {
  it('declares read-only literal types, so consumers get the exact values in their editor', () => {
    const dts = toDts(toModuleData(byTheme), 'test');
    expect(dts).toContain('export declare const tokens:');
    expect(dts).toContain('readonly "bold": 700;');
    expect(dts).toContain('readonly "default": "#ffffff";');
  });
});
