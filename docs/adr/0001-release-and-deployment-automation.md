# ADR 0001: Release and deployment automation

- **Status:** Accepted
- **Date:** 2026-12-12
- **Decider:** Mark

## Context

portfolio ADR 0002 decided that this repository builds one token source into two outputs: a hosted `tokens.css` under a major-version path on `tokens.oohoo.dev`, and the npm package `@markdnl/design-tokens`. It also set the principle that after a merge to `main`, building, versioning, publishing and deploying happen automatically, so that merging is the only manual step. This ADR decides how.

The scope of this repository originally asked for 0.x versions while the tokens are unstable, with one path per 0.x minor (`/v0.1/`, `/v0.2/`). While writing this ADR I dropped that requirement (see Decision).

Decision drivers:

- **Merging is the only manual step** (portfolio ADR 0002).
- **Old paths stay available and frozen.** A hosting deployment replaces the whole site, so a path that is not rebuilt disappears.
- **The hosted CSS and the npm package must not contradict each other.** What is served under a path must be a version that was actually published.
- **Quality checks run before the merge**, because a merge goes live.
- **No long-lived secrets** where an alternative exists, and no workarounds that fight the tools.
- Works with GitHub Desktop on Windows and macOS, and with Cloudflare as the host.

## Considered options

### Release tool

#### Option 1: release-please

Reads conventional commits and maintains a release pull request; merging it creates the release.

- **Pro:** supports 0.x versions directly with two settings.
- **Pro:** the release moment is a conscious choice; several changes can be bundled.
- **Con:** two merges per release, which breaks the "merging is the only manual step" principle.
- **Con:** release pull requests opened with the default workflow token do not trigger the required checks, so an extra GitHub App or fine-grained token is needed.

#### Option 2: Changesets

Each pull request adds a file that states the bump and a changelog line.

- **Pro:** the bump is an explicit choice per change.
- **Con:** an extra file in every pull request; no link to conventional commits, which I want to use across all repositories.

#### Option 3: semantic-release, starting at 1.0.0 (chosen)

Reads conventional commits on every push to `main` and, if there is a releasable change, determines the version, writes the release notes, creates the tag and GitHub Release and publishes to npm.

- **Pro:** fully automatic: the merge of a pull request is the release, exactly as portfolio ADR 0002 intends.
- **Pro:** the most widely used tool of its kind; supports npm trusted publishing since version 25.
- **Pro:** no release pull request, so no extra token.
- **Con:** deliberately does not support 0.x versions; the first release is 1.0.0.
- **Con:** every merge with a `feat:` or `fix:` becomes its own release; bundling means combining changes in one pull request.

### Starting version

#### Option A: 0.x with workarounds for semantic-release

A fake `v0.0.0` tag and custom commit types keep semantic-release below 1.0.0.

- **Con:** fights the tool; fragile and confusing for anyone reading the history.

#### Option B: Start at 1.0.0 and follow normal semver (chosen)

- **Pro:** standard semver rules from day one, identical to portfolio ADR 0002: patch for a changed value, minor for a new token, major for a rename or removal.
- **Pro:** the frozen-path mechanism (`/v1/` stays when `/v2/` arrives) is the same from the first breaking change onwards, with no special 0.x case.
- **Con:** while the portfolio design is still settling, breaking changes create new majors, so version numbers may climb quickly (`/v2/`, `/v3/`).

### Hosting

#### Option I: Cloudflare Pages

- **Pro:** mature Git integration with a preview per pull request.
- **Con:** Cloudflare now recommends Workers for new projects; new features land there first.

#### Option II: Cloudflare Workers with static assets, deployed from GitHub Actions (chosen)

- **Pro:** the direction Cloudflare has taken; supports `_headers` and preview URLs.
- **Pro:** deploying from GitHub Actions lets the deployment run after the release and know the version, which a Git-triggered build cannot.
- **Con:** previews per pull request need some configuration, and a Cloudflare API token must be stored as a GitHub secret.

### Keeping frozen paths

#### Option i: Commit frozen builds to `releases/`

- **Con:** generated files in Git, and an extra manual step for every breaking change.

#### Option ii: Rebuild old majors from their Git tags on every deployment

- **Con:** old versions must keep building with today's tooling; slower and more fragile.

#### Option iii: Fetch every major from npm on every deployment (chosen)

The deployment lists all published stable versions, takes the latest version of every major and serves its `tokens.css` under `/vN/`.

- **Pro:** npm versions are immutable, so a frozen path can never change by accident.
- **Pro:** the hosted CSS is by construction identical to a published package, also for the current major.
- **Pro:** no generated files in Git and no old toolchains.
- **Con:** a deployment depends on the npm registry being reachable, and a just-published version can take a moment to become visible.

### npm authentication

#### Option a: Granular access token stored as a GitHub secret

- **Con:** a long-lived secret that can leak and has to be rotated.

#### Option b: Trusted publishing with staged publishing

- **Pro:** every release needs my approval with 2FA before it becomes public.
- **Con:** a manual step per release, and the hosted CSS cannot be deployed until I approve.

#### Option c: Trusted publishing with direct publish (chosen)

GitHub Actions authenticates to npm through OIDC; no npm token is stored. Provenance is generated automatically for a public repository and package.

- **Pro:** no secret, signed provenance, fully automatic.
- **Con:** the package must exist before trusted publishing can be configured, so a first placeholder version is published by hand.
- **Con:** a new trusted publisher configuration must be used for a successful publish within two days, or it expires. This applies once: after the first successful publish the configuration is validated and no longer expires.

## Decision

| Aspect | Decision |
|---|---|
| Release tool | semantic-release, run by GitHub Actions on every push to `main`. |
| Versioning | Normal semver from 1.0.0, following portfolio ADR 0002: `fix:` gives a patch (changed value), `feat:` a minor (new token), a breaking change (`!` or `BREAKING CHANGE`) a major (rename or removal). No 0.x phase. |
| Commit convention | Pull requests are squash-merged and the pull request title becomes the commit message; a check validates that the title is a conventional commit. Individual commits from GitHub Desktop may be informal. |
| On every pull request | Build, DTCG validation, WCAG contrast check, unit tests, title check, and a preview of the site on a preview URL. All required before merging into `main`. |
| On a merge to `main` | semantic-release determines the version, creates the tag, release notes and GitHub Release, and publishes to npm with trusted publishing. If a release was made, the site is deployed. |
| Deployment | GitHub Actions deploys a Cloudflare Worker with static assets (`wrangler`) to `tokens.oohoo.dev`, only after a release, so nothing unreleased is ever served. |
| Content of a deployment | The preview page from the released commit, plus for every major the `tokens.css` of its latest stable npm version, under `/vN/`. Pre-release versions are ignored. |
| Caching | Generated `_headers`: the current major a short cache (about five minutes), older majors a long cache, all token files with `Access-Control-Allow-Origin: *`. |
| First publication | I publish a placeholder pre-release (for example `0.0.0-bootstrap` under a separate dist-tag) by hand with 2FA, configure the trusted publisher, and merge the first real change within two days, so that the pipeline publishes 1.0.0 and validates the configuration. The placeholder is then deprecated. |

## Consequences

**Positive**

- Merging a pull request is the only manual step for a release, as intended in portfolio ADR 0002.
- One set of versioning rules from day one; the frozen-path behaviour is tested with the first breaking change.
- A hosted path can only ever contain a published, immutable version; frozen paths cannot drift.
- No npm secret in GitHub, and every package version carries provenance.

**Negative / trade-offs**

- Version numbers may climb quickly during the portfolio design phase. Breaking changes that belong together should go into one pull request.
- Every releasable merge is a separate release; there is no release pull request to bundle changes.
- Deployments depend on npm and on a Cloudflare API token stored as a GitHub secret.
- The site, including the preview page, only changes on a release; a fix to the preview page alone needs a `fix:` pull request.
- The scope's earlier decision on 0.x paths (`/v0.N/`) is replaced.

**Follow-up**

- Store the Cloudflare API token as a repository secret; no npm token is needed.
- Configure branch protection on `main`: pull requests only, squash merge only, required checks.
- Check at setup how Worker preview URLs per pull request are configured.
- Write the version-to-path logic test-first, including pre-releases and several majors.
- Test the scenarios from the definition of done, including a breaking change that creates `/v2/` and freezes `/v1/`.
- The commit convention, squash merge and semantic-release setup will likely apply to other TypeScript repositories too.

## Role of AI

- Claude checked the current state of the tools before proposing options. It found that semantic-release deliberately does not support 0.x versions and recommended release-please, which does, to keep the 0.x requirement from the scope.
- I rejected that recommendation. I consider 0.x mainly a signal, not a strong enough reason to accept two merges per release and an extra token, and I do not want workarounds to force semantic-release into 0.x. I chose semantic-release and dropped the 0.x requirement: the package starts at 1.0.0. Claude then pointed out that this matches the "merging is the only manual step" principle of portfolio ADR 0002 better than release-please did.
- Claude recommended Workers static assets deployed from GitHub Actions. I adopted it because it is the direction Cloudflare has taken.
- Fetching every major from npm on each deployment was Claude's proposal; the scope had only considered committing frozen builds or rebuilding from tags. I adopted it.
- Claude recommended trusted publishing with direct publish. I was concerned that the two-day expiry would mean publishing every two days, in which case I would have preferred staged publishing with 2FA. Claude checked npm's documentation: the expiry only applies until the first successful publish. On that basis I chose direct publish, and decided to follow the manual first publication immediately with a pipeline release.
- Claude added the squash-merge rule with a checked pull request title, so that I can keep writing informal commits in GitHub Desktop while semantic-release still gets conventional commits.
