import { describe, expect, it } from 'vitest';
import { versionLabel } from '../build/preview.ts';

describe('versionLabel', () => {
  it('marks a local build as not released', () => {
    expect(versionLabel('0.0.0-development')).toMatch(/^Local development build, not a released version/);
  });

  it('shows the released version number', () => {
    expect(versionLabel('1.4.2')).toMatch(/^Version 1\.4\.2\./);
  });
});
