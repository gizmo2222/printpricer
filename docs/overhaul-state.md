# Overhaul state

Shared ledger for the ten-session repo overhaul (`/overhaul`). Every session reads this first and writes it last.
Branch chain: each phase works on `overhaul/phase-N`, cut from the previous phase's branch (phase 1 from `main`).
Nothing is pushed or merged until phase 10 (`/land`).

| Phase | Name | Status | Branch |
|---|---|---|---|
| 1 | Map | done | overhaul/phase-1 |
| 2 | Bug hunt | done | overhaul/phase-2 |
| 3 | Tests | todo | |
| 4 | Security | todo | |
| 5 | Clean-up | todo | |
| 6 | UI | todo | |
| 7 | Simulation or game balance | todo | |
| 8 | Research | todo | |
| 9 | Wrap-up | todo | |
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
