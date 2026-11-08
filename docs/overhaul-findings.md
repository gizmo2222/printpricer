# Overhaul findings

Phase 2 (bug hunt) ran five finder workers over the areas in the CLAUDE.md doc map, then one refuter worker per area.
The refuter tried to disprove every finding.
Confirmed findings were fixed on `overhaul/phase-2`, each with a regression test named after its id.
This file lists what was not fixed: refuted findings, confirmed findings left partly done or deferred, and notes outside the bug-hunt scope.

## Fixed in phase 2 (for reference)

| Area | Ids | Tests |
|---|---|---|
| main, ui, utils | main-ui-utils-1 to 6 | `tests/utils.test.js`, `tests/ui.test.js`, `tests/main.test.js` |
| calc, filaments | calc-filaments-1, 3, 4 | `tests/calc.test.js`, `tests/filaments.test.js` |
| spools, printers | spools-printers-1 to 5 | `tests/spools.test.js`, `tests/printers.test.js` |
| products | products-1 to 5 (P1-P5) | `tests/products.test.js`, `tests/archive.test.js`, `tests/main.test.js` |
| archive | archive-1 to 7 (A1-A8) | `tests/archive.test.js` |
| storage, cloud | cloud-1 to 4 (S1-S5) | `tests/storage.test.js`, `tests/firebase.test.js` |
| parser | parser-1 to 6 | `tests/parser.test.js`, `tests/main.test.js` |

## Refuted (not fixed)

- **calc-filaments-2.** The claim was that a filament row's $/kg stays at the default it had when the row was created, so a later change to the default never reaches it. The refuter found this is by design: the row input is rendered with its own value, and the stored row value is what the user sees and edits.
- **calc-filaments-6.** The claim was that the net-after-fees panel shows a negative net on an empty estimate when a preset has flat fees. This matches the documented formula on the Defaults tab, where the flat fee has no condition on price, and an existing test pins it. A UX tweak to hide the net until there is a price is a phase 6 candidate.
- **cloud-5.** The claim was that creating or joining a group while already in one keeps the old membership. The UI hides the create and join controls while the user is in a group, so the path is unreachable from the app.
- **parser-7.** The claim was that fallback strategies read plate 1's json or gcode even when strategy 1 chose a different plate. The input that triggers it was not found in real slicer output, since strategy 1 returns when it has data.

## Confirmed but deferred or partly done

- **calc-filaments-5 (fixed in phase 3).** A remote spools snapshot re-rendered the filament rows and stole focus. The spools listener in `subscribeToGroup` now only refreshes the spool datalist (`updateSpoolDatalist`, now exported) while focus is inside `#filaments`. Regression tests are in `tests/firebase.sync.test.js`.
- **cloud-2, sync indicator (partial).** A rejected cloud push now shows a toast, and the failed document ids are re-sent on the next save. The sync indicator still flips back to "synced" after the failure; making it show an error state is left for phase 6.
- **cloud-3, join confirm (tested in phase 3).** The confirm prompt now has tests in `tests/auth-ui.test.js`. It is asked when local data exists, a cancel does not join, and an OK (or no local data) joins.
- **spools-printers.** `printers.js` still imports `loadActivePrinterId` without using it. This is harmless, and is left for phase 5.

## Found by phase 3 (tests), not fixed

- **archive-double-tap (todo test).** `stampAndArchive` in `archive.js` guards with `saveQuoteInFlight`, but the function never awaits. The guard is dead code, and a double tap archives the quote twice, possibly with the same `Date.now()` id. The test `ignores a second tap while a stamp is in flight` in `tests/archive.render.test.js` is marked `todo`. Fix it by disabling the button or debouncing the second click, then drop the `todo`.
- **pushDiff falsy rejection (minor).** `pushDiff` in `storage.js` uses `if (firstErr) throw firstErr`. A push rejected with a falsy reason is swallowed without a toast, though the id is still tracked as failed. Real Firestore errors are always `Error` objects, so this is low priority.
- **Untestable in the fake DOM.** These are not covered: the `!CLOUD_ENABLED` branches of `auth-ui.js` (lines 15-19), the `if (!dl) return` guard in `updateSpoolDatalist` (the fake `getElementById` never returns null), the success path of the photo input (`resizeImageToDataUrl` needs a real canvas), and the `#sync-status` missing guard in `firebase.js` (184-185).

## Outside the bug-hunt scope (notes for later phases)

- **README.** The cost formula in the README leaves out labour and marketplace fees. The Defaults tab formula is correct. Phase 9 should fix the README.
- **No error callback on listeners.** The `onSnapshot` listeners in `firebase.js` pass no error callback, so a permission error stops sync silently. This is a phase 4 security and robustness item.
- **Unbounded activity listener.** The activity listener downloads the whole activity collection with no limit, and it grows forever. Phase 4 or 5 should add a query limit or a cleanup.
- **paint_color mapping.** The geometry estimator uses Bambu `paint_color` codes as filament keys. Those codes may be offset from the filament ids by one, so labels can attach to the wrong row. This needs a real Bambu painted file to confirm.
- **Estimated flag.** Strategy 5 (geometry) sets `estimated: true`, but a file with real slice data plus geometry can also reach it. This needs a check against real files.
- **Help modal.** The help modal says "04 Defaults", but Defaults is tab 05 (`index.html` near line 800). This is a phase 6 copy fix.
- **Deploy list.** No new app JS files were added in phase 2, so `deploy.yml` needs no change.
