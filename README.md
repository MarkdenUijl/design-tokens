# design-tokens

Design tokens for the sites on [oohoo.dev](https://oohoo.dev): one source, published as hosted CSS and as an npm package.

Tokens are written as JSON in the [W3C Design Tokens (DTCG)](https://www.designtokens.org/) format and built with [Style Dictionary](https://styledictionary.com/). Every colour pair that carries text or marks a UI boundary is checked against WCAG 2.2 AA in both themes before a change can be merged.

## Using the tokens

**CSS (default).** Load the hosted file for the major version you depend on:

```html
<link rel="stylesheet" href="https://tokens.oohoo.dev/v1/tokens.css">
```

```css
body {
  background: var(--oo-color-bg-default);
  color: var(--oo-color-text-default);
  font-family: var(--oo-font-family-sans);
}
```

**npm.** For token values in code, or to bundle the CSS at build time:

```sh
npm install @markdnl/design-tokens
```

```ts
import { tokens } from '@markdnl/design-tokens';
import '@markdnl/design-tokens/tokens.css';

ctx.fillStyle = tokens.light.color.accent.default;
```

### Themes

The light theme is the default. The dark theme applies when the system prefers dark. Set `data-theme="light"` or `data-theme="dark"` on `<html>` to override the system preference.

## Token structure

- **Primitive tokens** (`tokens/primitive/`) hold raw values such as colour scales. They are internal and never published.
- **Semantic tokens** (`tokens/semantic/`) refer to primitives and form the public API. Their names describe a role (`color.accent.default`, `color.text.muted`), never a colour or scale step, so a colour can change without renaming anything.

All custom properties use the prefix `--oo-`.

### Fonts

`tokens.css` declares Red Hat Display (headings), Red Hat Text (body) and Red Hat Mono (code, labels and data) with `@font-face`; `--oo-font-family-display`, `--oo-font-family-sans` and `--oo-font-family-mono` use them, with system fonts as fallback. The variable font files sit next to `tokens.css` in `fonts/`, on `tokens.oohoo.dev/vN/fonts/` and in the npm package (`dist/fonts/`); a browser only downloads the ones a page uses. When you import the CSS from npm, your bundler must copy the font files (Vite and Astro do this automatically).

The fonts are licensed under the SIL Open Font License 1.1 with the Reserved Font Name "Red Hat" (`fonts/OFL.txt`). They are the unmodified Google Fonts builds from the `@fontsource-variable` packages: do not subset or edit them, because a modified font may not keep its name.

### Shape

`--oo-shape-cut-sm`, `-md` and `-lg` (10, 14 and 22 px) are the size of the cut-off top-left and bottom-right corners of tiles and buttons, and `--oo-shape-edge-width` (5 px) is the width of the accent edge on the left. `clip-path` also clips a focus outline and a `box-shadow`, so on a cut-off element put the focus outline on a wrapping element and draw its glow with `filter: drop-shadow(...)`.

### Colour roles

| Token | Use it for |
|---|---|
| `color.bg.default`, `color.bg.surface` | Page background; raised areas such as cards |
| `color.text.default`, `color.text.muted` | Body text and headings; secondary text |
| `color.text.signal` | Small highlighted text: labels, status words, timestamps |
| `color.link.default`, `color.link.hover` | Links in text |
| `color.accent.default` | The fill of primary actions such as buttons, with `color.text.on-accent` on top. Never for text or links |
| `color.glow.rest`, `color.glow.hover` with `glow.blur.rest`, `glow.blur.hover` | A glow on elements that must stand out, and a stronger glow on hover: `box-shadow: 0 0 var(--oo-glow-blur-rest) var(--oo-color-glow-rest)`. Buttons keep their colour on hover |
| `color.edge.default` | Accent edges, progress bars and markers |
| `color.border.default` | Borders of interactive components such as inputs |
| `color.border.subtle` | Decorative lines only, such as card outlines and dividers |
| `color.focus.ring` | Keyboard focus indicators |
| `color.glow.focus` | A glow around the focus ring, added to it and never instead of it |

Every role except the decorative `color.border.subtle` and the glow colours is checked against WCAG 2.2 AA in both themes (4.5:1 for text, 3:1 for borders, edges and focus), and a test fails if a new colour token has no contrast check. Set `accent-color: var(--oo-color-accent-default)` on inputs so that native controls such as radio buttons follow the accent instead of the browser's own colour.

### Upgrading from 1.x

Version 2 uses the Neon Terminal palette in the dark theme and the Horizon palette in the light theme, and splits the accent into roles. The accent is now only the fill of buttons: use `--oo-color-link-default` and `--oo-color-link-hover` for links, because the light accent does not have enough contrast as text. `--oo-color-accent-hover` is removed: hover is shown with a stronger glow (`--oo-color-glow-hover`, `--oo-glow-blur-hover`). New: `--oo-color-text-signal`, `--oo-color-edge-default`, `--oo-color-border-subtle`, the glow colours and the glow blur sizes. Version 1 stays available at `/v1/tokens.css`.

## Versioning

The package follows semantic versioning, and each major version has its own hosted path (`/v1/`, `/v2/`, ...). Older paths stay available and unchanged.

| Change | Version |
|---|---|
| A token value changes | Patch |
| A token is added | Minor |
| A token is renamed or removed | Major, served under a new path |

Breaking changes are marked with `!` in the pull request title (`feat!: rename accent token`).

### Which version a path serves

Each `/vN/tokens.css` serves the latest stable version of that major that is not deprecated. Pre-releases and versions below 1.0.0 are never served.

Deprecating a version on npm is the emergency brake: after the next deploy, its path falls back to the previous good version of the same major. If every version of a major is deprecated, that major's path is removed and returns 404. It never falls back to another major, because that would silently hand a breaking change to its users.

| Path | Cached for |
|---|---|
| Current major | 5 minutes |
| Older majors | 1 day (not `immutable`: the emergency brake can still change them) |
| Preview page | 5 minutes |

Every `tokens.css` is served with `Access-Control-Allow-Origin: *`, so other sites can also read it with JavaScript or load it with `crossorigin` (for example with Subresource Integrity).

## Releases

Releases are automated ([ADR 0001](docs/adr/0001-release-and-deployment-automation.md)). Pull requests are squash-merged with the pull request title as the commit message. After every merge into `main`, `.github/workflows/release.yml`:

1. runs [semantic-release](https://semantic-release.gitbook.io/), which reads the title, decides the next version, tags it, writes the GitHub release and publishes to npm with [trusted publishing](https://docs.npmjs.com/trusted-publishers) (no npm token, with provenance);
2. only when a version was released: assembles the site (the new version from the build of the same commit, older majors from their published npm packages) and deploys it to `tokens.oohoo.dev`.

`build:`, `ci:`, `docs:`, `test:` and `chore:` titles do not release anything.

If the deploy fails after npm has published, re-run the failed workflow: it recognises the release from its tag and deploys it again. On a re-run the version must already be on npm; if publishing itself failed, the deploy stops instead of serving a version that was never published.

## Development

Requires the Node.js version in `.nvmrc` (`nvm use`).

```sh
npm install
npm run dev            # preview on http://localhost:4321, rebuilds on every change
npm run dev:lan        # same, but also reachable from other devices on your network
npm test               # unit tests and output snapshots
npm run test:a11y      # accessibility tests in a real browser (builds first)
npm run build          # dist/ (package) and dist/site/ (preview page)
npm run check:contrast # WCAG contrast check for config/contrast-pairs.json
npm run typecheck
```

`npm run dev` only listens on `localhost`, so nothing else on the network can reach it. `npm run dev:lan` deliberately listens on all network interfaces and prints the address to open on a phone or tablet, which is useful to check the tokens on a real device. Only use it on a network you trust; avoid it on public wifi.

### Tests

- `test/contrast.test.ts` checks the WCAG contrast calculation against known reference values.
- `test/format.test.ts` checks the rules of the CSS and JS output with small, fixed example tokens, so these tests do not change when token values change.
- `test/output.test.ts` checks the real build: no primitives in the output, the `--oo-` prefix, identical colour names in both themes, the shape of the JS module, and CSS and JS agreeing on every value. It also compares `tokens.css` and `index.d.ts` with stored snapshots in `test/__snapshots__/`.

- `test/versions.test.ts`, `test/site.test.ts` and `test/npm-source.test.ts` check which versions the site serves, the cache headers, reading the npm registry and recognising a release from its git tag.
- `test/release-config.test.ts` runs the semantic-release commit analyzer with this repository's configuration on example pull request titles, so the version rules above are tested.
- `test/package.test.ts` checks that the npm package contains exactly the public files, and is built before every publish.

- `a11y/preview.a11y.ts` runs in a real browser (Playwright) against the built preview page: an axe scan for WCAG 2.2 A and AA in the light theme, the dark theme, a manually chosen dark theme and at phone width (every violation fails), plus keyboard tests for Tab order, visible focus, the theme choice (arrow keys and Space) and Enter and Space on the examples. `a11y/release.a11y.ts` does the same for the released page, using a site assembled from fake versions (`npm run build:fixture`). Run them with `npm run test:a11y`; the first time, install the browser with `npx playwright install chromium`.

When a pull request changes token values or the output, the snapshot test fails and shows the difference. If the change is intended, run `npm run test:update-snapshots` and commit the updated snapshots, so the change is visible and reviewed in the pull request.

Pull request titles must be [conventional commits](https://www.conventionalcommits.org/) (`fix:`, `feat:`, `feat!:` ...), because the squashed title decides the next version.

## Security

This repository follows the dependency security policy in portfolio ADR 0005. To report a vulnerability, see [SECURITY.md](SECURITY.md).

**Published package.** The package has no runtime dependencies: it contains only generated CSS, a JavaScript module and the fonts. CI runs `npm audit --omit=dev` on every pull request, so any known vulnerability in a runtime dependency, of any severity, blocks the merge. Releases are published from GitHub Actions with trusted publishing and provenance, publishing tokens are disallowed on npm, and `npm audit signatures` checks the signatures of the installed dependencies before every release.

**Build tooling.** Every `npm audit` finding in the build and development dependencies is either fixed or accepted in [`security/accepted-advisories.json`](security/accepted-advisories.json), with a reason and a review date. `npm run check:audit` (also in CI) fails on a finding that is not listed, on a listed advisory that no longer occurs and on a review date that has come. Review dates are always the first day of a month: on that day the Dependency review workflow opens one issue that collects everything due.

**Overrides.** When a vulnerable transitive dependency can be fixed by forcing a newer version (npm `overrides` in `package.json`), the override is recorded in [`security/overrides.json`](security/overrides.json) with the package that asks for the old version and the range it asked for. The same check fails when an override is not recorded, when that package starts asking for another range (time to see whether the override is still needed), when it no longer depends on the package, and on the review date. Currently `ws` is overridden to `^8.23.4`, because `miniflare` pins 8.23.1. Most accepted findings are in the copy of npm that semantic-release bundles; they cannot be updated from this repository. Do not run `npm audit fix --force`: it would downgrade semantic-release by several majors.

**Install scripts.** Only dependencies listed in `allowScripts` in `package.json` may run install scripts: `esbuild` (used by Vitest) and `workerd` (used by Wrangler). Review any new entry before approving it with `npm install-scripts approve <package>`.

**Updates.** Dependabot opens security updates as soon as they are available, and once a month one grouped pull request for the npm dependencies and one for the GitHub Actions. They go through the same checks and review as any other pull request.

## AI assistance

This repository is developed with AI assistance. [`CLAUDE.md`](CLAUDE.md) records the conventions and boundaries that AI tools work within, and each ADR has a "Role of AI" section describing what was proposed by AI and what was decided by me.

## License

[MIT](LICENSE)
