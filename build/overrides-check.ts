// Overrides force a newer version of a transitive dependency (npm "overrides"
// in package.json). Each one is recorded in security/overrides.json, so it is
// reviewed and removed again instead of staying only because it still works.
import { isDue, reviewDateError } from './audit-check.ts';

/** One recorded override. */
export interface OverrideRecord {
  /** The package whose version is forced, for example ws. */
  package: string;
  /** The forced version range, exactly as in package.json. */
  version: string;
  /** The package that asks for the older version, for example miniflare. */
  dependent: string;
  /** The range the dependent asked for when the override was added. */
  dependentRange: string;
  /** Why the override is needed. */
  reason: string;
  /** First day of a month (YYYY-MM-DD) on which to review the override. */
  reviewBy: string;
}

export interface OverrideState {
  /** The "overrides" field of package.json. */
  overrides: Record<string, string>;
  records: OverrideRecord[];
  /** The range the installed dependent asks for the package, or undefined if it no longer depends on it. */
  dependentRange: (dependent: string, pkg: string) => string | undefined;
  /** Today as YYYY-MM-DD. */
  today: string;
}

/** Returns one message per problem; an empty list means every override is recorded and current. */
export function checkOverrides(state: OverrideState): string[] {
  const errors: string[] = [];
  const recorded = new Map(state.records.map((r) => [r.package, r]));

  for (const pkg of Object.keys(state.overrides)) {
    if (!recorded.has(pkg)) errors.push(`override for ${pkg} is not recorded in security/overrides.json`);
  }
  for (const r of state.records) {
    const version = state.overrides[r.package];
    if (version === undefined) {
      errors.push(`${r.package} is recorded in security/overrides.json but not overridden in package.json; remove the record`);
      continue;
    }
    if (version !== r.version) {
      errors.push(`override for ${r.package} is ${version} in package.json but ${r.version} in security/overrides.json`);
    }
    const asked = state.dependentRange(r.dependent, r.package);
    if (asked === undefined) {
      errors.push(`${r.dependent} no longer depends on ${r.package}; remove the override`);
    } else if (asked !== r.dependentRange) {
      errors.push(`${r.dependent} now asks for ${r.package} ${asked} instead of ${r.dependentRange}; check whether the override is still needed`);
    }
    if (r.reason.trim() === '') errors.push(`override for ${r.package}: the record has no reason`);
    const dateError = reviewDateError(r.reviewBy);
    if (dateError) errors.push(`override for ${r.package}: ${dateError}`);
    else if (isDue(r.reviewBy, state.today)) {
      errors.push(`override for ${r.package}: review date ${r.reviewBy} has come; review it and set a new date`);
    }
  }
  return errors;
}
