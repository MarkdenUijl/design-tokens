// Assembles the hosted site for a release into dist/site/ (ADR 0001): the
// release itself from the local build (same commit), every older major from
// its latest servable npm version; tokens.css and, from 2.1 on, the fonts. Run after `npm run build`:
//   node scripts/assemble-site.ts <version> [--require-published]
// --require-published is for a re-run: the version must already be on npm.
import { execFileSync } from 'node:child_process';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { assembleSite, readFonts } from '../build/assemble.ts';
import { parsePackument, type Packument } from '../build/npm-source.ts';

const PACKAGE = '@markdnl/design-tokens';
const ROOT = new URL('../', import.meta.url);
const SITE = new URL('dist/site/', ROOT);

const version = process.argv[2];
if (!version || version.startsWith('--')) throw new Error('Usage: node scripts/assemble-site.ts <version> [--require-published]');
const requirePublished = process.argv.includes('--require-published');

/** The full registry document, which includes publish times and deprecations. */
async function loadPackument(): Promise<Packument> {
  const response = await fetch(`https://registry.npmjs.org/${PACKAGE.replace('/', '%2F')}`, {
    headers: { accept: 'application/json' },
  });
  if (!response.ok) throw new Error(`The npm registry answered ${response.status} for ${PACKAGE}`);
  return (await response.json()) as Packument;
}

/** A published version's tokens.css and font files. */
interface PackageFiles {
  css: string;
  fonts: Record<string, Uint8Array>;
}

const downloads = new Map<string, Promise<PackageFiles>>();

/** Downloads one published version once (npm checks its integrity) and reads its files. */
function download(published: string): Promise<PackageFiles> {
  if (!downloads.has(published)) {
    downloads.set(
      published,
      (async () => {
        const dir = await mkdtemp(join(tmpdir(), 'design-tokens-'));
        try {
          const output = execFileSync('npm', ['pack', `${PACKAGE}@${published}`, '--json', '--ignore-scripts', '--pack-destination', dir], {
            encoding: 'utf8',
          });
          const parsed = JSON.parse(output) as { filename: string }[] | Record<string, { filename: string }>;
          const [pack] = Array.isArray(parsed) ? parsed : Object.values(parsed);
          execFileSync('tar', ['-xzf', join(dir, pack!.filename), '-C', dir]);
          return {
            css: await readFile(join(dir, 'package/dist/tokens.css'), 'utf8'),
            fonts: await readFonts(join(dir, 'package/dist/fonts')),
          };
        } finally {
          await rm(dir, { recursive: true, force: true });
        }
      })(),
    );
  }
  return downloads.get(published)!;
}

await rm(SITE, { recursive: true, force: true });
const release = await assembleSite({
  versions: parsePackument(await loadPackument()),
  release: { version, date: new Date().toISOString(), css: await readFile(new URL('dist/tokens.css', ROOT), 'utf8') },
  fetchFromNpm: async (published) => (await download(published)).css,
  releaseFonts: await readFonts(new URL('dist/fonts/', ROOT)),
  fetchFontsFromNpm: async (published) => (await download(published)).fonts,
  outDir: SITE,
  requirePublished,
});
console.log(`Assembled the site for ${release.version}:`);
for (const major of release.majors) console.log(`  ${major.path}: ${major.version}${major.current ? ' (current)' : ''}`);
