# Overhaul state

Shared ledger for the ten-session repo overhaul (`/overhaul`). Every session reads this first and writes it last.
Branch chain: each phase works on `overhaul/phase-N`, cut from the previous phase's branch (phase 1 from `main`).
Nothing is pushed or merged until phase 10 (`/land`).

| Phase | Name | Status | Branch |
|---|---|---|---|
| 1 | Map | done | overhaul/phase-1 |
| 2 | Bug hunt | todo | |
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
