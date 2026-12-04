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
| `printpricer/js/*.js` | App modules (16 files), entry point `main.js` |
| `firestore.rules` | Firestore security rules for the cloud sync |
| `firebase.json` | Points at the rules file; emulator on 127.0.0.1:8085 |
| `tests/` | Node tests, fake-browser setup, stubs, fixtures |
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

Expected: 693 tests, 151 suites, all pass, in about 5 s.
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

- Cache-bust: every relative import in `js/*.js` and both entry references in `index.html` (`styles.css?v=39`
  line 14, `main.js?v=39` line 837) carry `?v=39` (81 references). Bump the number everywhere at once when JS
  or CSS changes; mismatched queries load a module twice with separate state. `help.js`, `state.js`, `ui.js`,
  `utils.js` import nothing, so they have no `?v=` of their own. Keep it that way (`ui.js` has its own swatch
  check rather than importing `safeColor`).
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

**main.js** (592 lines) — entry point; imports every module, wires the Estimate sheet, initial render.
B2 inserted the backup section at 156-212 (`refreshAfterRestore` 164, `restoreFromFile` 178, buttons 202);
rows below 155 sit about 58 lines lower than listed.

| Lines | Symbol | Note |
|---|---|---|
| 3-17 | imports | all `?v=39` |
| 19-27 | title-block date | sets `#title-date` |
| 28-36 | tabs | `initTabs`, `onPaneShow`, `hideStickyTotal` 30 |
| 39-42 | `initPickerOverlay`, `migrateLegacySinglePrinter` | before printer UI |
| 44-122 | file dropzone | `fileGen` 49, `MAX_FILE_BYTES` 50, window drop guard 115 |
| 51-98 | `handleFile` | exported; parses gcode/3mf, fills filaments and time |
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
| 467-481 | auth UI, module inits, onboarding, help | |
| 483-518 | keyboard shortcuts | Ctrl+P print, Ctrl+Enter save quote, 1-6 tabs, Alt+Z undo |
| 520-534 | `startAuthListener`, initial render | `initStickyTotal` 531 |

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

**calc.js** (249 lines) — cost pipeline and breakdown.

| Lines | Symbol | Note |
|---|---|---|
| 12-29 | `lastValues`, `setValue` | flashes changed `bd-*` cells |
| 33-50 | `computeFees` | marketplace fee |
| 53-155 | `pos`, `recalc` 55 | reads DOM, filaments, addons, active printer |
| 158-204 | `updateBlockCallouts` | block header callouts |
| 208-228 | `updateStickyTotal` 209, `initStickyTotal` 217 | IntersectionObserver on `.total-stamp` |
| 230-249 | `loadSettingsToForm` | fills `s-*` inputs |

**filaments.js** (182 lines) — filament rows on the Estimate sheet.

| Lines | Symbol | Note |
|---|---|---|
| 11-35 | `newFilament`, `resetFilaments` 20, `setFilaments` 25, `findSpoolByName` 30 | |
| 37-44 | `updateSpoolDatalist` | exported, used by the spools listener |
| 46-129 | `renderFilaments` | |
| 131-148 | `removeFilamentWithUndo` | |
| 150-182 | `openSpoolPicker` 150, `initFilamentsUI` 176 | low-stock aware |

### Layers (tabs): `printpricer/js/`

**spools.js** (322 lines) — spool inventory, refills, forecast.

| Lines | Symbol | Note |
|---|---|---|
| 14-27 | `normalizeSpoolInput`, edit state, `getEditingSpoolId` 26 | |
| 28-135 | `renderSpools` | |
| 139-164 | `DAY_MS`, `forecastSpoolDays` 140 | 30-day burn rate from archive |
| 166-313 | `buildSpoolForm` | add/edit form |
| 315-322 | `initSpoolsUI` | |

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

**products.js** (881 lines) — product catalog, edit mode, print sheets, CSV.

| Lines | Symbol | Note |
|---|---|---|
| 28-75 | edit-mode state and UI | `findProduct` 30, `getEditingProductId` 34, `clearEditingMode` 38, `setEditingMode` 45, banner 54, buttons 67 |
| 80-85 | `productDisplayPrice` | |
| 87-178 | `renderProducts` | |
| 182-254 | `spoolIdByName`, `loadProductIntoEstimate` 190 | |
| 263-278 | `checkProductSize` | 700 KB warn, 950 KB cloud limit |
| 283-336 | `saveEstimateAsProduct` | update or create |
| 342-348 | `computeProductTotals` | |
| 360-413 | `computeProductBreakdown` | full cost chain (duplicates `recalc` maths) |
| 437-476 | `printProduct` 437, `printEstimate` 451 | |
| 481-736 | `printSpecSheet` | popup at 482, `<style>` 552, print CSS 618 |
| 740-833 | `printProductCatalog` | |
| 837-869 | `exportProductsCsv` | |
| 871-881 | `initProductsUI` | |

**archive.js** (514 lines) — quote history, stamp and archive, CSV, print.

| Lines | Symbol | Note |
|---|---|---|
| 13-45 | `lastStampAt` 13 (double-tap debounce), `applyFilter` 17, `rebuildMonthDropdown` 33 | |
| 47-135 | `renderHistory` | |
| 137-197 | `applyEntryToSheet`, `loadFromHistory` 173, `cloneFromHistory` 182, `deleteFromHistory` 191 | |
| 199-247 | `initArchive` | save-quote, reset, filters, CSV |
| 249-382 | `stampAndArchive` | deducts spools, undo toast, low-stock warning |
| 384-390 | `localYm`, `localYmd` | local-time month and day keys |
| 392-430 | `exportArchiveCsv` | |
| 432-514 | `printQuote` | popup at 435, `<style>` 477 |

**activity.js** (30 lines): `renderActivity` 6-30. **onboarding.js** (63 lines): `onboardingComplete` 17,
`markOnboardingComplete` 21, `maybeShowOnboarding` 26, `hideOnboarding` 38, `initOnboarding` 43-63.
**help.js** (43 lines): `initHelp` 3-43 (focus trap, Escape, shortcut list).

### Cloud

**firebase.js** (442 lines) — lazy SDK load, listeners, auth, groups, activity.

| Lines | Symbol | Note |
|---|---|---|
| 24-48 | `fb`, `cloudLoadFailed`, SDK load with fallback | top-level await; `null` when cloud off or load fails |
| 51-80 | `withGen` 51, `applyRemote` 60, `clearListeners` 65, `resetGroupState` 71, `refreshGroupUI` 77 | generation guard for stale snapshots |
| 86-119 | `membersFromGroup`, `ensureUserDoc` 94, `loadUserGroup` 109 | |
| 123-223 | `subscribeToGroup` | `listen` with error callback 145, collections 163, activity (limit 50) 212 |
| 227-246 | `cloudUnavailableText`, `doSignIn` 232, `doSignUp` 236, `doSignOut` 240 | |
| 250-302 | `createGroup`, `registerJoinCode` 290 | seeds before setting `state.groupId` |
| 307-354 | `normalizeJoinCode` (private), `joinGroupByCode` 314 | backs up local data to `printpricer:prejoin:*` |
| 359-405 | `rotateJoinCode`, `leaveGroup` 388 | |
| 409-442 | `logActivity`, `startAuthListener` 423 | |

**auth-ui.js** (260 lines): `updateAccountUI` 8-48, `renderGroupSection` 50-101, `openAccountModal` 103-124,
`closeAccountModal` 127-136 (focus return and trap release 125-126), `busy` 139-152, `showAuthError` 153-157,
`initAuthUI` 159-260.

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

**parser.js** (569 lines) — G-code and 3MF to `{hours, filaments[]}`.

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
| 391-569 | `estimateFromGeometry` | volume x density x fill; needs settings and active printer |

### Tests: `tests/`

Helpers: `setup.js` (32 lines; resolve hooks to about 29, JSZip global 32). `helpers/env.js` (123):
`makeElement` 18, `el` 66, `elHandlers` 72, `fire(id, type, ev)` 79, `resetElListeners` 89, `resetEnv` 92,
fake `localStorage` 97, `docHandlers` 106, `document` 108, `window` 122, rAF 123. `helpers/reset.js` (32):
`resetApp` 9, `setPrinters` 23, `enterCloudMode` 29. `stubs/firebase.js` (12, no-op SDK including
query/orderBy/limit). `stubs/jszip.js` (95, class at 61). `fixtures/` holds 30 `.3mf`/`.gcode` files and
`make-3mf.js` (manual generator; run by hand, commit output). Each test file runs in its own process.

| Test file | Lines | Tests | Covers |
|---|---|---|---|
| `archive.test.js` | 217 | 13 | stamp, CSV, apply entry |
| `archive.render.test.js` | 600 | 41 | history list, filters, print quote, archive-double-tap |
| `auth-ui.test.js` | 682 | 57 | account modal, group section, busy states |
| `calc.test.js` | 289 | 33 | `recalc`, fees, target price, callouts |
| `filaments.test.js` | 102 | 3 | rows |
| `filaments.more.test.js` | 321 | 22 | render, picker, undo |
| `firebase.test.js` | 68 | 3 | cloud off |
| `firebase.sync.test.js` | 654 | 46 | fake `onSnapshot` registry, groups, join, rotate, leave |
| `main.test.js` | 96 | 8 | `handleFile` |
| `backup.test.js` | 133 | 12 | build, parse, restore, cloud push |
| `main.ui.test.js` | 567 | 55 | photos, BOM, shortcuts, defaults form, backup buttons |
| `parser.test.js` | 284 | 41 | gcode, sliced 3mf, geometry, bad input |
| `printers.test.js` | 157 | 13 | migration, normalise, active display |
| `printers.render.test.js` | 411 | 29 | list and form |
| `products.test.js` | 226 | 24 | totals, breakdown, size check |
| `products.render.test.js` | 725 | 53 | catalog, edit mode, print sheets, CSV |
| `security.cloud.test.js` | 101 | 7 | listener errors, activity limit |
| `security.inventory.test.js` | 234 | 19 | XSS in spool/printer/product cards |
| `security.parser.test.js` | 89 | 8 | ReDoS, DAG and zip-bomb caps |
| `security.sheet.test.js` | 126 | 12 | print popups, CSV injection |
| `spools.test.js` | 148 | 15 | `forecastSpoolDays`, normalise |
| `spools.render.test.js` | 454 | 33 | list and form |
| `state.test.js` | 104 | 9 | defaults, `loadSettings`, `isInCloudMode` |
| `storage.test.js` | 52 | 2 | savers |
| `storage.more.test.js` | 358 | 30 | `pushDiff`, failures, quota |
| `ui.test.js` | 17 | 1 | toast |
| `ui.more.test.js` | 504 | 38 | picker, tabs, focus trap, sync indicator |
| `utils.test.js` | 285 | 43 | one describe per helper |

Line coverage is about 99%, branches about 90% (`--experimental-test-coverage`).

### Front end

**index.html** (839 lines; B2 Backup block 578-591 in Defaults, rows below 576 sit 17 lower)

| Lines | Section | Key ids |
|---|---|---|
| 3-16 | head | fonts 10, `styles.css?v=39` (14), JSZip 3.10.1 with SRI, deferred (15) |
| 24-48 | title block, tab bar | `title-date` 31, `account-pill` 32; `.layers` tablist 40, `button.layer[data-pane]` |
| 51-246 | `pane-calc` (01 Estimate) | `editing-banner` 52, `onboard-card` 57, dropzone 80, Print 89, Filaments 140, Add-ons 150, BOM 181, Breakdown 200, `reset-quote` 237 |
| 248-335 | `pane-spools` 248, `pane-printers` 277, `pane-products` 306 | `*-count`, `*-form-container`, `*-grid` |
| 338-598 | `pane-settings` (05 Defaults) | group block 339, defaults 416, marketplace 497 (`marketplace-custom` 517), business 553, formula 576 |
| 600-626 | `pane-history` (06 Archive) | `archive-filter` 608, `history-list` 620 |
| 628 | footer | |
| 635-710 | account modal, sticky total | `auth-signin` 649, `auth-signedin` 688, `sticky-total` 707 |
| 712-804 | help modal | static text, formula 759 |
| 806-820 | toast (role=status), picker overlay 808, `spool-list` datalist 818, `main.js?v=39` 837 | |

**styles.css** (2406 lines; `.backup-note` 669, rows below 668 sit 10 lower)

| Lines | Section |
|---|---|
| 3-76 | `:root` tokens |
| 77-156 | reduced motion, reset, page frame, focus ring 92 |
| 157-305 | title block, layer tabs 228 (help slot 274) |
| 306-524 | drawing block 306, fields 371, filament rows 418, buttons 463 (`btn-quiet` 494) |
| 525-704 | breakdown, dropsheet 602, select 659, formula 668, empty state 682 |
| 705-932 | history items, toast 768, picker overlay 834 |
| 933-1135 | spool/printer cards, spool picker 1108 |
| 1136-1346 | print link, add-details disclosure 1165, photos 1195 |
| 1347-1541 | BOM 1347 (700 px media 1420), editing banner 1427, target compare 1486, edit hint 1516 |
| 1542-1763 | modal, account/group 1629, activity feed 1736 |
| 1764-1966 | footer, printer pick row 1782, sticky total 1847, flash 1904, callouts 1919, sync indicator 1952 |
| 1967-2297 | onboarding, archive filter 2061, help modal 2099, tooltip 2215, pick chip 2286 |
| 2298-2396 | responsive: 721-1200 px (2299), 720 px (2310), 420 px (2363) |

**deploy.yml** (48 lines): triggers 3-5, SFTP step 16, the hand-maintained put list 26-44 (19 files).
