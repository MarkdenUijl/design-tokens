import { describe, expect, it } from 'vitest';
import { releaseDetails, versionLabel } from '../build/preview.ts';

describe('versionLabel', () => {
  it('marks a local build as not released', () => {
    expect(versionLabel('0.0.0-development')).toMatch(/^Local development build, not a released version/);
  });

  it('shows the released version number', () => {
    expect(versionLabel('1.4.2')).toMatch(/^Version 1\.4\.2\./);
  });
});

describe('releaseDetails', () => {
  const release = {
    version: '2.0.0',
    date: '2026-12-22',
    notesUrl: 'https://github.com/MarkdenUijl/design-tokens/releases/tag/v2.0.0',
    tokensHref: '/v2/tokens.css',
    majors: [
      { path: '/v2/tokens.css', version: '2.0.0', current: true },
      { path: '/v1/tokens.css', version: '1.1.0', current: false },
    ],
  };

  it('S2b: shows the release date, a link to the release notes and every major', () => {
    const html = releaseDetails(release);
    expect(html).toContain('<time datetime="2026-12-22">2026-12-22</time>');
    expect(html).toContain('href="https://github.com/MarkdenUijl/design-tokens/releases/tag/v2.0.0"');
    expect(html).toContain('/v2/tokens.css');
    expect(html).toContain('2.0.0 (current)');
    expect(html).toContain('/v1/tokens.css');
    expect(html).toContain('1.1.0 (frozen)');
  });

  it('shows nothing for a local build', () => {
    expect(releaseDetails(undefined)).toBe('');
  });
});
