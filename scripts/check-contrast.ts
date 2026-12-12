import { evaluateContrast, loadContrastPairs } from '../build/contrast-pairs.ts';
import { loadTheme, THEMES, type ResolvedToken, type Theme } from '../build/tokens.ts';

const byTheme = {} as Record<Theme, ResolvedToken[]>;
for (const theme of THEMES) byTheme[theme] = await loadTheme(theme);

const results = evaluateContrast(await loadContrastPairs(), byTheme);
for (const r of results) {
  console.log(
    `${r.passes ? 'pass' : 'FAIL'}  [${r.theme}] ${r.foreground} on ${r.background}: ${r.ratio.toFixed(2)}:1 (minimum ${r.minimum}:1)`,
  );
}

const failures = results.filter((r) => !r.passes).length;
if (failures > 0) {
  console.error(`\n${failures} contrast check(s) failed.`);
  process.exit(1);
}
console.log('\nAll contrast checks passed.');
