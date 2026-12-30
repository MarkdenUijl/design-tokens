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
export function parsePackument(packument: Packument): PublishedVersion[] {
  return Object.entries(packument.versions).map(([version, info]) => {
    const date = packument.time[version];
    if (!date) throw new Error(`Missing publish time for ${version}`);
    // npm undoes a deprecation by setting an empty message.
    return { version, date, deprecated: Boolean(info.deprecated) };
  });
}

/**
 * Adds the release that is being deployed, which the registry may not list yet
 * right after publishing. On a re-run (requirePublished) the release must
 * already be in the registry: its tag may exist while publishing failed.
 */
export function withRelease(
  versions: PublishedVersion[],
  release: Pick<CurrentRelease, 'version' | 'date'>,
  log: (message: string) => void = console.log,
  requirePublished = false,
): PublishedVersion[] {
  const listed = versions.some((p) => p.version === release.version);
  if (requirePublished && !listed) {
    throw new Error(`${release.version} is not in the npm registry; refusing to deploy a version that was never published`);
  }
  if (listed) {
    // Normal when the registry is quick, and when a failed deploy is re-run.
    log(`${release.version} is already in the registry; using the registry entry.`);
    return versions;
  }
  return [...versions, { version: release.version, date: release.date, deprecated: false }];
}

/**
 * The tokens.css of a version: the local build for the release being deployed,
 * the published npm package for every other version.
 */
export function cssSource(
  release: Pick<CurrentRelease, 'version' | 'css'>,
  fetchFromNpm: (version: string) => Promise<string>,
): (version: string) => Promise<string> {
  return async (version) => (version === release.version ? release.css : fetchFromNpm(version));
}
