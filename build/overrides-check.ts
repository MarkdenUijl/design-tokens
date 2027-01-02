// Overrides force a newer version of a transitive dependency (npm "overrides"
// in package.json). Each one is recorded in security/overrides.json, so it is
// reviewed and removed again instead of staying only because it still works.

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
export function checkOverrides(_state: OverrideState): string[] {
  throw new Error('Not implemented yet');
}
