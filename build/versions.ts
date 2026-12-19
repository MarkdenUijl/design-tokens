// Version logic for the hosted site (ADR 0001). Implemented after the tests in
// test/versions.test.ts are approved.

/** A published npm version, with its publish date and whether it is deprecated. */
export interface PublishedVersion {
  version: string;
  /** ISO 8601 publish time, as reported by npm. */
  date: string;
  deprecated: boolean;
}

export function majorPath(_version: string): string {
  throw new Error('Not implemented yet');
}

export function latestPerMajor(_versions: PublishedVersion[]): Map<number, PublishedVersion> {
  throw new Error('Not implemented yet');
}

export function currentMajor(_latest: Map<number, PublishedVersion>): number {
  throw new Error('Not implemented yet');
}
