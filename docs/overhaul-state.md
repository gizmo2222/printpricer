# Overhaul state

Shared ledger for the ten-session repo overhaul (`/overhaul`). Every session reads this first and writes it last.
Branch chain: each phase works on `overhaul/phase-N`, cut from the previous phase's branch (phase 1 from `main`).
Nothing is pushed or merged until phase 10 (`/land`).

| Phase | Name | Status | Branch |
|---|---|---|---|
| 1 | Map | done | overhaul/phase-1 |
| 2 | Bug hunt | done | overhaul/phase-2 |
| 3 | Tests | done | overhaul/phase-3 |
| 4 | Security | done | overhaul/phase-4 |
| 5 | Clean-up | done | overhaul/phase-5 |
| 6 | UI | done | overhaul/phase-6 |
| 7 | Simulation or game balance | skipped | (not applicable) |
| 8 | Research | done | overhaul/phase-8 |
| 9 | Wrap-up | done | overhaul/phase-9 |
| 10 | Land | todo | |

## Applicability (decided in phase 1)

- Phase 6 (front end): applies. The app is a browser UI (`printpricer/index.html`, `css/styles.css`, six tab panes, modals); serve it with `python -m http.server 8000 --directory .\printpricer`.
- Phase 7 (simulation or game): does not apply, skip. It is a pricing calculator with no simulation, game loop or balance to tune.
- Phase 8 (product with competitors): applies. It is a 3D print cost calculator and quoting tool with many comparable products (web calculators, slicer cost estimates, print-farm quoting tools).

## Phase notes

### Phase 1 — Map
- Created `CLAUDE.md` (what it is, run/test/deploy in PowerShell 5.1, conventions, doc map of every area with line ranges) and this ledger; map built by a 5-agent Sonnet workflow (core, layers, cloud, parser/tests, front end). No questions were needed.
- `npm test` green: 148 tests, 28 suites (Node 24). Rules suites (`npm run test:rules`, needs Java 21 + firebase-tools; `test:rules-api`, needs `$env:TOKEN`) were not run and are not part of `npm test`.
- For phase 2+: areas and symbols are in the CLAUDE.md doc map; untested modules are listed under Tests; known oddities spotted while mapping: `calc.js` `escapeText` duplicates `utils.escapeHtml`, help modal says "04 Defaults" (index.html 800) but Defaults is tab 05, `deploy.yml` uploads a hand-maintained file list (do not edit CI), every import carries `?v=36` and must be bumped together, `rules-tests/firestore-debug.log` is gitignored emulator output.

### Phase 2 — Bug hunt
- 5 finder workers over 7 areas, then one refuter per area. 41 findings: 37 confirmed, 4 refuted. 36 fixed, each with a regression test named after its finding id (most were also checked to fail on the old code). One was deferred (calc-filaments-5). `npm test`: 208 tests, 55 suites, all pass (was 148). Cache-bust bumped to `?v=37` everywhere. The refuted, deferred and out-of-scope items are in `docs/overhaul-findings.md`.
- Decisions made without asking: `seedGroupCollection(name, data, gid = state.groupId)` takes an explicit group id, and `createGroup` seeds before it sets `state.groupId`. Joining a group copies the five local collections to `printpricer:prejoin:*` keys first. New exports for tests: `handleFile` (main.js), `applyEntryToSheet`, `exportArchiveCsv` and `printQuote` (archive.js), `setEditingMode` and `loadProductIntoEstimate` (products.js), `splitHours` (utils.js), and `normalizeSpoolInput`, `normalizePrinterInput` and `activateIfNoneActive`. Two `.3mf` fixtures were added by `make-3mf.js`. `tests/helpers/env.js` gained `docHandlers(type)`.
- For phase 3: there is still no harness for `auth-ui.js` or the Firestore listeners in `firebase.js`. Those block calc-filaments-5 and the join-confirm test. The `parseGcode` window now also scans the 64 KB before a config-block marker. No new app files were added, so `deploy.yml` is unchanged.

### Phase 3 — Tests
- Coverage measured with Node's `--experimental-test-coverage`: lines went from 75.1% to 98.9% and branches from 73.5% to 90.0%. `npm test` now runs 613 tests in 133 suites: 612 pass and 1 is `todo`. A Sonnet workflow (8 writers, then 8 mutators) added ten test files, one or two per module. The mutation pass ran 193 mutants on scratch copies. 179 were killed at once and 33 survivors were killed after the tests were strengthened. 7 are left as equivalent or not applied (listed in the workflow results). Most of the 33 were found by the mutation pass itself.
- Harness change: `tests/helpers/env.js` element `addEventListener` now records handlers, with `fire(id, type, ev)`, `elHandlers` and `resetElListeners`. Handlers survive `resetApp`. Each test file runs in its own process (the Node default), so import-time wiring stays fresh per file. `firebase.sync.test.js` builds a fake `onSnapshot` registry inline, which is the listener harness phase 2 asked for. App code: calc-filaments-5 is fixed (`firebase.js` spools listener, `updateSpoolDatalist` exported from `filaments.js`). The cache-bust stays at `?v=37` because phase 2's bump is still unreleased. There are no new app files, so `deploy.yml` is unchanged.
- For phase 4+: the new bug archive-double-tap (dead `saveQuoteInFlight` guard) has a `todo` test, and the pushDiff falsy-rejection bug is minor. Both are in `docs/overhaul-findings.md`. Decisions made without asking: real bugs were recorded as `todo` tests instead of fixed, and the CLAUDE.md test count and test-notes line were updated now, while the full doc-map refresh waits for phase 9.

### Phase 4 — Security
- 6 finders, then a refuter per finding: 34 findings, 30 confirmed (about 22 distinct issues), 4 refuted. Fixed: stored XSS from group data in inventory, sheet and archive sinks; CSS and photo-URL injection (new `safeColor` and `safeImageSrc` in `utils.js`); 3MF ReDoS, component-DAG blow-up and zip-bomb caps; CSV formula injection; JSZip SRI; listener error callbacks and a 50-doc activity limit; hardened `firestore.rules`. Details in `docs/overhaul-findings.md`, "Phase 4 (security)". `npm test`: 662 tests, 144 suites, 661 pass, 1 todo. Rules emulator suite: 173 of 173 pass.
- Decisions made without asking: the helpers live in `utils.js`, and `ui.js` keeps a local swatch check so it still imports nothing. The cache-bust stays at `?v=37` (still unreleased) and no app files were added, so `deploy.yml` is unchanged. No CSP was added, because it risks the print popups and auth popup. CI hardening, the dev-only grpc audit and legacy 6-character join codes are logged for the owner. Regression tests were written against the fixed code; they were not all checked to fail by reverting.
- For phase 5 and landing: `firestore.rules` must be deployed by hand after this client is live (order in `docs/RULES-REVIEW.md`). `parser.js` now reads attributes through `attrOf` and `metadataValue`. `calc.js` `escapeText` still duplicates `escapeHtml`, which is a clean-up candidate. `archive-double-tap` is still a todo test.

### Phase 5 — Clean-up
- 6 Opus finders, then 6 Sonnet appliers run one at a time with the full suite after each; the diff was reviewed by hand. About 60 safe simplifications applied over 18 files (+174 / -259): unused imports and dead CSS gone, `escapeText` replaced by `escapeHtml`, helpers for repeated blocks (`resetGroupState`, `applyRemote`, `findProduct`, `localYm`, `filamentRow` and others). `npm test`: 662 tests, 661 pass, 1 todo, unchanged. List in `docs/overhaul-findings.md`, "Phase 5 (clean-up)".
- Decisions made without asking: exports used only by tests were kept; no files added or deleted, so `deploy.yml` is unchanged; cache-bust stays `?v=37` (still unreleased). Anything that changes behaviour (9 small bugs) or touches many sites (fee math, print-popup shell) was logged, not applied. The Firebase 10 to 13 and JSZip 3.10.2 upgrades are logged for the owner. The old `loadActivePrinterId` note was wrong and is corrected.
- For phase 6: html-1 (help modal says "04 Defaults"), css-7 (`tnum` off cancels tabular numbers), cloud-14 (modal shows "Live" after a listener error) and the four unused ids are UI items in the findings file. CLAUDE.md line ranges for `firebase.js`, `parser.js`, `calc.js` and `styles.css` have shifted; phase 9 refreshes the doc map.

### Phase 6 — UI
- Screenshots of every pane and modal at 375, 768 and 1280 px, empty and seeded (Playwright, gitignored in `.playwright-mcp/shots/`). 6 auditors found 84 issues and 80 were confirmed; 4 Sonnet workers fixed about 70 over 18 app files and 5 test files. The worst problems were a 595 px-wide phone tab bar, unlabelled inputs, modals that did not trap focus or close on Escape, faint text below 4.5:1 contrast, and cloud-14. All are fixed, and the re-screenshots show no sideways scroll and no console errors. `npm test`: 662 tests, 661 pass, 1 todo. List in `docs/overhaul-findings.md`, "Phase 6 (UI)".
- Decisions made without asking:
  - Copy: "Save as Product" wording everywhere, "Save defaults", and a "At least 8 characters" sign-up hint.
  - Empty rate fields get placeholders and count as 0, rather than falling back to the Defaults values.
  - Undo: Alt+Z, with the button reading "Undo (Alt+Z)".
  - `ui.js` and `help.js` still import nothing; `ui.js` now exports `trapFocus`, `focusFirstIn` and `friendlyError`.
  - No files were added, so `deploy.yml` is unchanged.
  - Cache-bust bumped to `?v=38`. CLAUDE.md still says 36, so phase 9 must refresh it.
- For phase 7+: phase 7 is skipped (not a simulation). Deferred UI items (inline styles, lazy SDK load, modulepreload, photo decode) are in the findings file. The CLAUDE.md line ranges for `index.html`, `styles.css`, `ui.js`, `auth-ui.js` and `firebase.js` have shifted again.

### Phase 7 — Simulation or game balance
- Skipped by the orchestrator, as phase 1 recorded: printpricer is a pricing calculator with no simulation, game loop or balance to tune.
- Marked on `overhaul/phase-6`; phase 8 cuts `overhaul/phase-8` from `overhaul/phase-6`.

### Phase 8 — Research
- Wrote `docs/research.md`: 6 Sonnet researchers (web calculators, slicers, seller tools, farm management, instant-quote platforms, filament inventory) logged 67 tool entries (about 61 distinct), then one writer and one fact-checker. 152 cited sources, all accessed 2026-11-08; the checker re-fetched 25 price and feature claims and fixed 4 (Prusa currency count, Stocksmith price, LayerMath tiers, Repetier-Server marked unverified). No app code changed. `npm test`: 662 tests, 661 pass, 1 todo.
- Ranked 18 features; top five: VAT/sales tax and currency symbol, quantity pricing with a break table, full JSON backup/restore plus spool CSV import, quote number/validity/terms/customer block on `printQuote`, spool shortage and material-mismatch warning. 13 items are listed as not worth building (printer control, upload portal, order sync, AI pricing, NFC and others), mostly because they need a server.
- Decisions made without asking: the workflow ran 8 agents; prices were taken from vendor pages on the day and are marked where unverified; features the app already has (field hints, margin-hiding quote, fees on the shipped total) were excluded. For phase 9: the summary's "top ten things to do next" can draw on section 4 of `docs/research.md`; most rows need a `firestore.rules` schema change (`keys().hasOnly`), and the doc notes which.

### Phase 9 — Wrap-up
- Refreshed `CLAUDE.md`: `?v=38` (81 refs, entry lines 14 and 820), the test counts (662 tests, 661 pass, 1 todo, about 5 s), the conventions added by phases 2-6, and every doc-map line range, including all 27 test files. Wrote `docs/overhaul-summary.md`: changes per phase, what was left, and the top ten next steps. Fixed the README cost list, which left out labour, BOM, shipping and fees. No app code changed. `npm test` passes.
- Decisions made without asking: no workflow was used. The doc map was rebuilt in this session from a symbol-index script over the source (scratchpad only, not committed), because the job was mechanical. The top ten mixes the highest-value logged fixes with research ranks 1-5.
- For phase 10 (`/land`): the branch chain ends at `overhaul/phase-9`, and nothing is pushed. `deploy.yml` is unchanged, since no files were added. After the client is live, `firestore.rules` must be deployed by hand (`docs/RULES-REVIEW.md` line 136). The owner decisions are listed in the summary under "Owner decisions".

