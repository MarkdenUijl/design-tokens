// Writes the hosted site for a release: planSite decides what it contains,
// the npm source supplies the versions and their CSS.
import type { CurrentRelease } from './npm-source.ts';
import type { ReleaseInfo } from './site.ts';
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
}

/** Writes tokens.css per major, _headers and the preview page into outDir. */
export async function assembleSite(_options: AssembleOptions): Promise<ReleaseInfo> {
  throw new Error('Not implemented yet');
}
