import StyleDictionary from 'style-dictionary';

export type Theme = 'light' | 'dark';

export const THEMES: readonly Theme[] = ['light', 'dark'];

/** A published token after references are resolved and CSS transforms are applied. */
export interface ResolvedToken {
  /** Dot path without prefix, for example `color.bg.default`. */
  path: string;
  /** CSS custom property name without the leading dashes, for example `oo-color-bg-default`. */
  name: string;
  value: string | number;
  /** The primitive this token refers to, for example `primitive.color.gray.0`, if any. */
  reference?: string;
}

const SHARED_SOURCES = [
  'tokens/primitive/**/*.json',
  'tokens/semantic/typography.json',
  'tokens/semantic/spacing.json',
  'tokens/semantic/radius.json',
  'tokens/semantic/glow.json',
  'tokens/semantic/shape.json',
];

/**
 * Resolves all published (non-primitive) tokens for one theme.
 * Primitives are used for reference resolution only and are filtered out.
 */
export async function loadTheme(theme: Theme): Promise<ResolvedToken[]> {
  const sd = new StyleDictionary({
    usesDtcg: true,
    log: { verbosity: 'silent', warnings: 'error' },
    source: [...SHARED_SOURCES, `tokens/semantic/color.${theme}.json`],
    platforms: {
      css: { transformGroup: 'css', prefix: 'oo' },
    },
  });
  const { allTokens } = await sd.getPlatformTokens('css');

  // DTCG requires every token to have a type, set on the token or inherited from a group.
  const untyped = allTokens.filter((token) => !token.$type).map((token) => token.path.join('.'));
  if (untyped.length > 0) {
    throw new Error(`Tokens without a $type (${theme} theme): ${untyped.join(', ')}`);
  }

  return allTokens
    .filter((token) => token.path[0] !== 'primitive')
    .map((token) => {
      const original = token.original.$value;
      const match = typeof original === 'string' ? /^\{(.+)\}$/.exec(original) : null;
      return {
        path: token.path.join('.'),
        name: token.name,
        value: token.$value as string | number,
        ...(match ? { reference: match[1] } : {}),
      };
    });
}
