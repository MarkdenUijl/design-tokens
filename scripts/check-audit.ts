// Dependency security, layer 2 (portfolio ADR 0005): compares npm audit with
// security/accepted-advisories.json, and the npm overrides in package.json with
// security/overrides.json.
//   node scripts/check-audit.ts                   fails on any problem (CI)
//   node scripts/check-audit.ts --report <file>   writes the monthly review as JSON (title, body) and never fails
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { checkAudit, type AcceptedAdvisory, type AuditReport } from '../build/audit-check.ts';
import { checkOverrides, type OverrideRecord } from '../build/overrides-check.ts';
import { reviewReport } from '../build/review-report.ts';

const ROOT = new URL('../', import.meta.url);
const readJson = <T>(path: string): T => JSON.parse(readFileSync(new URL(path, ROOT), 'utf8')) as T;

// npm audit exits with 1 when it finds anything; the JSON on stdout is what counts.
const audit = spawnSync('npm', ['audit', '--json'], { cwd: ROOT, encoding: 'utf8', shell: process.platform === 'win32' });
if (!audit.stdout) throw new Error(`npm audit produced no report: ${audit.stderr}`);

/** The range an installed package asks for one of its dependencies, if it depends on it at all. */
function dependentRange(dependent: string, pkg: string): string | undefined {
  try {
    const manifest = readJson<Record<string, Record<string, string> | undefined>>(`node_modules/${dependent}/package.json`);
    return manifest['dependencies']?.[pkg] ?? manifest['optionalDependencies']?.[pkg] ?? manifest['peerDependencies']?.[pkg];
  } catch {
    return undefined;
  }
}

const today = new Date().toISOString().slice(0, 10);
const accepted = readJson<{ advisories: AcceptedAdvisory[] }>('security/accepted-advisories.json').advisories;
const records = readJson<{ overrides: OverrideRecord[] }>('security/overrides.json').overrides;
const problems = [
  ...checkAudit(JSON.parse(audit.stdout) as AuditReport, accepted, today),
  ...checkOverrides({
    overrides: readJson<{ overrides?: Record<string, string> }>('package.json').overrides ?? {},
    records,
    dependentRange,
    today,
  }),
];

const reportIndex = process.argv.indexOf('--report');
if (reportIndex !== -1) {
  const file = process.argv[reportIndex + 1];
  if (!file) throw new Error('Usage: node scripts/check-audit.ts --report <file>');
  writeFileSync(file, JSON.stringify(reviewReport(problems, today)));
  console.log(`Wrote the dependency review to ${file}: ${problems.length} item(s).`);
} else {
  for (const problem of problems) console.error(`error  ${problem}`);
  if (problems.length > 0) {
    console.error(`\n${problems.length} problem(s). Fix the dependency, or record the decision in security/ with a reason and a review date.`);
    process.exit(1);
  }
  console.log(`Dependencies checked: ${accepted.length} accepted advisories, ${records.length} override(s), nothing new or due (${today}).`);
}
