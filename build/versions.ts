// Version logic for the hosted site (ADR 0001): which published versions are
// served, and under which path.

/** A published npm version, with its publish date and whether it is deprecated. */
export interface PublishedVersion {
  version: string;
  /** ISO 8601 publish time, as reported by npm. */
  date: string;
  deprecated: boolean;
}

// Only plain x.y.z counts as stable; anything with a suffix (-beta.1,
// -bootstrap) is a pre-release.
const STABLE = /^(\d+)\.(\d+)\.(\d+)$/;

/** Major, minor and patch of a stable version, or undefined for a pre-release. */
function parts(version: string): [number, number, number] | undefined {
  const match = STABLE.exec(version);
  return match ? [Number(match[1]), Number(match[2]), Number(match[3])] : undefined;
}

/** Compares two stable versions by number: negative if a < b, positive if a > b. */
function compare(a: [number, number, number], b: [number, number, number]): number {
  return a[0] - b[0] || a[1] - b[1] || a[2] - b[2];
}

/** The path of a version's major, for example `v1` for 1.4.2. */
export function majorPath(version: string): string {
  const p = parts(version);
  if (!p) throw new Error(`Not a stable version: "${version}"`);
  return `v${p[0]}`;
}

/**
 * The latest servable version of every major. A version is servable if it is
 * stable, at least 1.0.0 and not deprecated; deprecating a broken release makes
 * its path fall back to the previous good version.
 */
export function latestPerMajor(versions: PublishedVersion[]): Map<number, PublishedVersion> {
  const latest = new Map<number, PublishedVersion>();
  for (const candidate of versions) {
    const p = parts(candidate.version);
    if (!p || p[0] < 1 || candidate.deprecated) continue;
    const best = latest.get(p[0]);
    if (!best || compare(p, parts(best.version)!) > 0) latest.set(p[0], candidate);
  }
  return latest;
}

/** The highest major that has a servable version. */
export function currentMajor(latest: Map<number, PublishedVersion>): number {
  if (latest.size === 0) throw new Error('No stable version published yet.');
  return Math.max(...latest.keys());
}

/**
 * The version released by the current commit, read from the git tags that
 * point at it (semantic-release tags a release as v<version>). Undefined when
 * the commit is not a release, so nothing is deployed.
 */
export function releasedVersion(tags: string[]): string | undefined {
  for (const tag of tags) {
    const version = tag.trim().replace(/^v/, '');
    if (tag.trim().startsWith('v') && parts(version)) return version;
  }
  return undefined;
}

/** The release of the current commit, and whether this workflow run created it. */
export interface RunRelease {
  version: string;
  /** False when the tag already existed before this run: a re-run after a failure. */
  newInThisRun: boolean;
}

/**
 * Compares the tags on the current commit before and after semantic-release.
 * A tag that only appears afterwards was created, and published, in this run.
 */
export function releaseInRun(tagsBefore: string[], tagsAfter: string[]): RunRelease | undefined {
  const version = releasedVersion(tagsAfter);
  if (!version) return undefined;
  return { version, newInThisRun: !tagsBefore.map((tag) => tag.trim()).includes(`v${version}`) };
}
