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

## Versioning

The package follows semantic versioning, and each major version has its own hosted path (`/v1/`, `/v2/`, ...). Older paths stay available and unchanged.

| Change | Version |
|---|---|
| A token value changes | Patch |
| A token is added | Minor |
| A token is renamed or removed | Major, served under a new path |

Releases are automated: merging a pull request into `main` publishes to npm and deploys the hosted files. See [ADR 0001](docs/adr/0001-release-and-deployment-automation.md).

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

- `a11y/preview.a11y.ts` runs in a real browser (Playwright) against the built preview page: an axe scan for WCAG 2.2 A and AA in the light theme, the dark theme, a manually chosen dark theme and at phone width (every violation fails), plus keyboard tests for Tab order, visible focus, the theme choice (arrow keys and Space) and Enter and Space on the examples. Run them with `npm run test:a11y`; the first time, install the browser with `npx playwright install chromium`.

When a pull request changes token values or the output, the snapshot test fails and shows the difference. If the change is intended, run `npm run test:update-snapshots` and commit the updated snapshots, so the change is visible and reviewed in the pull request.

Pull request titles must be [conventional commits](https://www.conventionalcommits.org/) (`fix:`, `feat:`, `feat!:` ...), because the squashed title decides the next version.

## Security

The published package has no runtime dependencies: it contains only generated CSS and a JavaScript module. CI runs `npm audit --omit=dev --audit-level=moderate` on every pull request, so a vulnerable runtime dependency would block the merge.

`npm audit` without `--omit=dev` currently reports moderate findings in `glob`, which Style Dictionary bundles. They affect the build tooling only, run on our own fixed file patterns, and never reach the published package. They are accepted on purpose; do not run `npm audit fix --force`, which downgrades Style Dictionary. The finding is revisited when Style Dictionary ships a fixed version.

## AI assistance

This repository is developed with AI assistance. [`CLAUDE.md`](CLAUDE.md) records the conventions and boundaries that AI tools work within, and each ADR has a "Role of AI" section describing what was proposed by AI and what was decided by me.

## License

[MIT](LICENSE)
