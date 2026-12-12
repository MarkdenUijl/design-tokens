import { readFile } from 'node:fs/promises';
import { contrastRatio } from '../build/contrast.ts';
import { loadTheme, THEMES } from '../build/tokens.ts';

interface Pair {
  foreground: string;
  background: string;
  minimum: number;
}

const config = JSON.parse(
  await readFile(new URL('../config/contrast-pairs.json', import.meta.url), 'utf8'),
) as { pairs: Pair[] };

let failures = 0;
for (const theme of THEMES) {
  const values = new Map((await loadTheme(theme)).map((t) => [t.path, String(t.value)]));
  for (const { foreground, background, minimum } of config.pairs) {
    const fg = values.get(foreground);
    const bg = values.get(background);
    if (fg === undefined || bg === undefined) {
      console.error(`[${theme}] unknown token in contrast pair: ${fg === undefined ? foreground : background}`);
      failures++;
      continue;
    }
    const ratio = contrastRatio(fg, bg);
    const ok = ratio >= minimum;
    if (!ok) failures++;
    console.log(`${ok ? 'pass' : 'FAIL'}  [${theme}] ${foreground} on ${background}: ${ratio.toFixed(2)}:1 (minimum ${minimum}:1)`);
  }
}

if (failures > 0) {
  console.error(`\n${failures} contrast check(s) failed.`);
  process.exit(1);
}
console.log('\nAll contrast checks passed.');
