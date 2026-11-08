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
- **No error callback on listeners.** The `onSnapshot` listeners in `firebase.js` pass no error callback, so a permission error stops sync silently. Fixed in phase 4 (sync-noerr-1).
- **Unbounded activity listener.** The activity listener downloads the whole activity collection with no limit, and it grows forever. Phase 4 limited the listener to the newest 50 (dos-activity-1); old docs are still never cleaned up.
- **paint_color mapping.** The geometry estimator uses Bambu `paint_color` codes as filament keys. Those codes may be offset from the filament ids by one, so labels can attach to the wrong row. This needs a real Bambu painted file to confirm.
- **Estimated flag.** Strategy 5 (geometry) sets `estimated: true`, but a file with real slice data plus geometry can also reach it. This needs a check against real files.
- **Help modal.** The help modal says "04 Defaults", but Defaults is tab 05 (`index.html` near line 800). This is a phase 6 copy fix.
- **Deploy list.** No new app JS files were added in phase 2, so `deploy.yml` needs no change.

## Phase 4 (security)

A 34-finding review in 6 areas (inventory XSS, products and archive XSS, shell XSS, files, rules and auth,
supply chain and config). Each finding went to a refuter. 30 were confirmed and 4 refuted. Several findings
were duplicates across areas, so the fixes cover about 22 distinct issues. The threat model is a malicious
group member who writes crafted Firestore docs that other members' browsers render.

### Fixed

| Area | Findings | Fix | Tests |
|---|---|---|---|
| Inventory XSS | xss-filaments-datalist-1, xss-filaments-row-attrs-2, xss-spools-card-grams-4, xss-spools-docid-5, xss-printers-card-6, xss-edit-forms-attr-7, xss-settings-filamentcost-1, xss-filament-grams-1 | Synced numbers go through `num()` or `escapeHtml`; doc ids are escaped in `data-*` and compared with `String()` | `tests/security.inventory.test.js` |
| Colour injection | xss-picker-color-3, xss-picker-swatch-1, css-inject-color-8, css-inject-spool-color-1 | `safeColor` (hex only) in `utils.js`; `ui.js` has its own `pickerSwatch()` (hex or `var(--x)`) so it still imports nothing | `security.inventory`, `utils.test.js` sec-css-color |
| Sheet XSS | xss-archive-id-1, xss-docid-1, xss-bom-qty-1 | Archive ids escaped in `renderHistory` and `printQuote`; BOM qty and unit cost escaped | `tests/security.sheet.test.js` |
| Photo beacons | img-src-remote-url-1, beacon-photo-src-1, rules-photos-1 (client side) | `safeImageSrc` keeps only base64 jpeg, png, webp or gif data URLs, in all five photo sinks | `security.sheet`, `utils.test.js` sec-photo-src |
| File handling | dos-3mf-component-dag-1, redos-3mf-vertex-1, redos-3mf-metadata-1, dos-zip-bomb-1 | 3MF tag regexes match the tag, then read attributes; 20 000 placement cap; entry size caps of 256 MB for gcode and 64 MB for XML; dropped files over 200 MB are refused | `tests/security.parser.test.js`, `security.sheet` |
| CSV | csv-formula-injection-1 | `toCsv` prefixes `'` to text cells starting with `= + - @` tab or CR; numbers pass | `utils.test.js` sec-csv-formula |
| Supply chain | supply-chain-jszip-sri-1, supply-jszip-sri-1 | SRI sha512 plus `crossorigin` on the JSZip tag; the hash was checked against the cdnjs file | (static) |
| Sync | sync-noerr-1, dos-activity-1, rules-leaving-1 (client side) | All 7 listeners get an error callback that toasts once, marks sync stopped, and detaches on permission-denied; activity is `orderBy timestamp desc, limit 50`; `membersFromGroup` dedupes; the doc id wins over a spoofed `id` field | `tests/security.cloud.test.js` |
| Rules | rules-leaving-1, dos-activity-1, css-inject-color-8, rules-photos-1, xss-docid-1 | `leaving()` drops exactly one member; at most 50 members; new doc ids must match `^[A-Za-z0-9_-]{1,64}$`; archive `id` must be a number; spool colour must be hex (legacy values may stay unchanged); activity timestamps within 5 minutes of server time; product `photo` must be a `data:image/` URL | `rules-tests/rules.test.js` 'phase 4 hardening' (14 tests) |

Rules deploy order: deploy `firestore.rules` by hand only after this branch's client is live. See
`docs/RULES-REVIEW.md`, "Phase 4 (overhaul) changes".

### Refuted

- **csp-missing-1.** A Content-Security-Policy would be defence in depth, but a meta CSP would break the
  inline-HTML print popups and the Firebase auth popup unless it was tuned carefully. The sinks are fixed
  directly instead. This could be revisited in phase 6 with real-browser checks.
- **supply-firebase-sdk-integrity-1.** Dynamic `import()` cannot carry SRI. The SDK is version-pinned on
  gstatic, which is Google's own origin and the same trust root as the Firebase backend.
- **ci-deploy-hardening-1.** This is CI config, which is out of bounds for this phase. It is still worth
  doing as an owner decision: pin `actions/checkout` to a SHA, add `permissions: contents: read`, and
  consider key-based SFTP.
- **devdeps-grpc-audit-1.** The 5 high `npm audit` advisories in `@grpc/grpc-js` are in the dev-only rules
  harness (`rules-tests/`). It is never deployed and only talks to a local emulator.

### Confirmed, logged only

- **joincode-legacy-1.** Legacy 6-character join codes stay valid until rotated. Expiring them would lock
  existing members out, so it is the owner's decision. Options are in `docs/RULES-REVIEW.md`.
- **Photo lists in rules.** The `photos` list items are not type-checked in the rules, because a rules
  list check is costly. The client filters them through `safeImageSrc`.
- **"Live · synced" shows before the first snapshot.** This is cosmetic, and an existing test pins it.
- **Other listeners are unbounded.** Spools, printers, products and archive listeners read whole
  collections. That is by design: they are the data set.
- **Unclosed metadata scan.** A `slice_info.config` with an unclosed `<metadata` still scans quadratically,
  but this is bounded at about 140 ms for the 64 MB XML cap's realistic sizes.
- **String archive ids.** A string archive id still becomes `NaN` through `+dataset.id`. Ids are numeric in
  practice, and the new rules require numeric ids.
