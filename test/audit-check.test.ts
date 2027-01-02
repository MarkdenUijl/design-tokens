import { describe, expect, it } from 'vitest';
import { checkAudit, type AcceptedAdvisory, type AuditReport } from '../build/audit-check.ts';

// A reduced npm audit report: tar has an advisory of its own, and npm is listed
// only because it depends on tar (a string in "via").
const advisory = (id: string, name: string, severity = 'high') => ({
  name,
  url: `https://github.com/advisories/${id}`,
  severity,
  title: `Example advisory in ${name}`,
});

const report = (vulnerabilities: AuditReport['vulnerabilities']): AuditReport => ({ vulnerabilities });

const tarReport = report({
  tar: { via: [advisory('GHSA-25mm-r35j-6hgm', 'tar')] },
  npm: { via: ['tar'] },
});

const accept = (id: string, pkg: string, reviewBy = '2027-04-01', reason = 'Only unpacks our own package in CI.'): AcceptedAdvisory => ({
  id,
  package: pkg,
  reason,
  reviewBy,
});

const TODAY = '2027-01-02';

describe('checkAudit', () => {
  it('D1: passes without findings and without accepted advisories', () => {
    expect(checkAudit(report({}), [], TODAY)).toEqual([]);
  });

  it('D2: fails on a finding that is not on the list', () => {
    expect(checkAudit(tarReport, [], TODAY)).toEqual(['GHSA-25mm-r35j-6hgm (tar) is not accepted']);
  });

  it('D3: passes an accepted finding whose review date has not been reached', () => {
    expect(checkAudit(tarReport, [accept('GHSA-25mm-r35j-6hgm', 'tar')], TODAY)).toEqual([]);
  });

  it('D4: fails on an accepted advisory that npm no longer reports, so the list shrinks', () => {
    expect(checkAudit(report({}), [accept('GHSA-25mm-r35j-6hgm', 'tar')], TODAY)).toEqual([
      'GHSA-25mm-r35j-6hgm (tar) no longer occurs; remove it from the list',
    ]);
  });

  it('D5: fails on an accepted finding whose review date has passed', () => {
    expect(checkAudit(tarReport, [accept('GHSA-25mm-r35j-6hgm', 'tar', '2027-01-01')], TODAY)).toEqual([
      'GHSA-25mm-r35j-6hgm (tar): review date 2027-01-01 has come; review it and set a new date',
    ]);
  });

  it('D6: is due on the review date itself, so the monthly review on the first reports it', () => {
    const accepted = [accept('GHSA-25mm-r35j-6hgm', 'tar', '2027-02-01')];
    expect(checkAudit(tarReport, accepted, '2027-01-31')).toEqual([]);
    expect(checkAudit(tarReport, accepted, '2027-02-01')).toEqual([
      'GHSA-25mm-r35j-6hgm (tar): review date 2027-02-01 has come; review it and set a new date',
    ]);
  });

  it('D10: accepts review dates only on the first day of a month, so reviews are collected', () => {
    expect(checkAudit(tarReport, [accept('GHSA-25mm-r35j-6hgm', 'tar', '2027-04-02')], TODAY)).toEqual([
      'GHSA-25mm-r35j-6hgm (tar): reviewBy must be the first day of a month, not 2027-04-02',
    ]);
  });

  it('D7: counts an advisory once, even when it is reported for several packages', () => {
    const twice = report({
      tar: { via: [advisory('GHSA-25mm-r35j-6hgm', 'tar')] },
      'tar-copy': { via: [advisory('GHSA-25mm-r35j-6hgm', 'tar')] },
      npm: { via: ['tar', 'tar-copy'] },
    });
    expect(checkAudit(twice, [], TODAY)).toEqual(['GHSA-25mm-r35j-6hgm (tar) is not accepted']);
  });

  it('D8: refuses an acceptance without a reason or with an invalid review date', () => {
    const errors = checkAudit(
      tarReport,
      [accept('GHSA-25mm-r35j-6hgm', 'tar', '2027-04-01', ' '), accept('GHSA-aaaa-bbbb-cccc', 'glob', 'next spring')],
      TODAY,
    );
    expect(errors).toContain('GHSA-25mm-r35j-6hgm (tar): the acceptance has no reason');
    expect(errors).toContain('GHSA-aaaa-bbbb-cccc (glob): reviewBy must be a date as YYYY-MM-DD, not "next spring"');
  });

  it('D9: checks findings of every severity, including low', () => {
    const low = report({ glob: { via: [advisory('GHSA-w4g8-mp59-hhc3', 'glob', 'low')] } });
    expect(checkAudit(low, [], TODAY)).toEqual(['GHSA-w4g8-mp59-hhc3 (glob) is not accepted']);
  });
});
