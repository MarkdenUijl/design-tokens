// Writes the hosted site for a release: planSite decides what it contains,
// the npm source supplies the versions and their CSS.
import { mkdir, writeFile } from 'node:fs/promises';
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
  /** Directory to write the site to. */
  outDir: URL;
  log?: (message: string) => void;
  /** On a re-run of the workflow the release must already be on npm (see withRelease). */
  requirePublished?: boolean;
}

/** Writes tokens.css per major, _headers and the preview page into outDir. */
export async function assembleSite(options: AssembleOptions): Promise<ReleaseInfo> {
  const versions = withRelease(options.versions, options.release, options.log, options.requirePublished);
  const plan = await planSite(versions, cssSource(options.release, options.fetchFromNpm));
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
