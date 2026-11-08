# Overhaul summary

The overhaul was a nine-phase quality pass over Print Pricer on the branch chain `overhaul/phase-1` to
`overhaul/phase-9`, cut from `main`, with each phase run in its own session. Phase 10 (`/land`) merges and
releases it. Nothing has been pushed yet. Across phases 1-8 the diff from `main` is 58 files, +9309 / -725.
Most of the added lines are tests and docs.

The ledger is `docs/overhaul-state.md`. Every finding (fixed, refuted, deferred, logged) is in
`docs/overhaul-findings.md`. The feature research is in `docs/research.md`.

## What changed, per phase

| Phase | Result |
|---|---|
| 1 Map | Wrote `CLAUDE.md` (run, test and deploy in PowerShell, conventions, doc map with line ranges) and the state ledger. Recorded that phases 6 and 8 apply and phase 7 does not. Tests: 148. |
| 2 Bug hunt | 41 findings. 37 confirmed, 36 fixed with a regression test each, 4 refuted. Examples: group seeding race, local data now backed up before a join, gcode config-block window. Cache-bust went to `?v=37`. Tests: 208. |
| 3 Tests | Line coverage went from 75% to 99% and branch coverage from 74% to 90%. Ten new test files, plus a fake `onSnapshot` harness for `firebase.js` and element-handler recording in the fake DOM. A mutation pass ran 193 mutants, and 33 survivors were killed by stronger tests. calc-filaments-5 fixed. Tests: 613. |
| 4 Security | 34 findings, 30 confirmed, all fixed. Closed stored XSS from group data, CSS and photo-URL injection (`safeColor`, `safeImageSrc`), 3MF ReDoS, component blow-up and zip bombs, and CSV formula injection. Added JSZip SRI, listener error callbacks and a 50-doc activity limit. Hardened `firestore.rules`, and its emulator suite passes 173 of 173. Tests: 662. |
| 5 Clean-up | About 60 safe simplifications over 18 files (+174 / -259): dead imports and CSS removed, `escapeText` merged into `escapeHtml`, and shared helpers added (`resetGroupState`, `applyRemote`, `findProduct`, `localYm`, `filamentRow`). Behaviour changes and wide refactors were logged, not applied. |
| 6 UI | Screenshotted every pane and modal at 375, 768 and 1280 px. 80 issues confirmed and about 70 fixed. The phone tab bar no longer overflows, inputs are labelled, modals trap focus and close on Escape, text contrast meets 4.5:1, and the sync indicator shows listener errors. Undo is now Alt+Z. Cache-bust went to `?v=38`. |
| 7 Simulation | Skipped. It is a calculator, with no simulation or game. |
| 8 Research | `docs/research.md`: about 61 comparable tools, 152 cited sources, and 18 features ranked by value and effort. 13 ideas were rejected because they need a server or are out of scope. |
| 9 Wrap-up | Refreshed the `CLAUDE.md` doc map against the current code (`?v=38`, new helpers, all 27 test files). Fixed the README cost list, which left out labour, BOM, shipping and fees. Wrote this summary. |

At the end, `npm test` runs 662 tests in 144 suites: 661 pass, 1 is todo, none fail, in about 5 s.

## What was left

**Known bugs, logged but not fixed** (details in `docs/overhaul-findings.md`):
- archive-double-tap: the `saveQuoteInFlight` guard in `archive.js` is dead, so a fast double tap can archive twice. It is the one `todo` test.
- core-15 / products-8: `computeProductBreakdown` reads inputs with `num()` where `recalc` uses `pos()`, so a negative stored value prices differently on the spec sheet than on the Estimate sheet.
- products-9: the products CSV date is UTC, while the archive CSV date is local time. products-10: the photo count includes photos that `safeImageSrc` rejects.
- cloud-13: `withGen` is checked before the rAF debounce, so a stale snapshot can still render after a group switch. cloud-15: `leaveGroup` logs activity before the batch commits, so a failed leave still logs.
- parser-12: strategy 4 runs even when an earlier strategy found weights, and one header comment format is missed. parser-13: the `labels` map is a plain `{}`, so a key like `constructor` reads the prototype.
- pushDiff: a push rejected with a falsy reason gets no toast (minor; real Firestore errors are always `Error` objects).

**Refactors left** (risky or touch many sites):
- `computeFees` reuse across calc and products (core-4 / products-5).
- One shell for the three print popups (products-6 / 7).

**Deferred UI items:**
- Inline styles in `index.html` (html-2).
- The Firebase SDK uses a top-level await that delays first paint (perf-1). Related: no modulepreload, and photos are decoded on the main thread.
- layout-6: on short panes the bottom corner marks sit halfway up the screen. hierarchy-1: in edit mode two filled buttons sit side by side.

**Owner decisions (not code):**
- Deploy `firestore.rules` by hand after this client is live, in the order given in `docs/RULES-REVIEW.md` line 136. The old client was not checked against the new rules: a legacy non-hex colour or a non-data-URL product `photo` would now be rejected.
- CI hardening for `deploy.yml` (ci-deploy-hardening-1): pin `actions/checkout` to a SHA, add `permissions: contents: read`, and consider key-based SFTP. It was logged, because the overhaul does not touch CI.
- Legacy 6-character join codes stay valid until they are rotated (joincode-legacy-1).
- Dependency upgrades: Firebase 10.13.0 to 13.x (dep-1), and JSZip 3.10.2 with a new SRI hash (dep-2). The 5 `npm audit` advisories in `@grpc/grpc-js` are in the dev-only `rules-tests` harness, which is never deployed.
- No CSP was added, because it could break the print and auth popups.
- Out of scope: Bambu `paint_color` mapping, and an "estimated" flag on geometry-based results.

## Top ten next steps

Ranked by value for the effort. Effort is S (small) or M (medium). "Rules" means the step needs a
`firestore.rules` schema change, deployed before the client.

1. **Fix archive-double-tap** (S). Make the guard work and turn the todo test into a real one. It is the only known data bug.
2. **Deploy the hardened `firestore.rules`** (S, owner). Deploy after phase 10 puts the client live. Until then the security fixes are only half live.
3. **One cost pipeline** (M). Make `computeProductBreakdown` reuse `recalc`'s maths and `computeFees` (core-15, products-8, core-4), so catalog and sheet prices cannot drift apart.
4. **VAT or sales tax, plus a currency symbol** (S, rules). This is research rank 1 and the most-requested gap against competitors.
5. **JSON backup and restore, plus spool CSV import** (S, no rules change). Research rank 3. It also protects users who stay local-only.
6. **Quote number, validity, terms and a customer block on `printQuote`** (S, rules for settings). Research rank 4. It makes the printed quote something you can send.
7. **Spool shortage and material-mismatch warning on the Estimate sheet** (S, no rules change). Research rank 5. It reuses data the app already has.
8. **Quantity pricing with a break table** (M, rules). Research rank 2. It is bigger, so it comes after the S items.
9. **Firebase SDK 13 upgrade, with a lazy SDK load** (M). This covers dep-1 and perf-1: local-only users stop paying for the SDK at start-up. Re-run both rules suites afterwards.
10. **Small-bugs batch** (S). Fix cloud-13, cloud-15, parser-12, parser-13, products-9 and products-10 together, each with a regression test.

The other research features (profit per hour, depreciation helper, monthly overhead, price rounding and
rush fee, Etsy offsite ads, archive dashboard, maintenance reminders) are listed in `docs/research.md`
section 4.
