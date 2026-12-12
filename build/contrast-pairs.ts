import { readFile } from 'node:fs/promises';
import { contrastRatio } from './contrast.ts';
import type { ResolvedToken, Theme } from './tokens.ts';

export interface ContrastPair {
  foreground: string;
  background: string;
  minimum: number;
}

export interface ContrastResult extends ContrastPair {
  theme: Theme;
  ratio: number;
  passes: boolean;
}

export async function loadContrastPairs(): Promise<ContrastPair[]> {
  const url = new URL('../config/contrast-pairs.json', import.meta.url);
  return (JSON.parse(await readFile(url, 'utf8')) as { pairs: ContrastPair[] }).pairs;
}

/** Evaluates every configured pair in every theme. Throws if a pair names an unknown token. */
export function evaluateContrast(
  pairs: ContrastPair[],
  byTheme: Record<Theme, ResolvedToken[]>,
): ContrastResult[] {
  const results: ContrastResult[] = [];
  for (const theme of Object.keys(byTheme) as Theme[]) {
    const values = new Map(byTheme[theme].map((t) => [t.path, String(t.value)]));
    for (const pair of pairs) {
      const fg = values.get(pair.foreground);
      const bg = values.get(pair.background);
      if (fg === undefined || bg === undefined) {
        throw new Error(`[${theme}] unknown token in contrast pair: ${fg === undefined ? pair.foreground : pair.background}`);
      }
      const ratio = contrastRatio(fg, bg);
      results.push({ ...pair, theme, ratio, passes: ratio >= pair.minimum });
    }
  }
  return results;
}
