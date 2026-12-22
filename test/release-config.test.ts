import { analyzeCommits } from '@semantic-release/commit-analyzer';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// The semantic-release configuration lives under "release" in package.json.
// These tests run its commit analyzer on the squash commit of a pull request,
// which is the PR title (see the repository's squash merge setting).
type Plugin = string | [string, Record<string, unknown>];
const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')) as {
  release: { branches: string[]; plugins: Plugin[] };
};

function analyzerConfig(): Record<string, unknown> {
  const plugin = pkg.release.plugins.find((p) => (Array.isArray(p) ? p[0] : p) === '@semantic-release/commit-analyzer');
  if (!plugin) throw new Error('The commit analyzer is not configured');
  return Array.isArray(plugin) ? plugin[1] : {};
}

async function releaseFor(message: string) {
  return analyzeCommits(analyzerConfig(), {
    commits: [{ hash: 'abc1234', message }],
    logger: { log: () => {} },
    cwd: process.cwd(),
  });
}

describe('semantic-release configuration', () => {
  it('releases from main only', () => {
    expect(pkg.release.branches).toEqual(['main']);
  });

  it('C1: a fix is a patch (changing a token value)', async () => {
    expect(await releaseFor('fix: darken muted text')).toBe('patch');
  });

  it('C2: a feature is a minor (adding a token)', async () => {
    expect(await releaseFor('feat: add highlight token')).toBe('minor');
  });

  it('C3: "!" in the title is a major (renaming or removing a token)', async () => {
    expect(await releaseFor('feat!: rename accent token')).toBe('major');
  });

  it('C4: a BREAKING CHANGE footer is also a major', async () => {
    expect(await releaseFor('fix: rename accent token\n\nBREAKING CHANGE: accent is now highlight')).toBe('major');
  });

  it.each(['build', 'ci', 'docs', 'test', 'chore'])('C5: "%s:" does not release; the package does not change', async (type) => {
    expect(await releaseFor(`${type}: something`)).toBeNull();
  });
});
