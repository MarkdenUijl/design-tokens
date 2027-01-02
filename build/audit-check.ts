// Dependency security, layer 2 (portfolio ADR 0005): every npm audit finding in
// the build and development dependencies is either fixed or accepted on a
// reviewed list. This compares an audit report with that list.

/** One accepted advisory in security/accepted-advisories.json. */
export interface AcceptedAdvisory {
  /** GitHub advisory id, for example GHSA-25mm-r35j-6hgm. */
  id: string;
  /** The vulnerable package. */
  package: string;
  /** Why it does not affect this project. */
  reason: string;
  /** Date (YYYY-MM-DD) on which the acceptance must be reviewed again. */
  reviewBy: string;
}

/** The parts of `npm audit --json` (report version 2) that the check reads. */
export interface AuditReport {
  vulnerabilities: Record<string, { via: (string | { name: string; url: string; severity: string; title: string })[] }>;
}

/**
 * Returns one message per problem; an empty list means the audit passes.
 * today is the current date as YYYY-MM-DD; a review date is still valid on the day itself.
 */
export function checkAudit(_report: AuditReport, _accepted: AcceptedAdvisory[], _today: string): string[] {
  throw new Error('Not implemented yet');
}
