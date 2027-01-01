import { existsSync, readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import { buildAll } from '../build/run.ts';

// The built tokens.css declares the Red Hat fonts with @font-face. Every
// declaration must point to a file that is really there, next to tokens.css.
const DIST = new URL('../dist/', import.meta.url);
let css: string;

beforeAll(async () => {
  await buildAll();
  css = readFileSync(new URL('tokens.css', DIST), 'utf8');
});

const faces = () => [...css.matchAll(/@font-face\s*{([^}]*)}/g)].map((m) => m[1]!);

describe('fonts in tokens.css', () => {
  it('F2: declares Display, Text and Mono, each with font-display: swap', () => {
    const families = new Set(faces().map((face) => /font-family:\s*['"]([^'"]+)['"]/.exec(face)?.[1]));
    expect([...families].sort()).toEqual(['Red Hat Display', 'Red Hat Mono', 'Red Hat Text']);
    for (const face of faces()) expect(face).toMatch(/font-display:\s*swap/);
  });

  it('F2b: points every @font-face at a font file that exists in dist/fonts', () => {
    const urls = faces().flatMap((face) => [...face.matchAll(/url\(['"]?([^'")]+)['"]?\)/g)].map((m) => m[1]!));
    expect(urls.length).toBeGreaterThan(0);
    for (const url of urls) {
      expect(url).toMatch(/^fonts\/[\w-]+\.woff2$/);
      expect(existsSync(new URL(url, DIST)), url).toBe(true);
    }
  });
});
