# Contributing to NetWatch

Thanks for helping. Bug reports, new services, translations and fixes are all welcome, in English or Spanish.

## Ways to help

- **Report a bug** with the [bug report form](https://github.com/Xasve/netwatch/issues/new?template=bug_report.yml). Say which browser you used and what you saw.
- **Suggest a service** with the [service form](https://github.com/Xasve/netwatch/issues/new?template=add_service.yml), or add it yourself: the [README](README.md#adding-a-service) shows how.
- **Fix something.** For a larger change, open an issue first so we can agree on the approach before you spend time on it.

## Setup

You need Node.js 22.13 or later.

```sh
git clone https://github.com/Xasve/netwatch.git
cd netwatch
npm install
npm run dev
```

The page runs at <http://localhost:8080>. There is no build step: edit a file and reload.

The browser console lists failed requests, such as a 403 or a 405, from the sites NetWatch probes. That is expected: a probe only asks whether the site answers, and any answer means it is up.

## Before you open a pull request

Run the same checks as CI:

```sh
npm test
npm run lint
npm run format:check
npm run test:coverage
```

`npm run format` fixes formatting. Coverage must stay at 90% of lines and 85% of branches in `src/`, not counting `src/main.js`, which needs a browser.

## How the code is organised

- **No build step and no runtime dependencies.** Browsers load the files in `src/` as they are, as JavaScript modules. Please open an issue before adding a dependency.
- **Logic stays testable.** `src/core/` and `src/lib/` hold pure functions with tests in `test/`. `src/ui/` turns data into markup, and `src/main.js` does the fetching, the DOM work and the events. A new rule or calculation goes in `core/` or `lib/`, with a test.
- **Provider text is escaped.** Status pages are outside our control, so markup is built with the `html` tagged template from `src/lib/html.js`, which escapes every value. Use `raw()` only for markup you wrote yourself.
- **Every visible string is translated.** Add a key to both the English and the Spanish dictionary in `src/i18n/messages.js` and read it with `t()`. Copy is in sentence case and uses no em or en dashes; `test/i18n.test.js` checks that both dictionaries match.
- **Colour means status.** Green is operational, amber degraded, red an outage, blue maintenance and grey not verified. Apart from the focus ring, nothing else is coloured. Every colour, font and size comes from a token in `styles/tokens.css`, defined for the dark theme in `:root` and for the light theme in `[data-theme='light']`.

## Pull requests

- Keep a pull request to one change, and say what it changes and why.
- For a visible change, add a screenshot in both themes and check the page at 375 px wide.
- If you change something the README describes, update `README.md` and `README.es.md`.
- Commit messages follow [Conventional Commits](https://www.conventionalcommits.org/): `feat:`, `fix:`, `docs:`, `style:`, `test:`, `chore:`.

By contributing, you agree that your work is released under the [MIT License](LICENSE) and that you follow the [code of conduct](CODE_OF_CONDUCT.md).
