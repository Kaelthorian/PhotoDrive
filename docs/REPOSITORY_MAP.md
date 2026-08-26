# Repository map

## Root

- `AGENTS.md`: development rules, architecture summary, and validation workflow.
- `README.md`: product overview and shortest setup path.
- `package.json`: dependency-free JavaScript checks and unit tests.
- `scripts/check.mjs`: syntax validation for browser modules and Google Apps Script source.
- `.github/workflows/pages.yml`: publishes only the static `web/` directory to GitHub Pages.

## `web/`

- `index.html`: accessible mobile capture interface and upload iframe.
- `styles.css`: responsive visual system, camera layout, queue, and status UI.
- `config.js`: public deployment configuration. It must never contain Google credentials.
- `app.js`: camera lifecycle, capture/compression, sequential queue, iframe transport, retries, and UI state.
- `photo-utils.js`: pure validation, sizing, filename, and origin helpers shared with tests.
- `manifest.webmanifest`: installable web-app metadata.
- `sw.js`: app-shell cache. It deliberately fetches `config.js` from the network to avoid stale deployment settings.

## `apps-script/`

- `Code.gs`: public upload endpoint, validation, short-lived idempotency, and Drive write boundary.
- `appsscript.json`: Apps Script V8 runtime configuration.

## `test/`

- `photo-utils.test.js`: unit coverage for image sizing, data parsing, public configuration, trusted response origins, and filenames.

## `docs/`

- `ARCHITECTURE.md`: system boundaries and end-to-end data flow.
- `DEVELOPMENT.md`: local setup and deployment procedures.
- `TESTING.md`: automated and manual verification matrix.
- `CODE_AUDIT.md`: known limitations and technical debt.
