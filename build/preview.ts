import type { ContrastResult } from './contrast-pairs.ts';
import type { ReleaseInfo } from './site.ts';
import type { ResolvedToken, Theme } from './tokens.ts';

export interface PreviewInput {
  template: string;
  byTheme: Record<Theme, ResolvedToken[]>;
  contrast: ContrastResult[];
  version: string;
  /** Stylesheet of a local build. A released page uses release.tokensHref instead. */
  tokensHref: string;
  /** Extra markup before </body>, used by the local dev server for live reload. */
  bodyEnd?: string;
  /** Release details for the hosted site; absent for a local build. */
  release?: ReleaseInfo;
}

export function escapeHtml(text: string): string {
  return text.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

function byGroup(tokens: ResolvedToken[], prefix: string): ResolvedToken[] {
  return tokens.filter((t) => t.path.startsWith(prefix));
}

function colorSection(theme: Theme, tokens: ResolvedToken[]): string {
  const rows = byGroup(tokens, 'color.')
    .map(
      (t) => `        <tr>
          <td><span class="swatch" style="background: ${escapeHtml(String(t.value))}"></span></td>
          <td><code>--${escapeHtml(t.name)}</code></td>
          <td><code>${escapeHtml(String(t.value))}</code></td>
          <td>${t.reference ? `<code>${escapeHtml(t.reference)}</code>` : ''}</td>
        </tr>`,
    )
    .join('\n');
  // tabindex="0": the table can be wider than the card, and a scrollable
  // region must be reachable with the keyboard (WCAG 2.1.1, axe rule
  // scrollable-region-focusable).
  return `    <section class="card" tabindex="0" aria-labelledby="colors-${theme}">
      <h3 id="colors-${theme}">${theme === 'light' ? 'Light' : 'Dark'} theme</h3>
      <table>
        <thead><tr><th scope="col"><span class="visually-hidden">Swatch</span></th><th scope="col">Custom property</th><th scope="col">Value</th><th scope="col">Primitive</th></tr></thead>
        <tbody>
${rows}
        </tbody>
      </table>
    </section>`;
}

function contrastTable(results: ContrastResult[]): string {
  const rows = results
    .map(
      (r) => `        <tr class="${r.passes ? 'pass' : 'fail'}">
          <td>${r.theme}</td>
          <td><code>${escapeHtml(r.foreground)}</code></td>
          <td><code>${escapeHtml(r.background)}</code></td>
          <td>${r.ratio.toFixed(2)}:1</td>
          <td>${r.minimum}:1</td>
          <td>${r.passes ? 'Pass' : 'Fail'}</td>
        </tr>`,
    )
    .join('\n');
  return `      <table>
        <thead><tr><th scope="col">Theme</th><th scope="col">Foreground</th><th scope="col">Background</th><th scope="col">Ratio</th><th scope="col">Minimum</th><th scope="col">Result</th></tr></thead>
        <tbody>
${rows}
        </tbody>
      </table>`;
}

function scaleList(tokens: ResolvedToken[], render: (t: ResolvedToken) => string): string {
  return tokens
    .map(
      (t) => `        <li>
          <code>--${escapeHtml(t.name)}: ${escapeHtml(String(t.value))}</code>
          ${render(t)}
        </li>`,
    )
    .join('\n');
}

/**
 * Describes which version the page shows. Locally the package version is the
 * placeholder 0.0.0-development; semantic-release sets the real version when it
 * releases, so the hosted page shows the released version.
 */
export function versionLabel(version: string): string {
  return version.includes('development')
    ? 'Local development build, not a released version. Values come from the tokens.css built from your working copy.'
    : `Version ${version}. Every value on this page comes from the published tokens.css.`;
}

/** Release date, release notes and available majors; empty for a local build. */
export function releaseDetails(release: ReleaseInfo | undefined): string {
  if (!release) return '';
  const majors = release.majors
    .map(
      (m) =>
        `        <li><a href="${escapeHtml(m.path)}"><code>${escapeHtml(m.path)}</code></a>: ${escapeHtml(m.version)} (${m.current ? 'current' : 'frozen'})</li>`,
    )
    .join('\n');
  // At the end of the page, so the Tab order of the examples stays the same.
  return `    <h2 id="versions">Versions</h2>
    <p>Released on <time datetime="${escapeHtml(release.date)}">${escapeHtml(release.date)}</time>. <a href="${escapeHtml(release.notesUrl)}">Release notes for ${escapeHtml(release.version)}</a>.</p>
    <ul>
${majors}
    </ul>`;
}

export function renderPreview(input: PreviewInput): string {
  const shared = input.byTheme.light;
  const failures = input.contrast.filter((r) => !r.passes).length;
  const replacements: Record<string, string> = {
    // One source of truth: the release decides which stylesheet it belongs to.
    tokensHref: escapeHtml(input.release?.tokensHref ?? input.tokensHref),
    versionLabel: escapeHtml(versionLabel(input.release?.version ?? input.version)),
    releaseDetails: releaseDetails(input.release),
    colorSections: (Object.keys(input.byTheme) as Theme[])
      .map((theme) => colorSection(theme, input.byTheme[theme]))
      .join('\n'),
    contrastSummary:
      failures === 0
        ? 'All configured pairs meet their minimum in both themes.'
        : `${failures} pair(s) do not meet their minimum.`,
    contrastTable: contrastTable(input.contrast),
    typeScale: scaleList(
      byGroup(shared, 'font.size.'),
      (t) => `<span class="sample" style="font-size: var(--${escapeHtml(t.name)})">The quick brown fox</span>`,
    ),
    spaceScale: scaleList(
      byGroup(shared, 'space.'),
      (t) => `<span class="bar" style="width: var(--${escapeHtml(t.name)})"></span>`,
    ),
    radiusScale: scaleList(
      byGroup(shared, 'radius.'),
      (t) => `<span class="box" style="border-radius: var(--${escapeHtml(t.name)})"></span>`,
    ),
    bodyEnd: input.bodyEnd ?? '',
  };
  return input.template.replace(/\{\{(\w+)\}\}/g, (_, key: string) => {
    if (!(key in replacements)) throw new Error(`Unknown placeholder {{${key}}} in preview template`);
    return replacements[key]!;
  });
}
