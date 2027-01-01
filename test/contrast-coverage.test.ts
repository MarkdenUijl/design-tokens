import { readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import { loadTheme, THEMES, type ResolvedToken, type Theme } from '../build/tokens.ts';

// Every colour token must be checked for contrast, unless it is listed as
// decorative in config/contrast-pairs.json. A new colour therefore cannot go
// live without either a contrast pair or a deliberate, reviewable exception.
const config = JSON.parse(readFileSync(new URL('../config/contrast-pairs.json', import.meta.url), 'utf8')) as {
  pairs: { foreground: string; background: string }[];
  decorative?: string[];
};

const byTheme = {} as Record<Theme, ResolvedToken[]>;
beforeAll(async () => {
  for (const theme of THEMES) byTheme[theme] = await loadTheme(theme);
});

const colourPaths = (theme: Theme) => byTheme[theme].filter((t) => t.path.startsWith('color.')).map((t) => t.path);

describe('contrast coverage', () => {
  it('K1: every colour token is in a contrast pair or listed as decorative', () => {
    const checked = new Set([...config.pairs.flatMap((p) => [p.foreground, p.background]), ...(config.decorative ?? [])]);
    for (const theme of THEMES) {
      expect(colourPaths(theme).filter((path) => !checked.has(path)), `unchecked in ${theme}`).toEqual([]);
    }
  });

  it('K1b: every decorative entry names an existing colour token', () => {
    for (const theme of THEMES) {
      const paths = colourPaths(theme);
      expect((config.decorative ?? []).filter((path) => !paths.includes(path)), `unknown in ${theme}`).toEqual([]);
    }
  });
});
