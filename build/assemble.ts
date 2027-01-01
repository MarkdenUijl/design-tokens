// Writes the hosted site for a release: planSite decides what it contains,
// the npm source supplies the versions and their CSS.
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { cssSource, withRelease, type CurrentRelease } from './npm-source.ts';
import { loadAllThemes, renderPage } from './run.ts';
import { planSite, type ReleaseInfo } from './site.ts';
import type { PublishedVersion } from './versions.ts';

export interface AssembleOptions {
  /** Versions as listed by the npm registry. */
  versions: PublishedVersion[];
  /** The release being deployed, with the CSS from the local build. */
  release: CurrentRelease;
  /** Downloads the tokens.css of an older published version. */
  fetchFromNpm: (version: string) => Promise<string>;
  /** The font files of the release, from the local build (file name to bytes). */
  releaseFonts?: Record<string, Uint8Array>;
  /** Downloads the font files of an older published version; none before 2.1. */
  fetchFontsFromNpm?: (version: string) => Promise<Record<string, Uint8Array>>;
  /** Directory to write the site to. */
  outDir: URL;
  log?: (message: string) => void;
  /** On a re-run of the workflow the release must already be on npm (see withRelease). */
  requirePublished?: boolean;
}

/** Writes tokens.css and the fonts per major, _headers and the preview page into outDir. */
export async function assembleSite(options: AssembleOptions): Promise<ReleaseInfo> {
  const versions = withRelease(options.versions, options.release, options.log, options.requirePublished);
  const fetchFonts = async (version: string) =>
    version === options.release.version ? (options.releaseFonts ?? {}) : ((await options.fetchFontsFromNpm?.(version)) ?? {});
  const plan = await planSite(versions, cssSource(options.release, options.fetchFromNpm), fetchFonts);
  const files = {
    ...plan.files,
    'index.html': await renderPage(await loadAllThemes(), { version: plan.release.version, release: plan.release }),
  };
  for (const [name, content] of Object.entries(files)) {
    const target = new URL(name, options.outDir);
    await mkdir(new URL('./', target), { recursive: true });
    await writeFile(target, content);
  }
  return plan.release;
}

/** The font files and their licence (OFL.txt) in a directory, by file name; none if the directory does not exist. */
export async function readFonts(dir: string | URL): Promise<Record<string, Uint8Array>> {
  let names: string[];
  try {
    names = await readdir(dir);
  } catch {
    return {};
  }
  const fonts: Record<string, Uint8Array> = {};
  for (const name of names.filter((n) => n.endsWith('.woff2') || n === 'OFL.txt')) {
    fonts[name] = await readFile(typeof dir === 'string' ? `${dir}/${name}` : new URL(name, dir));
  }
  return fonts;
}
