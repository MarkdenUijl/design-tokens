import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { buildAll } from '../build/run.ts';

const ROOT = new URL('../', import.meta.url);

// The variable Red Hat fonts, upright only, in the subsets Google Fonts publishes
// (Latin, Latin Extended and extra symbols), unmodified.
const FONT_FILES = ['display', 'text', 'mono'].flatMap((family) =>
  ['extra', 'latin', 'latin-ext'].map((subset) => `red-hat-${family}-${subset}-wght-normal.woff2`),
);

describe('npm package', () => {
  it('P1: contains only the public files: the CSS, the JS module, its types, and the fonts with their licence', async () => {
    await buildAll();
    const output = execFileSync('npm', ['pack', '--dry-run', '--json', '--ignore-scripts'], {
      cwd: ROOT,
      encoding: 'utf8',
      shell: process.platform === 'win32',
    });
    // npm prints a list, or (when started from npm test or npx) an object keyed
    // by package name; both hold one entry for this package.
    type Pack = { files: { path: string }[] };
    const parsed = JSON.parse(output) as Pack[] | Record<string, Pack>;
    const pack = Array.isArray(parsed) ? parsed[0] : Object.values(parsed)[0];
    expect(pack!.files.map((f) => f.path).sort()).toEqual([
      'LICENSE',
      'README.md',
      'dist/fonts/OFL.txt',
      ...FONT_FILES.map((file) => `dist/fonts/${file}`),
      'dist/index.d.ts',
      'dist/index.js',
      'dist/tokens.css',
      'package.json',
    ].sort());
  });

  it('P2: builds before every pack and publish, so dist/ is never missing or stale', () => {
    const pkg = JSON.parse(readFileSync(new URL('package.json', ROOT), 'utf8')) as { scripts: Record<string, string> };
    expect(pkg.scripts['prepack']).toBe('npm run build');
  });
});
