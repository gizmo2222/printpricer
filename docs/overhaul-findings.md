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
- **spools-printers.** Phase 5 checked this: `loadActivePrinterId` is used in `printers.js` (three call sites), so the note was wrong. The unused `PRINTERS_KEY` and `ACTIVE_PRINTER_KEY` imports were dropped instead.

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

## Phase 5 (clean-up)

Six Opus finders (core, products/archive, layers/main, cloud, parser, front end/deps/tests), then six
Sonnet appliers one at a time, each running the full suite. 18 files, +174 / -259 lines. No behaviour change
intended; `npm test` unchanged at 662 tests, 661 pass, 1 todo.

### Applied

| Area | What changed |
|---|---|
| core | `calc.js` uses `escapeHtml` (private `escapeText` gone); `updateBlockCallouts` takes the printer from `recalc`; `updateStickyTotal` uses `activePane()`; `stampObserver` is local; redundant `flashTargets` gone. `filaments.js`: unused `toast` import gone, two `state.js` imports merged, `loadSpools()` hoisted out of the row loop. Stale comments in `utils.js`, `ui.js`. |
| products, archive | `splitHours` replaces two hand-rolled hour splits; `localYm` helper; private `findProduct(id)` at four sites; `loadPrinters()` hoisted out of the `renderProducts` loop; three `state.js` imports merged; unused labour/packaging consts in `printQuote` gone; unreachable `net` fallback gone. |
| layers, main | Unused imports gone (`PRINTERS_KEY`, `ACTIVE_PRINTER_KEY`, `maybeShowOnboarding`); Ctrl+P and Ctrl+Enter use `activePane()`; `printerRateBits` helper in `printers.js`; `DAY_MS` in `spools.js`; comment fixes. |
| cloud | `firebase.js`: `resetGroupState`, `refreshGroupUI`, `applyRemote` and a local `listen()` replace repeated blocks; empty if-block, unused `fb.app`, needless `async` and the `normalizeJoinCode` export gone. `storage.js`: duplicate cloud guard at the top of `pushDiff` gone (its only caller guards). `auth-ui.js`: `acctName` lookup cached. |
| parser | `RE_PART_BLOCK` folded into `RE_PART`/`RE_OBJECT`; `attrOf` everywhere; helpers `filePaths`, `filamentRow`, `filamentLabel`; `readByRegex` returns text or null; unused `chosenIdx` and objects-map `id` gone; redundant `/<build/` test gone; regex literals moved into the regex block. |
| css, tests | Dead `.help-trigger`, `.bom-empty`, `.tnum` rules, a redundant `:focus-visible` list and an overridden `html { font-size }` gone; two adjacent 720 px media blocks merged. Unused fake-DOM members and JSZip stub output types gone; stale test comments fixed. |

### Risky or behaviour-changing, logged only

Bugs (behaviour would change, so not a clean-up):
- **core-15 / products-8.** `computeProductBreakdown` reads inputs with `num()` where `recalc` uses `pos()`, so a negative stored value prices differently on the spec sheet than on the Estimate sheet.
- **products-9.** The products CSV date is UTC; the archive CSV date is local time.
- **products-10.** The product photo count includes photos that `safeImageSrc` rejects.
- **cloud-13.** `withGen` is checked before the rAF debounce, so a stale snapshot queued in the same frame can still render after a group switch.
- **cloud-14.** After a listener error the account modal can still show "Live" (the pill says "Sync stopped").
- **cloud-15.** `leaveGroup` logs the activity entry before the batch commits, so a failed leave still logs.
- **parser-12.** Strategy 4 (embedded G-code) runs even when an earlier strategy already found weights, and its header regex misses one comment format.
- **parser-13.** The filament `labels` map is a plain `{}`, so a label key such as `constructor` reads the prototype. Use `Object.create(null)` or a `Map`.
- **css-7.** An inherited `font-feature-settings: 'tnum' off` cancels `font-variant-numeric: tabular-nums` in some breakdown cells.

Refactors judged too wide or too visible for this phase:
- **core-4 / products-5.** Export `computeFees` from `calc.js` and reuse it in `computeProductBreakdown` (today the fee math is duplicated).
- **core-11, core-12, core-13.** Redundant `costLabel` check in the printer picker; `ui.js` `pickerSwatch` duplicates `safeColor` (kept so `ui.js` imports nothing); `formatHours` could be built on `splitHours`.
- **core-14.** `toast` variant `'stamp'` is unused by the app but tested.
- **products-6, products-7.** The three print popups duplicate their HTML shell and CSS; sheet restore and snapshot code is duplicated between products and archive.
- **layers-8, layers-9, layers-11.** Spools and printers layers have parallel structure; the photo drop handler duplicates `movePhoto`; the Ctrl+P handler and `initStickyTotal` both parse the total.
- **layers-10 / js-1.** `help.js` binds a dead `#help-btn` selector, but a test covers it.
- **cloud-12.** `saveSettings` repeats the collection-saver pattern by hand.
- **html-1.** The help modal says "04 Defaults" in three places (index.html about 754, 791, 800); Defaults is tab 05. Phase 6.
- **html-2, html-3.** Repeated inline styles; four ids nothing reads (`block-detail-addons`, `group-block`, `block-detail-marketplace`, `account-modal-body`). Phase 6.

Dependencies (CDN only; there are no npm runtime dependencies):
- **dep-1.** Firebase web SDK 10.13.0; current is 13.x. A major upgrade, needs a manual sync test. Owner's call.
- **dep-2.** JSZip 3.10.1; 3.10.2 exists. Needs a new SRI hash in `index.html`.

## Phase 6 (UI)

Audit: 6 Opus auditors (phone layout, tablet and desktop layout, accessibility, copy and empty/error states, cloud UI, performance) over screenshots of all six panes, the help modal and the account modal at 375, 768 and 1280 px, in both empty and seeded state. That gave 84 findings: 80 confirmed and 4 refuted. Four Sonnet workers (CSS, HTML, JS features, JS cloud) fixed about 70 of them. Screenshots are in the gitignored `.playwright-mcp/shots/{before,after}/`.

Fixed:
- Phone and responsive: phone-1 to phone-13, layout-1 to layout-5, layout-8, css-layers-overflow, cloud-modal-scroll. The tab bar was 595 px wide on a 375 px phone; it is now a 3-column grid plus a help column. Tooltips are hidden on touch devices, tap targets are at least 44 px, the filament row has two lines at 420 px, and between 721 and 1200 px the sticky total sits at the bottom. No page scrolls sideways at any width (checked through `scrollWidth`).
- Accessibility:
  - a11y-1 to a11y-15: 29 labels now have `for=`, and tabs follow the ARIA tablist pattern with arrow, Home and End keys.
  - The help modal, account modal and picker are dialogs that take focus, trap it, close on Escape and give focus back.
  - The toast is `role=status` and the auth error is `role=alert`. Inputs and selects show `:focus-visible` outlines, and filament and BOM rows have aria-labels.
  - `--ink-faint` is now `#605948`, at least 4.5:1 on every paper tone (cloud-contrast-tabs).
  - The 1-6 tab shortcuts no longer fire while typing or while a modal is open.
- Copy and states:
  - copy-1 to copy-4, copy-10 to copy-13, html-1 ("04 Defaults" is now "05 Defaults" in three places), brief-1, brief-2, ux-1, ux-2, states-5, states-14 and calc-filaments-6.
  - "Save as new product" is now "Save as Product" everywhere and "Commit settings" is now "Save defaults". The rate fields have "e.g. 25" placeholders, the net panel shows only when the total is above 0, and the empty-sheet and delete-confirm messages are clearer.
  - Stamping a quote always shows the undo toast, even when a spool runs low.
- Cloud UI:
  - cloud-14: a listener error now sets `state.syncError`, which keeps the "Live" label off. The sync indicator and the account dot turn rust on error.
  - cloud-2, cloud-sdk-1, cloud-denied-1, cloud-busy-1, cloud-errmsg-1, cloud-copy-1, cloud-copy-code, cloud-join-1, cloud-enter-1 and the cloud-a11y-* items:
    - If the Firebase SDK fails to load, the app falls back to local mode (`cloudLoadFailed`), and a permission-denied error resets the group.
    - Buttons show a busy state and auth errors are in plain words.
    - Enter submits the form, the join code can be copied from the keyboard, and the join input has `maxlength=9`.
  - A failed push reads "N not synced".
- CSS and perf: css-7 (the `'tnum' off` override is gone), the global `[hidden]` rule, the JSZip script is `defer`, and perf-onboard-cls (handled in JS).
- Cache-bust bumped from `?v=37` to `?v=38` (81 references). A stale cached `help.js?v=37` hid the Escape fix during re-screenshots, so the bump is needed before release.

Deferred (confirmed, not fixed):
- html-2 (medium): 46 inline `style=` attributes. Moving them into classes touches most of `index.html` and gains nothing visible.
- perf-1, perf-first-load-blink: the Firebase SDK still loads through a top-level await in `firebase.js`, so start-up waits on it when cloud is enabled. Removing it changes the module-init order every module depends on.
- perf-modulepreload (low): add `<link rel=modulepreload>` for the 16 modules. Each one must carry the right `?v=` or it loads twice.
- perf-photo-decode (low): photos are decoded at full size before the resize.
- layout-6 (low): short panes leave the bottom corner marks halfway up the screen. hierarchy-1 (low): in edit mode two filled buttons sit side by side.
- Leftovers: a few `tnum` rules on non-numeric text; the inline styles on the Estimate factors line; `#sync-indicator` still sits inside the title-block `.val` cell.
- Decision: empty rate fields show placeholders and count as 0. The calc does not fall back to the Defaults values, which would have changed the pricing.

Refuted: html-3 (four unused ids; they are harmless and no test depends on them, so they were left), perf-fonts-faux-bold, css-dead-transition, html-meta-cache.
