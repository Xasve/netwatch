# Changelog

Notable changes to NetWatch. The site deploys from `main`, so each entry describes what reached the live page.

## 2.0.0 (2026-12-07)

A rewrite for the public launch.

### Added

- A world map of Cloudflare's data centers, coloured by status, that dims what a filter or search leaves out.
- A jump palette (Ctrl+K or ⌘K) and single-key shortcuts (`/`, `1`, `2`, `3`) that can be turned off.
- Spanish, alongside English, and a light theme, alongside dark, both following the system until the visitor chooses.
- Shareable views: the status filter and the search are kept in the URL.
- A search that ignores accents, taps that pick the nearest data center on a phone, and support for Windows contrast themes.
- Unit tests with `node:test`, ESLint, Prettier and CI on Node 22 and 24.
- A contributing guide, a code of conduct, a security policy and issue forms.

### Changed

- The single `index.html` became plain JavaScript modules in `src/`, with no build step and no runtime dependencies.
- A new design, Console, in a graphite and a paper colourway, where colour only ever means status.
- Services without a status API now show "Reachable" and count as not verified, and a failed check shows "Unknown". Before, both looked operational.
- Cloudflare's regions start closed, with a count of their problems.
- The README is in English, with a Spanish version.

### Removed

- The Cloudflare Worker proxy. Statuspage's APIs allow browsers to call them directly.
