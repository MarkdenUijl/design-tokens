# Security policy

## Reporting a vulnerability

Please do not open a public issue for a security problem. Report it privately through GitHub instead: on the repository page, choose **Security**, then **Report a vulnerability**. I aim to reply within a week and will keep you informed while I work on a fix.

## Supported versions

Only the latest release of each major version receives fixes. Older majors stay available on `tokens.oohoo.dev/vN/` as they are; a broken release is deprecated on npm, which makes its path fall back to the previous good version of the same major.

## How dependencies are handled

The published package has no runtime dependencies. Findings in the build and development dependencies are fixed or accepted with a reason and a review date in `security/accepted-advisories.json`, and CI fails when that list is out of date. See the "Security" section of the README and portfolio ADR 0005.
