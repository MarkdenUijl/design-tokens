// Runs npm audit over all dependencies and compares the findings with
// security/accepted-advisories.json (portfolio ADR 0005, layer 2). Exits with
// an error for every finding that is not accepted, every accepted advisory
// that no longer occurs and every review date that has passed.
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { checkAudit, type AcceptedAdvisory, type AuditReport } from '../build/audit-check.ts';

const ROOT = new URL('../', import.meta.url);

// npm audit exits with 1 when it finds anything; the JSON on stdout is what counts.
const audit = spawnSync('npm', ['audit', '--json'], { cwd: ROOT, encoding: 'utf8', shell: process.platform === 'win32' });
if (!audit.stdout) throw new Error(`npm audit produced no report: ${audit.stderr}`);
const report = JSON.parse(audit.stdout) as AuditReport;
const accepted = (
  JSON.parse(readFileSync(new URL('security/accepted-advisories.json', ROOT), 'utf8')) as { advisories: AcceptedAdvisory[] }
).advisories;

const today = new Date().toISOString().slice(0, 10);
const errors = checkAudit(report, accepted, today);
for (const error of errors) console.error(`error  ${error}`);
if (errors.length > 0) {
  console.error(`\n${errors.length} problem(s). Fix the dependency, or accept the advisory in security/accepted-advisories.json with a reason and a review date.`);
  process.exit(1);
}
console.log(`Audit passed: ${accepted.length} accepted advisories, none new, none expired (${today}).`);
