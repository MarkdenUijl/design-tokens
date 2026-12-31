// Finds the version released by the current commit and passes it to the next
// workflow steps: version (empty when the commit is not a release) and
// new_in_this_run (false on a re-run, when the tag already existed before
// semantic-release ran; the deploy then requires the version to be on npm).
// TAGS_BEFORE holds the tags on the commit before semantic-release ran.
import { execFileSync } from 'node:child_process';
import { appendFileSync } from 'node:fs';
import { releaseInRun } from '../build/versions.ts';

const before = (process.env.TAGS_BEFORE ?? '').split(/\s+/).filter(Boolean);
const after = execFileSync('git', ['tag', '--points-at', 'HEAD'], { encoding: 'utf8' }).split('\n').filter(Boolean);
const release = releaseInRun(before, after);

if (!release) console.log('This commit is not a release; nothing to deploy.');
else if (release.newInThisRun) console.log(`This run released ${release.version}.`);
else console.log(`${release.version} was tagged before this run (a re-run); it must already be on npm.`);

if (process.env.GITHUB_OUTPUT) {
  appendFileSync(
    process.env.GITHUB_OUTPUT,
    `version=${release?.version ?? ''}\nnew_in_this_run=${release?.newInThisRun ?? false}\n`,
  );
}
