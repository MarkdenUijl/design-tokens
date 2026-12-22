// Reading published versions from the npm registry (ADR 0001): the hosted site
// serves, for every major, the tokens.css of its latest servable version.
import type { PublishedVersion } from './versions.ts';

/** The parts of an npm registry document ("packument") that the site needs. */
export interface Packument {
  /** Every published version; `deprecated` holds the deprecation message. */
  versions: Record<string, { deprecated?: string }>;
  /** Publish time (ISO 8601) per version, plus `created` and `modified`. */
  time: Record<string, string>;
}

/** The release that is being deployed, built from the same commit. */
export interface CurrentRelease {
  version: string;
  /** Publish date as ISO 8601. */
  date: string;
  css: string;
}

/** Every published version with its publish date and deprecation state. */
export function parsePackument(_packument: Packument): PublishedVersion[] {
  throw new Error('Not implemented yet');
}

/**
 * Adds the release that is being deployed, which the registry may not list yet
 * right after publishing.
 */
export function withRelease(
  _versions: PublishedVersion[],
  _release: Pick<CurrentRelease, 'version' | 'date'>,
  _log: (message: string) => void = console.log,
): PublishedVersion[] {
  throw new Error('Not implemented yet');
}

/**
 * The tokens.css of a version: the local build for the release being deployed,
 * the published npm package for every other version.
 */
export function cssSource(
  _release: Pick<CurrentRelease, 'version' | 'css'>,
  _fetchFromNpm: (version: string) => Promise<string>,
): (version: string) => Promise<string> {
  throw new Error('Not implemented yet');
}
