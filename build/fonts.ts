// The Red Hat fonts (SIL Open Font License, Reserved Font Name "Red Hat").
// The variable, upright files come unmodified from the @fontsource-variable
// packages (the Google Fonts builds, split into Latin, Latin Extended and extra
// symbols). The OFL does not allow changing them under the same name, so they
// are copied as they are and only the @font-face rules are written here.
import { copyFile, mkdir, readFile, rm } from 'node:fs/promises';

const ROOT = new URL('../', import.meta.url);
const FAMILIES = [
  { name: 'Red Hat Display', package: 'red-hat-display' },
  { name: 'Red Hat Text', package: 'red-hat-text' },
  { name: 'Red Hat Mono', package: 'red-hat-mono' },
];

interface Face {
  family: string;
  file: string;
  weight: string;
  unicodeRange: string;
  source: URL;
}

/** Reads the upright @font-face rules of every family from its font package. */
async function loadFaces(): Promise<Face[]> {
  const faces: Face[] = [];
  for (const family of FAMILIES) {
    const dir = new URL(`node_modules/@fontsource-variable/${family.package}/`, ROOT);
    const css = await readFile(new URL('index.css', dir), 'utf8');
    for (const [, body] of css.matchAll(/@font-face\s*{([^}]*)}/g)) {
      if (!/font-style:\s*normal/.test(body!)) continue;
      const file = /url\(\.\/files\/([\w-]+\.woff2)\)/.exec(body!)?.[1];
      const weight = /font-weight:\s*([^;]+);/.exec(body!)?.[1];
      const unicodeRange = /unicode-range:\s*([^;]+);/.exec(body!)?.[1];
      if (!file || !weight || !unicodeRange) throw new Error(`Unexpected @font-face in ${family.package}: ${body}`);
      faces.push({ family: family.name, file, weight, unicodeRange, source: new URL(`files/${file}`, dir) });
    }
  }
  return faces;
}

/**
 * Copies the font files and the licence into each target directory (as
 * <target>/fonts/) and returns the @font-face rules, which refer to them
 * relative to tokens.css.
 */
export async function buildFonts(targets: URL[]): Promise<string> {
  const faces = await loadFaces();
  for (const target of targets) {
    const fonts = new URL('fonts/', target);
    // Start empty, so a font that is no longer used cannot linger in the package.
    await rm(fonts, { recursive: true, force: true });
    await mkdir(fonts, { recursive: true });
    for (const face of faces) await copyFile(face.source, new URL(face.file, fonts));
    await copyFile(new URL(`node_modules/@fontsource-variable/${FAMILIES[0]!.package}/LICENSE`, ROOT), new URL('OFL.txt', fonts));
  }
  const notice = '/* Red Hat Display, Text and Mono: SIL Open Font License 1.1, see fonts/OFL.txt. */';
  const rules = faces.map(
    (face) => `@font-face {
  font-family: '${face.family}';
  font-style: normal;
  font-weight: ${face.weight};
  font-display: swap;
  src: url('fonts/${face.file}') format('woff2');
  unicode-range: ${face.unicodeRange};
}`,
  );
  return [notice, ...rules].join('\n');
}
