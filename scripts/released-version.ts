// Prints the version released by the current commit, read from the git tags
// that point at it, and passes it to the next workflow steps. Prints nothing
// when the commit is not a release (for example a docs: or ci: merge).
import { execFileSync } from 'node:child_process';
import { appendFileSync } from 'node:fs';
import { releasedVersion } from '../build/versions.ts';

const tags = execFileSync('git', ['tag', '--points-at', 'HEAD'], { encoding: 'utf8' }).split('\n').filter(Boolean);
const version = releasedVersion(tags) ?? '';

console.log(version ? `This commit released ${version}.` : 'This commit is not a release; nothing to deploy.');
if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `version=${version}\n`);
