import { describe, expect, it, vi } from 'vitest';
import { headersFor, planSite } from '../build/site.ts';
import type { PublishedVersion } from '../build/versions.ts';

const v = (version: string, date = '2026-12-20T10:00:00.000Z', deprecated = false): PublishedVersion => ({
  version,
  date,
  deprecated,
});

/** Parses a _headers file into a map of path to header lines. */
function parseHeaders(text: string): Map<string, string[]> {
  const rules = new Map<string, string[]>();
  let current: string[] | undefined;
  for (const line of text.split('\n')) {
    if (line.trim() === '' || line.startsWith('#')) continue;
    if (!line.startsWith(' ')) {
      current = [];
      rules.set(line.trim(), current);
    } else {
      current!.push(line.trim());
    }
  }
  return rules;
}

describe('headersFor', () => {
  // Computed inside each test, so a failing headersFor shows up as failing tests.
  const rules = { get: (path: string) => parseHeaders(headersFor([1, 2, 3], 3)).get(path) };

  it('H1: caches the current major for 5 minutes and older majors for 1 day, without immutable', () => {
    expect(rules.get('/v3/tokens.css')).toContain('Cache-Control: public, max-age=300');
    for (const path of ['/v1/tokens.css', '/v2/tokens.css']) {
      expect(rules.get(path)).toContain('Cache-Control: public, max-age=86400');
    }
    expect(headersFor([1, 2, 3], 3)).not.toContain('immutable');
  });

  it('H2: allows every site to load every tokens.css', () => {
    for (const path of ['/v1/tokens.css', '/v2/tokens.css', '/v3/tokens.css']) {
      expect(rules.get(path)).toContain('Access-Control-Allow-Origin: *');
    }
  });

  it('H4: gives the fonts of every major the same cache lifetime and CORS as its tokens.css', () => {
    expect(rules.get('/v3/fonts/*')).toEqual(['Cache-Control: public, max-age=300', 'Access-Control-Allow-Origin: *']);
    for (const path of ['/v1/fonts/*', '/v2/fonts/*']) {
      expect(rules.get(path)).toEqual(['Cache-Control: public, max-age=86400', 'Access-Control-Allow-Origin: *']);
    }
  });

  it('H3: caches the preview page for 5 minutes', () => {
    for (const path of ['/', '/index.html']) {
      expect(rules.get(path)).toContain('Cache-Control: public, max-age=300');
    }
  });
});

describe('planSite', () => {
  const versions = [
    v('0.0.0-bootstrap'),
    v('1.0.0', '2026-12-20T10:00:00.000Z'),
    v('1.1.0', '2026-12-21T10:00:00.000Z'),
    v('2.0.0', '2026-12-22T10:00:00.000Z'),
  ];
  const fetchCss = vi.fn(async (version: string) => `/* css of ${version} */`);

  it('S1: puts the tokens.css of the latest version of each major under its path', async () => {
    fetchCss.mockClear();
    const plan = await planSite(versions, fetchCss);
    expect(plan.files['v1/tokens.css']).toBe('/* css of 1.1.0 */');
    expect(plan.files['v2/tokens.css']).toBe('/* css of 2.0.0 */');
    // Only the versions that are served are downloaded.
    expect(fetchCss.mock.calls.map(([version]) => version).sort()).toEqual(['1.1.0', '2.0.0']);
  });

  it('S1b: includes a _headers file for the majors it serves', async () => {
    const plan = await planSite(versions, fetchCss);
    expect(plan.files['_headers']).toBe(headersFor([1, 2], 2));
  });

  it('S2a: describes the current release and every major for the preview page', async () => {
    const plan = await planSite(versions, fetchCss);
    expect(plan.release).toEqual({
      version: '2.0.0',
      date: '2026-12-22',
      notesUrl: 'https://github.com/MarkdenUijl/design-tokens/releases/tag/v2.0.0',
      tokensHref: '/v2/tokens.css',
      majors: [
        { path: '/v2/tokens.css', version: '2.0.0', current: true },
        { path: '/v1/tokens.css', version: '1.1.0', current: false },
      ],
    });
  });

  it('S3: puts the font files of each major under its path; a major without fonts gets none', async () => {
    const font = new Uint8Array([119, 79, 70, 50]);
    const fetchFonts = vi.fn(async (version: string): Promise<Record<string, Uint8Array>> =>
      version === '2.0.0' ? { 'red-hat-text-latin-wght-normal.woff2': font } : {},
    );
    const plan = await planSite(versions, fetchCss, fetchFonts);
    expect(plan.files['v2/fonts/red-hat-text-latin-wght-normal.woff2']).toBe(font);
    expect(Object.keys(plan.files).filter((name) => name.startsWith('v1/fonts/'))).toEqual([]);
    expect(fetchFonts.mock.calls.map(([version]) => version).sort()).toEqual(['1.1.0', '2.0.0']);
  });

  it('V5: refuses to plan a site without any stable version', async () => {
    await expect(planSite([v('0.0.0-bootstrap')], fetchCss)).rejects.toThrow(/refusing to deploy a site without tokens/);
  });
});
