import { describe, expect, it, vi } from 'vitest';
import { cssSource, parsePackument, withRelease, type Packument } from '../build/npm-source.ts';

// A registry document as npm returns it, reduced to the fields we read.
const packument: Packument = {
  versions: {
    '0.0.0-bootstrap': { deprecated: 'Placeholder to set up trusted publishing; use 1.0.0 or later.' },
    '1.0.0': {},
    '1.1.0': {},
  },
  time: {
    created: '2026-12-19T09:00:00.000Z',
    modified: '2026-12-21T10:00:00.000Z',
    '0.0.0-bootstrap': '2026-12-19T09:00:00.000Z',
    '1.0.0': '2026-12-20T10:00:00.000Z',
    '1.1.0': '2026-12-21T10:00:00.000Z',
  },
};

describe('parsePackument', () => {
  it('N1: lists every version with its publish date and deprecation state', () => {
    expect(parsePackument(packument)).toEqual([
      { version: '0.0.0-bootstrap', date: '2026-12-19T09:00:00.000Z', deprecated: true },
      { version: '1.0.0', date: '2026-12-20T10:00:00.000Z', deprecated: false },
      { version: '1.1.0', date: '2026-12-21T10:00:00.000Z', deprecated: false },
    ]);
  });

  it('N2: refuses a version without a publish time instead of guessing a date', () => {
    const { ['1.1.0']: _, ...time } = packument.time;
    expect(() => parsePackument({ ...packument, time })).toThrow('Missing publish time for 1.1.0');
  });

  it('N3: treats an empty deprecation message as not deprecated (that is how npm undoes a deprecation)', () => {
    const undone = { ...packument, versions: { ...packument.versions, '1.1.0': { deprecated: '' } } };
    expect(parsePackument(undone).find((p) => p.version === '1.1.0')?.deprecated).toBe(false);
  });
});

describe('withRelease', () => {
  const listed = parsePackumentSafe();
  const release = { version: '1.2.0', date: '2026-12-22T10:00:00.000Z' };

  it('N4: adds the release when the registry does not list it yet', () => {
    const log = vi.fn();
    const all = withRelease(listed(), release, log);
    expect(all.at(-1)).toEqual({ version: '1.2.0', date: '2026-12-22T10:00:00.000Z', deprecated: false });
    expect(all).toHaveLength(4);
    expect(log).not.toHaveBeenCalled();
  });

  it('N5: keeps the registry entry when the release is already listed, and says so in the log', () => {
    const log = vi.fn();
    const inRegistry = { version: '1.2.0', date: '2026-12-22T09:59:00.000Z', deprecated: false };
    const all = withRelease([...listed(), inRegistry], release, log);
    expect(all.filter((p) => p.version === '1.2.0')).toEqual([inRegistry]);
    expect(log).toHaveBeenCalledWith(expect.stringMatching(/1\.2\.0 is already in the registry/));
  });
});

describe('withRelease on a re-run', () => {
  const listed = parsePackumentSafe();
  const release = { version: '1.2.0', date: '2026-12-22T10:00:00.000Z' };

  it('N8: refuses to deploy a release that is not in the registry (publishing may have failed)', () => {
    expect(() => withRelease(listed(), release, vi.fn(), true)).toThrow(
      '1.2.0 is not in the npm registry; refusing to deploy a version that was never published',
    );
  });

  it('N9: uses the registry entry when the release is there, so a failed deploy can be re-run', () => {
    const inRegistry = { version: '1.2.0', date: '2026-12-22T09:59:00.000Z', deprecated: false };
    const all = withRelease([...listed(), inRegistry], release, vi.fn(), true);
    expect(all.filter((p) => p.version === '1.2.0')).toEqual([inRegistry]);
  });
});

describe('cssSource', () => {
  const release = { version: '1.2.0', css: '/* local build */' };

  it('N6: takes the CSS of the release from the local build, without asking npm', async () => {
    const fetchFromNpm = vi.fn(async (version: string) => `/* npm ${version} */`);
    expect(await cssSource(release, fetchFromNpm)('1.2.0')).toBe('/* local build */');
    expect(fetchFromNpm).not.toHaveBeenCalled();
  });

  it('N7: downloads an older version from npm by its exact version number', async () => {
    const fetchFromNpm = vi.fn(async (version: string) => `/* npm ${version} */`);
    expect(await cssSource(release, fetchFromNpm)('1.1.0')).toBe('/* npm 1.1.0 */');
    expect(fetchFromNpm).toHaveBeenCalledExactlyOnceWith('1.1.0');
  });
});

// The parsed fixture, computed inside each test so a failing parser shows up
// as failing tests instead of a crashed file.
function parsePackumentSafe() {
  return () => parsePackument(packument);
}
