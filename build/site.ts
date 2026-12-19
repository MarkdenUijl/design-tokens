// Assembly of the hosted site from published versions (ADR 0001). Implemented
// after the tests in test/site.test.ts are approved.
import type { PublishedVersion } from './versions.ts';

/** What the preview page shows about the release it belongs to. */
export interface ReleaseInfo {
  version: string;
  /** Publish date as YYYY-MM-DD. */
  date: string;
  notesUrl: string;
  /** Path of the tokens.css of the current major, loaded by the preview page. */
  tokensHref: string;
  /** Every served major, newest first. */
  majors: { path: string; version: string; current: boolean }[];
}

export interface SitePlan {
  /** Files to write, relative to the site directory. */
  files: Record<string, string>;
  release: ReleaseInfo;
}

export function headersFor(_majors: number[], _current: number): string {
  throw new Error('Not implemented yet');
}

export async function planSite(
  _versions: PublishedVersion[],
  _fetchCss: (version: string) => Promise<string>,
): Promise<SitePlan> {
  throw new Error('Not implemented yet');
}
