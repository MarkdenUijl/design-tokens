import type { ResolvedToken, Theme } from './tokens.ts';

/** Colour tokens differ per theme; all other tokens are shared. */
export function isThemed(token: ResolvedToken): boolean {
  return token.path.startsWith('color.');
}

function declarations(tokens: ResolvedToken[], indent: string): string {
  return tokens.map((t) => `${indent}--${t.name}: ${t.value};`).join('\n');
}

/**
 * Builds tokens.css. The light theme is the default; dark applies when the
 * system prefers dark, unless `data-theme="light"` overrides it, or when
 * `data-theme="dark"` is set explicitly.
 */
export function toCss(byTheme: Record<Theme, ResolvedToken[]>, banner: string): string {
  const shared = byTheme.light.filter((t) => !isThemed(t));
  const light = byTheme.light.filter(isThemed);
  const dark = byTheme.dark.filter(isThemed);

  return `/* ${banner} */

:root {
  color-scheme: light;
${declarations(shared, '  ')}
${declarations(light, '  ')}
}

@media (prefers-color-scheme: dark) {
  :root:not([data-theme="light"]) {
    color-scheme: dark;
${declarations(dark, '    ')}
  }
}

:root[data-theme="dark"] {
  color-scheme: dark;
${declarations(dark, '  ')}
}
`;
}

type Tree = { [key: string]: Tree | string | number };

function toTree(tokens: ResolvedToken[]): Tree {
  const root: Tree = {};
  for (const token of tokens) {
    const keys = token.path.split('.');
    let node = root;
    for (const key of keys.slice(0, -1)) {
      node = (node[key] ??= {}) as Tree;
    }
    node[keys.at(-1)!] = token.value;
  }
  return root;
}

/** Shape of the JS module: shared scales at the top level, colours per theme. */
export function toModuleData(byTheme: Record<Theme, ResolvedToken[]>): Tree {
  const shared = toTree(byTheme.light.filter((t) => !isThemed(t)));
  return {
    ...shared,
    light: toTree(byTheme.light.filter(isThemed)),
    dark: toTree(byTheme.dark.filter(isThemed)),
  };
}

export function toJs(data: Tree, banner: string): string {
  return `// ${banner}\nexport const tokens = ${JSON.stringify(data, null, 2)};\n`;
}

function toTypeLiteral(node: Tree | string | number, indent: string): string {
  if (typeof node !== 'object') return JSON.stringify(node);
  const inner = indent + '  ';
  const lines = Object.entries(node).map(
    ([key, value]) => `${inner}readonly ${JSON.stringify(key)}: ${toTypeLiteral(value, inner)};`,
  );
  return `{\n${lines.join('\n')}\n${indent}}`;
}

export function toDts(data: Tree, banner: string): string {
  return `// ${banner}\nexport declare const tokens: ${toTypeLiteral(data, '')};\n`;
}
