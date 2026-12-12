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
npm test               # unit tests
npm run build          # dist/ (package) and dist/site/ (preview page)
npm run check:contrast # WCAG contrast check for config/contrast-pairs.json
npm run typecheck
```

Pull request titles must be [conventional commits](https://www.conventionalcommits.org/) (`fix:`, `feat:`, `feat!:` ...), because the squashed title decides the next version.

## AI assistance

This repository is developed with AI assistance. [`CLAUDE.md`](CLAUDE.md) records the conventions and boundaries that AI tools work within, and each ADR has a "Role of AI" section describing what was proposed by AI and what was decided by me.

## License

[MIT](LICENSE)
