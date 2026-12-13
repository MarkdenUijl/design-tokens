import { describe, expect, it } from 'vitest';
import { contrastRatio, relativeLuminance } from '../build/contrast.ts';

// Expected values follow the WCAG 2.2 definitions of relative luminance and
// contrast ratio: https://www.w3.org/TR/WCAG22/#dfn-contrast-ratio

describe('relativeLuminance', () => {
  it('is 0 for black and 1 for white', () => {
    expect(relativeLuminance('#000000')).toBe(0);
    expect(relativeLuminance('#ffffff')).toBe(1);
  });

  it('weights the channels as defined by WCAG (0.2126 R, 0.7152 G, 0.0722 B)', () => {
    expect(relativeLuminance('#ff0000')).toBeCloseTo(0.2126, 4);
    expect(relativeLuminance('#00ff00')).toBeCloseTo(0.7152, 4);
    expect(relativeLuminance('#0000ff')).toBeCloseTo(0.0722, 4);
  });
});

describe('contrastRatio', () => {
  it('is 21 for black on white', () => {
    expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 5);
  });

  it('is 1 for identical colours', () => {
    expect(contrastRatio('#3b54d1', '#3b54d1')).toBe(1);
  });

  it('does not depend on the order of the colours', () => {
    expect(contrastRatio('#ffffff', '#5b5b63')).toBe(contrastRatio('#5b5b63', '#ffffff'));
  });

  it('puts #767676 on white just above 4.5:1 and #777777 just below', () => {
    // The well-known boundary for normal text at level AA.
    expect(contrastRatio('#767676', '#ffffff')).toBeCloseTo(4.54, 2);
    expect(contrastRatio('#777777', '#ffffff')).toBeCloseTo(4.48, 2);
  });

  it('accepts upper-case hex and three-digit shorthand', () => {
    expect(contrastRatio('#FFF', '#000')).toBeCloseTo(21, 5);
  });

  it('rejects values that are not opaque hex colours', () => {
    // Check the message, not just that something throws: an unimplemented
    // function also throws, which would make this test pass for the wrong reason.
    expect(() => contrastRatio('#ffffff80', '#000000')).toThrow(/opaque hex colour/);
    expect(() => contrastRatio('rgb(0 0 0)', '#ffffff')).toThrow(/opaque hex colour/);
    expect(() => contrastRatio('#gggggg', '#ffffff')).toThrow(/opaque hex colour/);
  });
});
