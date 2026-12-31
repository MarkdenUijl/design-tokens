import { describe, expect, it } from 'vitest';
import { currentMajor, latestPerMajor, majorPath, releaseInRun, releasedVersion, type PublishedVersion } from '../build/versions.ts';

// Helper: published versions as npm reports them (version, publish date, deprecated or not).
const v = (version: string, deprecated = false): PublishedVersion => ({
  version,
  date: '2026-12-20T10:00:00.000Z',
  deprecated,
});

const versionsOf = (map: Map<number, PublishedVersion>) =>
  Object.fromEntries([...map].map(([major, info]) => [major, info.version]));

describe('majorPath', () => {
  it('V1: maps a version to the path of its major', () => {
    expect(majorPath('1.4.2')).toBe('v1');
    expect(majorPath('12.0.0')).toBe('v12');
  });
});

describe('latestPerMajor', () => {
  it('V2: ignores pre-releases such as the bootstrap placeholder and betas', () => {
    const result = latestPerMajor([v('0.0.0-bootstrap'), v('1.0.0'), v('2.0.0-beta.1')]);
    expect(versionsOf(result)).toEqual({ 1: '1.0.0' });
  });

  it('V2b: ignores stable 0.x versions; the first live version is 1.0.0', () => {
    const result = latestPerMajor([v('0.5.0'), v('1.0.0')]);
    expect(versionsOf(result)).toEqual({ 1: '1.0.0' });
  });

  it('V3: picks the latest version per major, comparing numbers rather than text', () => {
    const result = latestPerMajor([v('1.0.0'), v('1.2.0'), v('1.10.0'), v('1.9.3'), v('2.0.0')]);
    expect(versionsOf(result)).toEqual({ 1: '1.10.0', 2: '2.0.0' });
  });

  it('V3b: skips deprecated versions, so a path falls back to the previous good version', () => {
    const result = latestPerMajor([v('1.0.0'), v('1.1.0', true)]);
    expect(versionsOf(result)).toEqual({ 1: '1.0.0' });
  });

  it('V3c: leaves out a major in which every version is deprecated', () => {
    const result = latestPerMajor([v('1.0.0'), v('2.0.0', true)]);
    expect(versionsOf(result)).toEqual({ 1: '1.0.0' });
  });
});

describe('currentMajor', () => {
  it('V4: is the highest major that has a usable version', () => {
    expect(currentMajor(latestPerMajor([v('1.0.0'), v('2.0.0'), v('3.1.0')]))).toBe(3);
  });

  it('V4b: has no answer when nothing is servable', () => {
    expect(() => currentMajor(latestPerMajor([v('0.0.0-bootstrap')]))).toThrow(/no stable version/i);
  });
});

describe('releasedVersion', () => {
  it('T1: reads the version from the release tag', () => {
    expect(releasedVersion(['v1.2.0'])).toBe('1.2.0');
  });

  it('T2: finds nothing when the commit is not a release, so nothing is deployed', () => {
    expect(releasedVersion([])).toBeUndefined();
  });

  it('T3: ignores other tags', () => {
    expect(releasedVersion(['foo', 'v1.2.0'])).toBe('1.2.0');
  });

  it('T4: ignores pre-release tags; main only makes stable releases', () => {
    expect(releasedVersion(['v1.2.0-beta.1'])).toBeUndefined();
  });
});

describe('releaseInRun', () => {
  it('T5: a tag that appears during this run is a new release', () => {
    expect(releaseInRun([], ['v1.2.0'])).toEqual({ version: '1.2.0', newInThisRun: true });
  });

  it('T6: a tag that was already there is a re-run of an earlier release', () => {
    expect(releaseInRun(['v1.2.0'], ['v1.2.0'])).toEqual({ version: '1.2.0', newInThisRun: false });
  });
});
