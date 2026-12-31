// The commit analyzer of semantic-release ships no type definitions; this
// describes the one function the release configuration test calls.
declare module '@semantic-release/commit-analyzer' {
  export function analyzeCommits(
    pluginConfig: Record<string, unknown>,
    context: {
      commits: { hash: string; message: string }[];
      logger: { log: (...args: unknown[]) => void };
      cwd: string;
    },
  ): Promise<'major' | 'minor' | 'patch' | null>;
}
