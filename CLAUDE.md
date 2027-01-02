# Instructions for AI assistants

This file guides AI coding assistants (Claude Code, Copilot and similar) working in this repository. It records conventions and boundaries; the reasons behind them are in `docs/adr/`.

## What this repository is

The single source of the design tokens for the sites on `oohoo.dev`. Tokens are written as JSON in the W3C Design Tokens (DTCG) format and built with Style Dictionary into:

- `tokens.css`, hosted at `https://tokens.oohoo.dev/vN/tokens.css` (one path per major version);
- the npm package `@markdnl/design-tokens` (CSS plus a typed TypeScript module).

Releases are fully automated after a merge to `main` (ADR 0001).

## Conventions

- **Language:** everything in this repository is English: code, comments, documentation, commit messages, branch names and pull request titles.
- **No emoji or icons** in code, documentation or commit messages.
- **Two token layers.** Primitive tokens hold raw values and are internal; they are never published. Semantic tokens reference primitives and form the public API.
- **Semantic names describe role or meaning, never colour or scale step.** `color.accent.default`, `color.text.muted` and `color.border.default` are fine; `color.blue-500` or `color.gray-100` as a semantic name is not. Primitives may use colour and step names.
- **CSS custom properties use the prefix `--oo-`**, for example `--oo-color-accent-default`.
- **Colour roles are fixed** (see the README): the accent is only for button fills, links use `color.link.*`. Every colour token needs a contrast pair in `config/contrast-pairs.json`, unless it is listed there as decorative; add to that list only with the maintainer's agreement.
- **Themes:** light and dark. The default follows `prefers-color-scheme`; `data-theme="light"` or `data-theme="dark"` on `<html>` overrides it.
- **Versioning follows semver** from 1.0.0: a changed value is a patch (`fix:`), a new token is a minor (`feat:`), a renamed or removed token is a major (`feat!:` or `BREAKING CHANGE`).
- **Pull request titles are conventional commits.** Pull requests are squash-merged and the title becomes the commit message that semantic-release reads. Individual commits on a branch may be informal.
- **Cross-platform:** the repository is developed on Windows and macOS. Write scripts in Node or TypeScript, not in Bash or PowerShell; build paths with `node:path` or `URL`; keep LF line endings (`.gitattributes`).
- **Node version:** see `.nvmrc`.
- **Tests:** Vitest.

## Boundaries

- Do not commit, push, create branches or open pull requests. The maintainer does this himself with GitHub Desktop. Suggest a commit message or pull request title instead.
- Do not rename or remove tokens, change contrast requirements or change the token structure without explicit instruction. These are design decisions.
- Contrast calculation, the version-to-path logic, the npm source and the release configuration are written test-first: the maintainer specifies the expected outcomes; an assistant may help implement them, but must not change the expected values to make tests pass.
- Do not subset, convert or edit the Red Hat font files: the SIL Open Font License reserves the name "Red Hat" for the unmodified fonts.
- Do not add dependencies without saying why, and do not approve install scripts (`allowScripts`) without review.
- Dependency findings and npm overrides follow portfolio ADR 0005: record every accepted advisory in `security/accepted-advisories.json` and every override in `security/overrides.json`, with a reason and a review date on the first day of a month. Never accept a finding in a runtime dependency.
- Do not rename `.github/workflows/release.yml`: npm's trusted publisher is tied to that file name.
- Do not edit accepted ADRs. A changed decision becomes a new ADR that supersedes the old one.

## Quality checks

Every pull request must pass: build, DTCG validation, WCAG AA contrast check for the configured colour pairs in both themes, unit tests with the output snapshot, the release configuration and package contents, accessibility tests (axe for WCAG 2.2 A and AA, and keyboard operation, also on the released page), the audit of runtime dependencies, the workflow lint and the pull request title check. Do not weaken or skip an accessibility rule to make a test pass; fix the page instead.
