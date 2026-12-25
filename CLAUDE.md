# Print Pricer

Browser app for pricing 3D prints. Drop a sliced `.gcode` or `.3mf` file (or type the numbers), and it works
out filament, electricity, wear, labour, packaging, shipping, marketplace fees and margin, then shows a
costed quote. It also keeps a spool inventory with run-out forecasts, a printer list, a product catalog of
saved estimates, and an archive of quotes. Everything lives in `localStorage`; optional Firebase sign-in
syncs the shared data to a group (Firestore) via a join code. Live at <https://metacrystal.com/printpricer/>.

Plain ES modules, no build step, no bundler, no framework. The deployable app is the `printpricer/` folder
only. Tests run under Node's built-in runner against a tiny fake DOM.

## Layout

| Path | What it is |
|---|---|
| `printpricer/index.html` | Single page: title block, six tab panes, modals, toast, picker overlay |
| `printpricer/css/styles.css` | Whole stylesheet (drafting-paper theme, tokens in `:root`) |
| `printpricer/js/*.js` | App modules (17 files), entry point `main.js` |
| `firestore.rules` | Firestore security rules for the cloud sync |
| `firebase.json` | Points at the rules file; emulator on 127.0.0.1:8085 |
| `tests/` | Node tests, fake-browser setup, stubs, fixtures |
| `tools/` | Scripts (`bump-cachebust.ps1`), indexed in `tools/README.md` |
| `rules-tests/` | Emulator suite for `firestore.rules` (own `package.json`) |
| `docs/RULES-REVIEW.md` | Security review of the rules, nine findings, deploy order |
| `docs/overhaul-state.md` | Ledger for the multi-session overhaul |
| `docs/overhaul-findings.md` | Every overhaul finding: fixed, refuted, deferred, logged for the owner |
| `docs/overhaul-summary.md` | What the overhaul changed per phase, what is left, top ten next steps |
| `docs/research.md` | Competitor research and the ranked feature list (section 4) |
| `.impeccable.md` | Design brief (aesthetic, palette, fonts, anti-references) |
| `.github/workflows/deploy.yml` | SFTP upload of `printpricer/` to the live site on push to `main` |
| `README.md` | User-facing docs: cost formula, slicer parsing table, Firebase setup |

## Run, test, deploy (Windows PowerShell 5.1)

There is nothing to build. Serve the `printpricer` folder statically and open it:

```powershell
python -m http.server 8000 --directory .\printpricer
```

Then browse to `http://localhost:8000/`. Opening `index.html` from disk does not work (ES modules).

Unit tests (Node 24, no install needed):

```powershell
npm test
```

One file:

```powershell
node --import ./tests/setup.js --test tests/parser.test.js
```

Expected: 1184 tests, 247 suites, all pass, in about 5 s.
`tests/setup.js` is preloaded via `--import`: it maps Firebase CDN imports to `tests/stubs/firebase.js`,
strips the `?v=N` cache-bust from app imports so every test shares one module instance, installs a stub
`JSZip`, and loads `tests/helpers/env.js` (fake `document`, `localStorage`, `requestAnimationFrame`).

Firestore rules suite (needs Java 21 and `firebase-tools` on PATH; first run `npm --prefix rules-tests install`):

```powershell
npm run test:rules
```

Rules against Google's Rules test API (needs a bearer token in `$env:TOKEN` and network):

```powershell
npm run test:rules-api
```

Neither rules suite is part of `npm test`. `rules-tests/firestore-debug.log` is gitignored emulator output.

Deploy is automatic: a push to `main` runs `deploy.yml`, which uploads an explicit per-file list of
`printpricer/` over SFTP. A new JS or CSS file must be added to that list or it 404s in production. Do not
change the workflow, secrets or `known_hosts` as part of routine work. `firestore.rules` is not deployed by
CI: deploy it by hand, after the matching client is live (order in `docs/RULES-REVIEW.md` line 136).

## Conventions

- Cache-bust: every relative import in `js/*.js` and both entry references in `index.html` (`styles.css?v=83`
  line 21, `main.js?v=83` line 1012) carry `?v=83` (111 references, 17 of them the B26 `modulepreload` links in the `index.html` head). Bump the number everywhere at once when JS
  or CSS changes; mismatched queries load a module twice with separate state. `help.js`, `state.js`, `ui.js`,
  `utils.js` import nothing, so they have no `?v=` of their own. Keep it that way (`ui.js` has its own swatch
  check rather than importing `safeColor`). Bump with `tools/bump-cachebust.ps1`.
- `state.js` holds singletons (`settings`, `state`, `filaments`, `addons`) that are mutated in place and never
  reassigned. Update `settings` with `Object.assign`.
- `storage.js` savers write `localStorage` first (`writeAll`: all of a change or nothing), then push a per-document diff to Firestore
  only when `isInCloudMode()` and not `state.isApplyingRemote`. Failed pushes are tracked per id and shown by
  the sync indicator (`state.syncError`).
- Modules talk through document events `photo:render` and `bom:render` (dispatched after a loader replaces
  `addons.photos` or `addons.bom`).
- DOM ids are the contract between `index.html` and the modules; the test fake DOM creates any id lazily,
  so a typo reads blank instead of failing. Tab buttons use `data-pane=X` and show `#pane-X`.
- Anything from group data that reaches HTML goes through `escapeHtml`; colours through `safeColor`, image
  sources through `safeImageSrc` (all `utils.js`). CSV cells are formula-escaped in `toCsv`.
- Modals and the picker trap focus (`trapFocus`, `focusFirstIn` in `ui.js`), close on Escape, and return
  focus to the opener. User-facing errors go through `friendlyError`.
- Archive entry ids are `Date.now()` values; `forecastSpoolDays` relies on that.
- Printable sheets (`printSpecSheet`, `printProductCatalog`, `printQuote`) open `window.open` popups with
  inline HTML; keep `<\/script>` escaped inside them.
- Firebase config in `state.js` is the public web config, not a secret; `CLOUD_ENABLED` is true when its
  `apiKey` is set, and `fb` in `firebase.js` is `null` otherwise (or when the SDK fails to load,
  `cloudLoadFailed`).
- `firestore.rules` schemas use `keys().hasOnly`: a new field on a spool, printer, product, archive entry or
  settings doc needs a rules change, deployed before any client writes it.
- Design: no dark mode, no gradients, cream paper and blueprint blue, Big Shoulders Display and IBM Plex
  (see `.impeccable.md`).
- Commit messages: a subject line and at most three body lines.

## Doc map

The map is `docs\DOC-MAP.md`: files, key symbols and line ranges. Search it for a symbol or heading, then read that range.

Sections: Core: `printpricer/js/`; Layers: `printpricer/js/`; Cloud; Parser; Tests: `tests/`; Front end.
