import { describe, expect, it } from 'vitest';
import { reviewReport } from '../build/review-report.ts';

describe('reviewReport', () => {
  it('R1: collects every problem of the month in one report with a checklist', () => {
    const report = reviewReport(
      ['GHSA-25mm-r35j-6hgm (tar): review date 2027-04-01 has come; review it and set a new date', 'GHSA-new (ws) is not accepted'],
      '2027-04-01',
    );
    expect(report.title).toBe('Dependency review 2027-04');
    expect(report.body).toContain('- [ ] GHSA-25mm-r35j-6hgm (tar): review date 2027-04-01 has come; review it and set a new date');
    expect(report.body).toContain('- [ ] GHSA-new (ws) is not accepted');
  });

  it('R2: says so when there is nothing to review', () => {
    expect(reviewReport([], '2027-05-01').body).toContain('Nothing to review this month.');
  });
});
