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
  /** First day of a month (YYYY-MM-DD) on which the acceptance is reviewed again. */
  reviewBy: string;
}

/** The parts of `npm audit --json` (report version 2) that the check reads. */
export interface AuditReport {
  vulnerabilities: Record<string, { via: (string | { name: string; url: string; severity: string; title: string })[] }>;
}

/**
 * Returns one message per problem; an empty list means the audit passes.
 * today is the current date as YYYY-MM-DD; a review date is due on the day itself.
 */
export function checkAudit(report: AuditReport, accepted: AcceptedAdvisory[], today: string): string[] {
  // Each advisory once, with the package it is in. A string in "via" only
  // names another vulnerable package, whose own advisories are listed there.
  const found = new Map<string, string>();
  for (const { via } of Object.values(report.vulnerabilities)) {
    for (const entry of via) {
      if (typeof entry === 'string') continue;
      found.set(entry.url.split('/').pop()!, entry.name);
    }
  }

  const errors: string[] = [];
  const acceptedIds = new Set(accepted.map((a) => a.id));
  for (const [id, pkg] of found) {
    if (!acceptedIds.has(id)) errors.push(`${id} (${pkg}) is not accepted`);
  }
  for (const a of accepted) {
    const label = `${a.id} (${a.package})`;
    if (a.reason.trim() === '') errors.push(`${label}: the acceptance has no reason`);
    const dateError = reviewDateError(a.reviewBy);
    if (dateError) errors.push(`${label}: ${dateError}`);
    if (!found.has(a.id)) {
      errors.push(`${label} no longer occurs; remove it from the list`);
    } else if (!dateError && isDue(a.reviewBy, today)) {
      errors.push(`${label}: review date ${a.reviewBy} has come; review it and set a new date`);
    }
  }
  return errors;
}

/**
 * Checks a review date: YYYY-MM-DD and the first day of a month, so that all
 * reviews fall on the monthly review. Returns a message, or undefined if valid.
 */
export function reviewDateError(reviewBy: string): string | undefined {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(reviewBy) || Number.isNaN(Date.parse(reviewBy))) {
    return `reviewBy must be a date as YYYY-MM-DD, not "${reviewBy}"`;
  }
  if (!reviewBy.endsWith('-01')) return `reviewBy must be the first day of a month, not ${reviewBy}`;
  return undefined;
}

/** A review date is due on the day itself; dates as YYYY-MM-DD compare correctly as text. */
export function isDue(reviewBy: string, today: string): boolean {
  return today >= reviewBy;
}
