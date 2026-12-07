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

Expected: 940 tests, 220 suites, all pass, in about 5 s.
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

- Cache-bust: every relative import in `js/*.js` and both entry references in `index.html` (`styles.css?v=64`
  line 14, `main.js?v=64` line 885) carry `?v=64` (110 references, 17 of them the B26 `modulepreload` links in the `index.html` head). Bump the number everywhere at once when JS
  or CSS changes; mismatched queries load a module twice with separate state. `help.js`, `state.js`, `ui.js`,
  `utils.js` import nothing, so they have no `?v=` of their own. Keep it that way (`ui.js` has its own swatch
  check rather than importing `safeColor`). Bump with `tools/bump-cachebust.ps1`.
- `state.js` holds singletons (`settings`, `state`, `filaments`, `addons`) that are mutated in place and never
  reassigned. Update `settings` with `Object.assign`.
- `storage.js` savers write `localStorage` first (`writeLocal`), then push a per-document diff to Firestore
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

Line numbers are as of the phase 9 refresh (2026-11-08), taken from a symbol index of the code. Ranges are
`start-end` for top-level functions; single numbers are where a symbol or block starts.

### Core: `printpricer/js/`

**main.js** (597 lines) — entry point; imports every module, wires the Estimate sheet, initial render.
B2 inserted the backup section at 156-212 (`refreshAfterRestore` 164, `restoreFromFile` 178, buttons 202);
rows below 155 sit about 58 lines lower than listed.

| Lines | Symbol | Note |
|---|---|---|
| 3-17 | imports | all `?v=64` |
| 19-27 | title-block date | sets `#title-date` |
| 28-36 | tabs | `initTabs`, `onPaneShow`, `hideStickyTotal` 30 |
| 39-42 | `initPickerOverlay`, `migrateLegacySinglePrinter` | before printer UI |
| 44-122 | file dropzone | `fileGen` 49, `MAX_FILE_BYTES` 50, window drop guard 115 |
| 51-100 | `handleFile` | exported; parses gcode/3mf/stl, fills filaments and time |
| 124-155 | defaults form | save-settings 125, reset-settings 147 |
| 156-166 | time fields, notes, target price | write `addons`, recalc |
| 168-356 | photos | `addons.photos` is source of truth |
| 177-204 | `renderPhotos` | thumbnails plus add cell; `photo:render` listeners 209 |
| 212-234 | Add details disclosure | `expandDetails` 220, `collapseDetails` 224, `maybeExpandDetails` 228 |
| 237-243 | `movePhoto` | reorder |
| 244-354 | photo click 244, keys 275, drag 300 | delegated on `#photo-row` |
| 358-367 | add-ons inputs | labour, packaging, shipping |
| 369-448 | BOM rows | `addons.bom` is source of truth; `bom:render` 445 |
| 379-384 | `updateBomCollapseState` | collapses when empty |
| 386-402 | `renderBomRows` | |
| 404-426 | `wireBomEvents` | delegated input/remove |
| 428-437 | `addBomRowAndFocus` | |
| 450-459 | save-as-product, update-product, print-estimate buttons | |
| 461-466 | marketplace dropdown | toggles `#marketplace-custom` |
| 467-483 | auth UI, module inits, onboarding, help, `initSharedQuote` 543 | |
| 483-518 | keyboard shortcuts | Ctrl+P print, Ctrl+Enter save quote, 1-6 tabs, Alt+Z undo |
| 529-531 | `initAuthUI`, `updateAccountUI`, `renderGroupSection` | pill reads "Connecting…" until the SDK settles |
| 581-597 | initial render, deferred `startAuthListener` 597 | `initStickyTotal` 590; B23: SDK loads after first paint (rAF, then timeout 0) |

**state.js** (158 lines) — keys, constants, defaults, presets, shared mutable state.

| Lines | Symbol | Note |
|---|---|---|
| 3-9 | storage key constants | `printpricer:*`, `LOW_STOCK_THRESHOLD = 50` |
| 13-20 | `MARKETPLACE_PRESETS` | listingFee, txnPct, paymentPct, paymentFlat |
| 22-30 | `FIREBASE_CONFIG`, `CLOUD_ENABLED` | public config |
| 32-52 | `defaultSettings` | |
| 55-58 | `MATERIALS` | |
| 61-99 | `PRINTER_PRESETS` | grouped, with watts |
| 105-114 | `settings`, `loadSettings` | merge localStorage over defaults |
| 117-134 | `state`, `isInCloudMode` | user, groupId, syncGen, pending, syncError, isApplyingRemote |
| 137-158 | `filaments`, `addons` | per-estimate rows and add-ons |

**storage.js** (240 lines) — localStorage per collection plus diff push to Firestore, JSON backup (172-240:
`BACKUP_PARTS` 174, `buildBackup` 184, `parseBackup` 192, `describeBackup` 225, `restoreBackup` 232).

| Lines | Symbol | Note |
|---|---|---|
| 16-23 | `readJson` | |
| 25-28 | `loadHistory/Spools/Printers/Products` | |
| 30-41 | `loadActivePrinterId`, `saveActivePrinterId`, `getActivePrinter` 37 | per-device |
| 45-56 | `bumpPending`, `syncFailText` | sync indicator |
| 60-67 | `writeLocal` | catches quota errors |
| 70-80 | `failedIds`, `settingsFailed`, `failedTotal`, `failedSet` | per-doc push failures |
| 83-95 | `saveSettings` | also `groups/{gid}/settings/main` |
| 100-127 | `pushDiff` | per-doc set/delete |
| 130-148 | `makeCollectionSaver`, `saveSpools/History/Printers/Products` | archive saver is `saveHistory` |
| 153-160 | `seedGroupCollection(name, data, gid)` | full write for a new group |

**ui.js** (307 lines) — focus trap, errors, toasts, picker overlay, tabs, sync indicator. Imports nothing.

| Lines | Symbol | Note |
|---|---|---|
| 5-34 | `FOCUSABLE`, `focusables`, `trapFocus` 13, `focusFirstIn` 30 | modal focus handling |
| 37-56 | `friendlyError` | Firebase codes to plain text |
| 63-84 | `toast` | |
| 88-147 | `toastWithUndo` | 5 s window, Alt+Z |
| 151-154 | `pickerSwatch` | local colour check |
| 159-227 | `openPicker` 159, `closePicker` 203, `initPickerOverlay` 214 | |
| 230-267 | `onPaneShow` 231, `initTabs` 233, `activePane` 261, `switchToPane` 265 | arrow-key tablist |
| 274-307 | `updateSyncIndicator` | Synced flash, error state |

**utils.js** (199 lines) — pure helpers. Imports nothing.

| Lines | Symbol | Note |
|---|---|---|
| 3-22 | `num`, `fmt` | |
| 24-44 | `escapeHtml` 24, `safeColor` 35, `safeImageSrc` 41 | output sanitising |
| 46-63 | `formatHours`, `parseTimeStr` | |
| 69-88 | `rafDebounce`, `splitHours` 85 | |
| 93-104 | `generateJoinCode` | |
| 108-138 | `toCsv`, `downloadFile` 129 | formula-escaped cells |
| 148-199 | `resizeImageToDataUrl` | JPEG, 800 px default |

**calc.js** (275 lines) — cost pipeline and breakdown.

| Lines | Symbol | Note |
|---|---|---|
| 12-29 | `lastValues`, `setValue` | flashes changed `bd-*` cells |
| 33-50 | `computeFees` | exported; marketplace fee |
| 53-107 | `pos` 53, `computeCost` 60 | pure cost chain from plain inputs and `settings`; shared with products |
| 109-181 | `recalc` | reads DOM, filaments, addons, active printer; calls `computeCost` |
| 184-230 | `updateBlockCallouts` | block header callouts |
| 234-254 | `updateStickyTotal` 235, `initStickyTotal` 243 | IntersectionObserver on `.total-stamp` |
| 256-275 | `loadSettingsToForm` | fills `s-*` inputs |

**filaments.js** (223 lines) — filament rows on the Estimate sheet.

| Lines | Symbol | Note |
|---|---|---|
| 11-35 | `newFilament`, `resetFilaments` 20, `setFilaments` 25, `findSpoolByName` 30 | |
| 39-68 | `spoolShortfalls` 39, `shortText` 55, `updateShortages` 58 | grams needed vs left per spool; also used by archive |
| 70-77 | `updateSpoolDatalist` | exported, used by the spools listener |
| 79-170 | `renderFilaments` | `.is-short` row, `.spool-short-tag` |
| 172-189 | `removeFilamentWithUndo` | |
| 191-223 | `openSpoolPicker` 191, `initFilamentsUI` 217 | low-stock aware |

### Layers (tabs): `printpricer/js/`

**spools.js** (441 lines) — spool inventory, refills, forecast, CSV import.

| Lines | Symbol | Note |
|---|---|---|
| 14-22 | `normalizeSpoolInput` | |
| 23-132 | CSV import: `MAX_CSV_BYTES` 23, `MAX_CSV_ROWS` 24, `parseCsv` 27, `CSV_ALIASES` 49, `parseSpoolCsv` 70, `importSpoolsFromFile` 111 | names cut to 200 for the rules |
| 134-138 | edit state, `getEditingSpoolId` 138 | |
| 140-249 | `renderSpools` | |
| 251-276 | `DAY_MS`, `forecastSpoolDays` 252 | 30-day burn rate from archive |
| 278-425 | `buildSpoolForm` | add/edit form |
| 427-441 | `initSpoolsUI` | import button and hidden file input |

**printers.js** (348 lines) — printer CRUD, legacy migration, active printer.

| Lines | Symbol | Note |
|---|---|---|
| 15-20 | edit state, `getEditingPrinterId` 19 | |
| 21-42 | `migrateLegacySinglePrinter` | one-time |
| 44-70 | `nonNeg`, `optNonNeg`, `normalizePrinterInput` 48, `activateIfNoneActive` 59, `printerRateBits` 64 | |
| 72-90 | `updateActivePrinterDisplay` | |
| 92-211 | `renderPrinters` | |
| 213-313 | `buildPrinterForm` | uses `PRINTER_PRESETS` |
| 315-348 | `initPrintersUI` | |

**products.js** (842 lines) — product catalog, edit mode, print sheets, CSV.

| Lines | Symbol | Note |
|---|---|---|
| 28-75 | edit-mode state and UI | `findProduct` 30, `getEditingProductId` 34, `clearEditingMode` 38, `setEditingMode` 45, banner 54, buttons 67 |
| 80-85 | `productDisplayPrice` | |
| 87-178 | `renderProducts` | |
| 182-254 | `spoolIdByName`, `loadProductIntoEstimate` 190 | |
| 263-278 | `checkProductSize` | 700 KB warn, 950 KB cloud limit |
| 283-336 | `saveEstimateAsProduct` | update or create |
| 343-346 | `computeProductTotals` | via `computeCost` |
| 358-370 | `computeProductBreakdown` | `computeCost` plus printer and target delta |
| 394-437 | `printProduct` 394, `printEstimate` 408 | |
| 438-693 | `printSpecSheet` | |
| 697-790 | `printProductCatalog` | |
| 794-830 | `localYmd` 794, `exportProductsCsv` 798 | |
| 832-842 | `initProductsUI` | |

**archive.js** (585 lines) — quote history, B18 dashboard, stamp and archive, CSV, print.

| Lines | Symbol | Note |
|---|---|---|
| 13-47 | `lastStampAt` 13 (double-tap debounce), `applyFilter` 19, `rebuildMonthDropdown` 35 | |
| 49-164 | dashboard: `entryKwh` 50, `entryNet` 56, `summarizeArchive` 66, `monthLabel` 108, `dashboardChart` 114, `renderDashboard` 136 | last 12 local months, kWh = electricity / snapshot $/kWh |
| 167-260 | `renderHistory` | calls `renderDashboard` before its early returns; per-row Share link button `data-share` calls `copyShareLink` |
| 261-321 | `applyEntryToSheet` 261, `loadFromHistory` 297, `cloneFromHistory` 306, `deleteFromHistory` 315 | |
| 323-372 | `initArchive` | save-quote, reset, filters, CSV |
| 374-512 | `stampAndArchive` | deducts spools, undo toast, low-stock and short-stock warning |
| 514-520 | `localYm`, `localYmd` | local-time month and day keys |
| 522-560 | `exportArchiveCsv` | |
| 562-585 | `printQuote` | popup CSS only; body comes from `quoteBodyHtml(quotePayload(e))` in share.js |

**share.js** (172 lines) — B20 shareable read-only quote link in the URL fragment (`#quote=` plus base64url JSON,
never sent to a server, no customer name). `quotePayload` (customer-facing keys only), `encodeQuote`,
`decodeQuote` (validates untrusted input, null on anything malformed, 16 KB cap), `shareLink`, `quoteBodyHtml`
(one builder for the print popup and the link view), `copyShareLink` (clipboard, prompt fallback),
`initSharedQuote` (on load and `hashchange`; fills `#shared-quote-body`, toggles `body.is-shared-quote`).
Tests: `tests/share.test.js`, XSS case in `security.sheet.test.js`. Nothing is stored, so no rules change.

**activity.js** (30 lines): `renderActivity` 6-30. **onboarding.js** (63 lines): `onboardingComplete` 17,
`markOnboardingComplete` 21, `maybeShowOnboarding` 26, `hideOnboarding` 38, `initOnboarding` 43-63.
**help.js** (43 lines): `initHelp` 3-43 (focus trap, Escape, shortcut list).

### Cloud

**firebase.js** (512 lines) — lazy SDK load (13.4.0, `FIREBASE_SDK` 29, `openFirestore` 73), listeners, auth, groups, activity.

| Lines | Symbol | Note |
|---|---|---|
| 25-69 | `fb`, `cloudLoadFailed` 26, `isFirebaseLoading` 34, `loadFirebase` 37, `importSdk` 48 | B23: memoized lazy load, never rejects, refreshes account UI when settled; `fb` null until then, and when cloud off or load fails |
| 72-108 | `withGen` 72, `applyRemote` 86, `clearListeners` 91, `resetGroupState` 97, `refreshGroupUI` 103 | generation guard for stale snapshots |
| 112-146 | `membersFromGroup`, `ensureUserDoc` 120, `loadUserGroup` 135 | |
| 149-249 | `subscribeToGroup` | `listen` with error callback 171, collections 189, activity (limit 50) 239 |
| 253-276 | `cloudUnavailableText`, `doSignIn` 258, `doSignUp` 263, `doSignOut` 268 | each awaits `loadFirebase()` first |
| 279-334 | `createGroup`, `registerJoinCode` 320 | seeds before setting `state.groupId`; awaits `loadFirebase()` |
| 337-387 | `normalizeJoinCode` (private), `joinGroupByCode` 344 | backs up local data to `printpricer:prejoin:*` |
| 390-459 | `rotateJoinCode`, `leaveGroup` 420 | both await `loadFirebase()` |
| 463-498 | `logActivity`, `startAuthListener` 478 | async; awaits `loadFirebase()` |

**auth-ui.js** (277 lines): `sdkWaitDisabled` 8, `updateAccountUI` 9-65 ("Connecting…" and sign-in/sign-up disabled
while `isFirebaseLoading()`), `renderGroupSection` 67-118, `openAccountModal` 120-141,
`closeAccountModal` 144-153 (focus return and trap release 142-143), `busy` 156-169, `showAuthError` 170-174,
`initAuthUI` 176-277.

**firestore.rules** (380 lines; B1 optional fields added 2026-12-04)

| Lines | Symbol | Note |
|---|---|---|
| 3-23 | header comment | data model and join-code mechanism |
| 28-78 | helpers | `signedIn`, `tokenEmail` 33, `groupPath` 37, `groupData` 41, `isMember` 45, `isGroupOwner` 49, `isCode` 53, `str` 58, `strOrNum` 63, `ymdOrBlank` 68, `listMax` 72, `validName` 76 |
| 84 | `users/{uid}` | owner only, no anonymous |
| 96 | `joinCodes/{code}` | get only; create via getAfter |
| 120-201 | `groups/{gid}` | `changed` 134, `emailsChanged` 137, `wasMember` 141, `ownerUpdate` 148, `memberUpdate` 162, `leaving` 173, `joining` 185 |
| 202-309 | sub-collections | `okId` 209, spools 213 (`validSpool` 217), printers 239 (`validPrinter` 243), products 257 (`validProduct` 262) |
| 286-319 | `validArchive` 286, `archive/{id}` 310 | owner-only update |
| 320-362 | `validSettings` 320, `settings/{id}` 355 | only doc `main` |
| 363-380 | `activity/{id}` | self-authored create, owner delete |

**rules-tests/rules.test.js** (703 lines): `seed` 55, `joinBatch` 75, `rotateBatch` 81, describes users 92,
joinCodes 139, groups 195, `crud()` 259, legacy product photo 310, archive 314, settings 349, activity 387,
hole 1-7 regressions 419-574, phase 4 hardening 575, backlog B1 fields 656. **tests/rules-api.mjs** (171 lines): fixtures 7-25,
case builder `t()` 28, cases about 35-145, API call 146-171. **docs/RULES-REVIEW.md** (231 lines): findings
1-9 at 26-135, deploy order 136, automated checks 143, manual 179, phase 4 changes 219.

### Parser

**parser.js** (623 lines) — G-code, 3MF and STL to `{hours, filaments[]}`.

| Lines | Symbol | Note |
|---|---|---|
| 17-38 | `RE_*`, size caps (`MAX_GCODE_BYTES`, `MAX_XML_BYTES`, `MAX_PLACEMENTS`) 29, `attrOf` 34 | non-backtracking attribute reads |
| 41-65 | `metadataValue`, `filePaths` 54, `filamentRow` 55, `filamentLabel` 56, `readEntry` 58 | capped zip reads |
| 69-86 | `GCODE_HEAD/TAIL`, `lineWindow` 74 | head 16 KB, tail 64 KB, plus 64 KB before a config marker |
| 88-133 | `parseGcode` | |
| 138-163 | `MATERIAL_DENSITY`, `curaWeights` 143 | Cura length to grams |
| 167-274 | `parse3mf` | five strategies: slice_info 178, plate json 202, embedded gcode 225, Prusa config 236, geometry 247 |
| 278-301 | `parsePlateBody`, `plateMassG` 299 | heaviest plate wins |
| 307-338 | `transformScale`, `meshVolumeMm3` 318, `triArea` 331 | |
| 340-389 | `readPartExtruderMap`, `readFilamentLabelsFromZip` 369 | |
| 391-405 | `massAndHours` 393 | shared 3MF and STL maths: volume x density x fill, hours from active printer |
| 407-573 | `estimateFromGeometry` | 3MF volume per colour; calls `massAndHours` |
| 575-623 | `parseStl` 582 | bare STL, binary or ASCII, mm; caps 10M triangles |

### Tests: `tests/`

Helpers: `setup.js` (33 lines; resolve hooks to about 30, JSZip global 33). `helpers/env.js` (123):
`makeElement` 18, `el` 66, `elHandlers` 72, `fire(id, type, ev)` 79, `resetElListeners` 89, `resetEnv` 92,
fake `localStorage` 97, `docHandlers` 106, `document` 108, `window` 122, rAF 123. `helpers/reset.js` (32):
`resetApp` 9, `setPrinters` 23, `enterCloudMode` 29. `stubs/firebase.js` (19, no-op SDK, `stubCalls` counts, `__firebaseStubFail` flag, including
query/orderBy/limit). `stubs/jszip.js` (95, class at 61). `fixtures/` holds 30 `.3mf`/`.gcode` files and
`make-3mf.js` (manual generator; run by hand, commit output). Each test file runs in its own process.

| Test file | Lines | Tests | Covers |
|---|---|---|---|
| `archive.test.js` | 252 | 15 | stamp, CSV, apply entry, short-stock toast |
| `archive.render.test.js` | 600 | 41 | history list, filters, print quote, archive-double-tap |
| `archive.dashboard.test.js` | 154 | 11 | `summarizeArchive` months, kWh, net, printers; `renderDashboard` |
| `auth-ui.test.js` | 682 | 57 | account modal, group section, busy states |
| `calc.test.js` | 386 | 41 | `computeCost`, `recalc`, fees, target price, callouts |
| `filaments.test.js` | 102 | 3 | rows |
| `filaments.more.test.js` | 369 | 26 | render, picker, undo, spool shortfalls |
| `firebase.test.js` | 71 | 3 | cloud off |
| `firebase.load.test.js` | 70 | 6 | B23 lazy load: loading state, memoized, sign-in waits, UI refresh |
| `firebase.loadfail.test.js` | 46 | 4 | B23 blocked SDK: `cloudLoadFailed`, pill, sign-in error |
| `dropzone.test.js` | 21 | 2 | B24 privacy line inside the dropzone label |
| `jszip.cdn.test.js` | 21 | 2 | B25 JSZip 3.10.2 tag and SRI hash |
| `firebase.sdk.test.js` | 45 | 3 | B23 step 2: SDK pinned to 13.x, multi-tab offline cache, memory-cache fallback |
| `firebase.sync.test.js` | 708 | 46 | fake `onSnapshot` registry, groups, join, rotate, leave |
| `main.test.js` | 96 | 8 | `handleFile` |
| `backup.test.js` | 133 | 12 | build, parse, restore, cloud push |
| `main.ui.test.js` | 567 | 55 | photos, BOM, shortcuts, defaults form, backup buttons |
| `parser.test.js` | 284 | 41 | gcode, sliced 3mf, geometry, bad input |
| `printers.test.js` | 157 | 13 | migration, normalise, active display |
| `printers.render.test.js` | 411 | 29 | list and form |
| `products.test.js` | 298 | 27 | totals, breakdown, parity with `recalc`, size check |
| `products.render.test.js` | 725 | 53 | catalog, edit mode, print sheets, CSV |
| `security.cloud.test.js` | 101 | 7 | listener errors, activity limit |
| `security.inventory.test.js` | 234 | 19 | XSS in spool/printer/product cards |
| `security.parser.test.js` | 118 | 10 | ReDoS, DAG, zip-bomb and STL caps |
| `stl.test.js` | 110 | 12 | `parseStl` binary and ASCII, detection, errors, `handleFile` .stl |
| `security.sheet.test.js` | 142 | 13 | print popups, CSV injection, share-quote XSS |
| `quote.test.js` | 200 | 15 | B5 printed quote: `validDays`, customer only on print, terms, stamp/load/reset, CSV columns |
| `share.test.js` | 200 | 16 | payload keys, encode/decode validation, `quoteBodyHtml` escaping, copy + prompt fallback, `initSharedQuote` |
| `spools.test.js` | 148 | 15 | `forecastSpoolDays`, normalise |
| `spools.render.test.js` | 454 | 33 | list and form |
| `spools.import.test.js` | 165 | 16 | CSV parse, header aliases, import, undo, cloud push |
| `state.test.js` | 104 | 9 | defaults, `loadSettings`, `isInCloudMode` |
| `storage.test.js` | 52 | 2 | savers |
| `storage.more.test.js` | 358 | 30 | `pushDiff`, failures, quota |
| `maintenance.test.js` | 110 | 11 | B21 printer hours from the archive, service status, Mark serviced |
| `spool-details.test.js` | 55 | 5 | B22 detail cleaning, stock value, dried age, CSV vendor/location |
| `crosscheck.test.js` | 95 | 11 | B33 slicer cost/length/volume lines, `parseWarnings`, red toast |
| `ui.test.js` | 17 | 1 | toast |
| `ui.more.test.js` | 504 | 38 | picker, tabs, focus trap, sync indicator |
| `utils.test.js` | 285 | 43 | one describe per helper |

Line coverage is about 99%, branches about 90% (`--experimental-test-coverage`).

### Front end

**index.html** (866 lines; B20 `#shared-quote` section 742-749 before `sticky-total` (now 750), rows below 742 sit 8 lower; B2 Backup block 578-591 in Defaults, rows below 576 sit 17 lower; B10 Spools toolbar 255-262, rows below 262 sit 4 more lower)

| Lines | Section | Key ids |
|---|---|---|
| 3-16 | head | fonts 10, `styles.css?v=64` (14), JSZip 3.10.2 with SRI, deferred (15) |
| 24-48 | title block, tab bar | `title-date` 31, `account-pill` 32; `.layers` tablist 40, `button.layer[data-pane]` |
| 51-246 | `pane-calc` (01 Estimate) | `editing-banner` 52, `onboard-card` 57, dropzone 80, Print 89, Filaments 140, Add-ons 150, BOM 181, Breakdown 200, `reset-quote` 237 |
| 248-335 | `pane-spools` 248, `pane-printers` 277, `pane-products` 306 | `*-count`, `*-form-container`, `*-grid` |
| 338-598 | `pane-settings` (05 Defaults) | group block 339, defaults 416, marketplace 497 (`marketplace-custom` 517), business 553, formula 576 |
| 600-626 | `pane-history` (06 Archive) | B18 `archive-dashboard` block 627-634 (`archive-dashboard-body` 633), then `archive-filter` 643, `history-list` 655 |
| 628 | footer | |
| 635-710 | account modal, sticky total | `auth-signin` 649, `auth-signedin` 688, `sticky-total` 707 |
| 712-804 | help modal | static text, formula 759 |
| 806-820 | toast (role=status), picker overlay 808, `spool-list` datalist 818, `main.js?v=64` 841 | |

**styles.css** (2556 lines; B20 shared-quote block 2527-2556 at the end; `.backup-note` 669, rows below 668 sit 10 lower; B9 `.spool-short-tag` 449-461, B10 `.spool-toolbar-actions` 971, rows below 448 sit 13 lower)

| Lines | Section |
|---|---|
| 3-76 | `:root` tokens |
| 77-156 | reduced motion, reset, page frame, focus ring 92 |
| 157-305 | title block, layer tabs 228 (help slot 274) |
| 306-524 | drawing block 306, fields 371, filament rows 418, buttons 463 (`btn-quiet` 494) |
| 525-704 | breakdown, dropsheet 602, select 659, formula 668, empty state 682 |
| 705-932 | history items, B18 archive dashboard 793-875 (rows below sit 83 lower), toast 768, picker overlay 834 |
| 933-1135 | spool/printer cards, spool picker 1108 |
| 1136-1346 | print link, add-details disclosure 1165, photos 1195 |
| 1347-1541 | BOM 1347 (700 px media 1420), editing banner 1427, target compare 1486, edit hint 1516 |
| 1542-1763 | modal, account/group 1629, activity feed 1736 |
| 1764-1966 | footer, printer pick row 1782, sticky total 1847, flash 1904, callouts 1919, sync indicator 1952 |
| 1967-2297 | onboarding, archive filter 2061, help modal 2099, tooltip 2215, pick chip 2286 |
| 2298-2396 | responsive: 721-1200 px (2299), 720 px (2310), 420 px (2363) |

**deploy.yml** (52 lines): triggers 3-5, SFTP step 16, the hand-maintained put list 26-45 (20 files, incl. `share.js`).
