# NetWatch

**Is it down, or is it just you?** NetWatch puts Cloudflare's status, a live map of its data centers and the status of 28 games and web services on one page. It is a static site with no backend, and it never calls a service operational unless that service's own status API says so.

Try it at **[xasve.github.io/netwatch](https://xasve.github.io/netwatch)**. ¿Prefieres español? [Lee el README en español](README.es.md).

[![CI](https://github.com/Xasve/netwatch/actions/workflows/ci.yml/badge.svg)](https://github.com/Xasve/netwatch/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue)](LICENSE)
![No build step](https://img.shields.io/badge/build%20step-none-555)
![Runtime dependencies: 0](https://img.shields.io/badge/runtime%20dependencies-0-555)

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshot-dark.png">
  <source media="(prefers-color-scheme: light)" srcset="docs/screenshot-light.png">
  <img src="docs/screenshot-dark.png" width="1280" alt="NetWatch on the Cloudflare tab: the overall status with counts per level, the active incident and scheduled maintenance, then a world map of data centers coloured by status beside the list of regions.">
</picture>

## What it does

- **Cloudflare in detail.** The overall status, active incidents and scheduled maintenance, then every component grouped by region. Filter by status or search by city or airport code. The filter and the search live in the URL, so a view can be shared: `?status=degraded&q=paris`.
- **A live map.** More than 300 Cloudflare data centers, each drawn in its current status. Hover or tap one for details. When you filter or search, the map dims everything that does not match.
- **Games and web services.** 28 services in two tabs: Epic Games, PlayStation Network, Steam, GitHub, Discord, ChatGPT, Claude, Netflix, AWS and more.
- **Honest about what it knows.** Only a real status API can mark a service "Operational". For a service without one, NetWatch checks that the site answers and shows "Reachable", which it counts as not verified.
- **Quick to use.** Ctrl+K (or ⌘K) jumps to any service or data center. It reads in English or Spanish, light or dark, follows your system and remembers your choice.
- **Nothing to run.** Plain HTML, CSS and JavaScript modules: no framework, no build step, no runtime dependencies, no backend and no analytics. It refreshes every 2 minutes.

## Quick start

You need [Node.js](https://nodejs.org) 22.13 or later, for the dev server and the tests. The page itself is static.

```sh
git clone https://github.com/Xasve/netwatch.git
cd netwatch
npm run dev
```

Open <http://localhost:8080>. The dev server uses only Node's standard library, so `npm install` is not needed to run the page. Set `PORT` to use another port.

Opening `index.html` straight from disk does not work, because browsers block JavaScript modules on `file://`. Any static file server does, for example `python -m http.server 8080`.

## Keyboard shortcuts

| Key           | Action                                                 |
| ------------- | ------------------------------------------------------ |
| Ctrl+K or ⌘K  | Open the jump palette: type a service or a data center |
| `/`           | Search Cloudflare components                           |
| `1`, `2`, `3` | Switch to Cloudflare, Games or Web services            |
| Esc           | Close the palette or the map tooltip                   |
| ↑ ↓ and Enter | In the palette, choose a result and jump to it         |

The single-key shortcuts never fire while you type in a field, and you can turn them off from the palette.

## How status is determined

NetWatch asks each service's public status API when there is one. Cloudflare and five other services use [Statuspage](https://www.atlassian.com/software/statuspage), which answers browsers directly. The other services have no public status API, so NetWatch sends a probe: a request that can only tell whether the site answered at all.

| Status          | When                                                                             | Counted as   |
| --------------- | -------------------------------------------------------------------------------- | ------------ |
| **Operational** | The status API reports no problems                                               | Operational  |
| **Degraded**    | The status API reports a minor problem, degraded performance or a partial outage | Degraded     |
| **Outage**      | The status API reports a major or critical problem                               | Outage       |
| **Maintenance** | The status API reports maintenance                                               | Maintenance  |
| **Reachable**   | A probe got an answer. The site is up, but nothing says it works                 | Not verified |
| **Unknown**     | The status API or the probe failed, timed out or answered something unusable     | Not verified |

A request that takes longer than 8 seconds counts as failed. Every card links to the service's official status page, or to its website when it has none, so you can check the source.

## Adding a service

Services live in [`src/services.js`](src/services.js). Add an entry to `GAMES` or `WEB_SERVICES`.

If the service has a Statuspage status page, open `https://<its status page>/api/v2/status.json`. If that returns JSON with a `status.indicator`, use the `statuspage` kind:

```js
{
  id: 'discord',
  name: 'Discord',
  category: 'Communication',
  kind: 'statuspage',
  api: 'https://discordstatus.com/api/v2/status.json',
  link: 'https://discordstatus.com',
},
```

Otherwise use a `probe`. NetWatch then shows "Reachable" at best:

```js
{
  id: 'steam',
  name: 'Steam',
  category: 'Gaming',
  kind: 'probe',
  probeUrl: 'https://steamcommunity.com',
  link: 'https://steamstatus.org',
},
```

`link` is where the card sends people. If it is the service's homepage rather than a status page, add `linkLabel: 'link.officialSite'`.

Then run `npm install` once and `npm test`. The registry test checks every entry: each has a unique id, URLs are HTTPS, and a `statuspage` API ends in `/api/v2/status.json`. A new category, named in English, also needs a `category.<Name>` label in both dictionaries in [`src/i18n/messages.js`](src/i18n/messages.js), and its name in the category list in [`test/services.test.js`](test/services.test.js).

## Running the checks

```sh
npm install
npm test               # unit tests with node:test
npm run lint           # ESLint
npm run format:check   # Prettier
npm run test:coverage  # the tests again, failing under 90% line or 85% branch coverage
```

CI runs lint, the format check and the coverage run on Node 22 and 24 for every push and pull request.

## Project structure

```text
index.html            the page
styles/               tokens.css (colour, type, spacing), base.css, app.css
src/
  main.js             wires the page: fetching, rendering and events
  config.js           refresh interval, request timeout, Cloudflare URLs
  services.js         the games and web services registry
  core/               the status model, Statuspage parsing, service checks, map maths
  ui/                 the views: Cloudflare, services, map, palette, tabs, theme
  i18n/               the English and Spanish dictionaries
  lib/                small helpers: safe HTML, HTTP with timeouts, preferences, refresh
  data/               generated map data
scripts/              the dev server and the map data builder
test/                 node:test suites and a recorded Cloudflare summary
```

## Deploying

NetWatch is a folder of static files, so any static host works. There is nothing to build.

For GitHub Pages, push the repository and choose **Settings → Pages → Deploy from a branch → `main` / `(root)`**. The empty `.nojekyll` file tells Pages to serve the files as they are, without Jekyll.

No proxy or Worker is needed. The Statuspage APIs send `Access-Control-Allow-Origin: *`, so the browser calls them directly.

When Cloudflare opens new data centers, run `npm run build:map`. It downloads Natural Earth's land shapes, the OurAirports list and Cloudflare's summary, and rewrites the files in `src/data/`. Data centers it cannot place still appear in the list, and the map says how many it left out.

## Privacy

The page has no cookies and no analytics. The visitor's browser calls the status APIs and probed sites directly, and loads two fonts from Google Fonts. Three choices are kept in `localStorage`: the theme, the language and whether single-key shortcuts are on.

## Contributing

Issues and pull requests are welcome. [CONTRIBUTING.md](CONTRIBUTING.md) explains the setup and the checks, and the [issue forms](https://github.com/Xasve/netwatch/issues/new/choose) cover bugs and service requests. Everyone taking part follows the [code of conduct](CODE_OF_CONDUCT.md). Report security problems privately, as [SECURITY.md](SECURITY.md) describes.

## License and credits

NetWatch is released under the [MIT License](LICENSE).

- Status data comes from each provider's public status page. NetWatch is not affiliated with Cloudflare or any service it shows, and their names belong to their owners.
- Land shapes from [Natural Earth](https://www.naturalearthdata.com/) and data center coordinates from [OurAirports](https://ourairports.com/data/), both in the public domain.
- Set in [Host Grotesk](https://fonts.google.com/specimen/Host+Grotesk) and [Atkinson Hyperlegible Mono](https://fonts.google.com/specimen/Atkinson+Hyperlegible+Mono), under the SIL Open Font License.
- Designed with [Hallmark](https://github.com/nutlope/hallmark).
