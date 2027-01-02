import { describe, expect, it } from 'vitest';
import { checkOverrides, type OverrideRecord, type OverrideState } from '../build/overrides-check.ts';

const record = (changes: Partial<OverrideRecord> = {}): OverrideRecord => ({
  package: 'ws',
  version: '^8.23.4',
  dependent: 'miniflare',
  dependentRange: '8.23.1',
  reason: 'miniflare pins ws 8.23.1, which has four advisories fixed in 8.23.4.',
  reviewBy: '2027-04-01',
  ...changes,
});

// Default: the override in package.json, its record, and miniflare still asking for 8.23.1.
const state = (changes: Partial<OverrideState> = {}): OverrideState => ({
  overrides: { ws: '^8.23.4' },
  records: [record()],
  dependentRange: (dependent, pkg) => (dependent === 'miniflare' && pkg === 'ws' ? '8.23.1' : undefined),
  today: '2027-01-02',
  ...changes,
});

describe('checkOverrides', () => {
  it('O1: fails on an override that is not recorded', () => {
    expect(checkOverrides(state({ records: [] }))).toEqual(['override for ws is not recorded in security/overrides.json']);
  });

  it('O2: fails on a record without an override in package.json', () => {
    expect(checkOverrides(state({ overrides: {} }))).toEqual([
      'ws is recorded in security/overrides.json but not overridden in package.json; remove the record',
    ]);
  });

  it('O3: fails when the version in package.json differs from the record', () => {
    expect(checkOverrides(state({ overrides: { ws: '^8.24.0' } }))).toEqual([
      'override for ws is ^8.24.0 in package.json but ^8.23.4 in security/overrides.json',
    ]);
  });

  it('O4: fails when the dependent asks for another range, so the override is looked at again', () => {
    expect(checkOverrides(state({ dependentRange: () => '^8.23.4' }))).toEqual([
      'miniflare now asks for ws ^8.23.4 instead of 8.23.1; check whether the override is still needed',
    ]);
  });

  it('O5: fails when the dependent no longer depends on the package', () => {
    expect(checkOverrides(state({ dependentRange: () => undefined }))).toEqual([
      'miniflare no longer depends on ws; remove the override',
    ]);
  });

  it('O6: fails when the review date has come', () => {
    expect(checkOverrides(state({ records: [record({ reviewBy: '2027-01-01' })] }))).toEqual([
      'override for ws: review date 2027-01-01 has come; review it and set a new date',
    ]);
  });

  it('O7: refuses a record without a reason, or with a review date that is not the first of a month', () => {
    const errors = checkOverrides(state({ records: [record({ reason: '', reviewBy: '2027-04-15' })] }));
    expect(errors).toContain('override for ws: the record has no reason');
    expect(errors).toContain('override for ws: reviewBy must be the first day of a month, not 2027-04-15');
  });

  it('O8: passes when every override is recorded and current', () => {
    expect(checkOverrides(state())).toEqual([]);
  });
});
