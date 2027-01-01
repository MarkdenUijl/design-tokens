// Builds a release site from fixed, fake versions into dist/fixture-site/, so
// the accessibility tests can check the released preview page (with its
// Versions section) without publishing anything. Run after `npm run build`.
import { readFile, rm } from 'node:fs/promises';
import { assembleSite, readFonts } from '../build/assemble.ts';

const ROOT = new URL('../', import.meta.url);
const OUT = new URL('dist/fixture-site/', ROOT);
const css = await readFile(new URL('dist/tokens.css', ROOT), 'utf8');

await rm(OUT, { recursive: true, force: true });
await assembleSite({
  versions: [
    { version: '0.0.0-bootstrap', date: '2026-12-19T10:00:00.000Z', deprecated: true },
    { version: '1.0.0', date: '2026-12-20T10:00:00.000Z', deprecated: false },
    { version: '1.1.0', date: '2026-12-21T10:00:00.000Z', deprecated: false },
  ],
  release: { version: '2.0.0', date: '2026-12-22T10:00:00.000Z', css },
  fetchFromNpm: async (version) => `/* Fixture copy of ${version} */\n${css}`,
  releaseFonts: await readFonts(new URL('dist/fonts/', ROOT)),
  outDir: OUT,
});
console.log('Built the fixture release site into dist/fixture-site/.');
