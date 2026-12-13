// Small helpers to read the generated CSS in tests. They rely on the fixed
// layout that build/format.ts produces, not on a general CSS parser.

/** Returns the declarations inside the first block that opens with `selector {`. */
export function block(css: string, selector: string): string {
  const start = css.indexOf(`${selector} {`);
  if (start === -1) throw new Error(`No block for selector ${selector}`);
  const open = css.indexOf('{', start);
  const close = css.indexOf('}', open);
  return css.slice(open + 1, close);
}

/** Parses `--name: value;` declarations into a map of name to value. */
export function declarations(body: string): Map<string, string> {
  const result = new Map<string, string>();
  for (const match of body.matchAll(/--([\w-]+):\s*([^;]+);/g)) {
    result.set(match[1]!, match[2]!.trim());
  }
  return result;
}

/** Counts how often a custom property is declared anywhere in the CSS. */
export function occurrences(css: string, name: string): number {
  return css.split(`--${name}:`).length - 1;
}
