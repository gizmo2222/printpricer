# Doc map

`CLAUDE.md` points here. Search this file for a symbol or heading, then read that line range.

## Doc map

Line numbers are as of the phase 9 refresh (2026-11-08), taken from a symbol index of the code. Ranges are
`start-end` for top-level functions; single numbers are where a symbol or block starts.

### Core: `printpricer/js/`

**main.js** (751 lines) — entry point; imports every module, wires the Estimate sheet, initial render.

| Lines | Symbol | Note |
|---|---|---|
| 3-18 | imports | all `?v=78` |
| 20-28 | title-block date | sets `#title-date` |
| 31 | tabs | `initTabs`, `onPaneShow`, `hideStickyTotal` 31 |
| 39-46 | `initPickerOverlay` 40, `initCommaNote` 43, `migrateLegacySinglePrinter` 46 | before printer UI |
| 53-60 | file dropzone | `fileGen` 53, `MAX_FILE_BYTES` 54, `fileGrams` 59 and `fileTime` 60 (what the last file put on the sheet, B35) |
| 62-142 | `handleFile` | exported; parses gcode/3mf/stl, fills filaments and time, says what the file did not hold |
| 149-173 | `platesList`, `plateSet` 150, `showPlates` 152, `countPlates` 169 | B49: line and ticks under the drop zone; a tick recounts only what the file put on the sheet |
| 161-203 | defaults form | save-settings 164, reset-settings 195 |
| 303-339 | backup and restore | `refreshAfterRestore` 303, `restoreFromFile` 317 |
| 262-290 | time fields, rush, notes, target price | write `addons`, recalc |
| 292-480 | photos | `addons.photos` is source of truth |
| 392-419 | `renderPhotos` | thumbnails plus add cell; `photo:render` listeners 333 |
| 435-450 | Add details disclosure | `expandDetails` 435, `collapseDetails` 439, `maybeExpandDetails` 443 |
| 453-459 | `movePhoto` | reorder |
| 371-480 | photo click 371, keys 402, drag 429 | delegated on `#photo-row` |
| 481-491 | add-ons inputs | labour, packaging, shipping |
| 492-572 | BOM rows | `addons.bom` is source of truth; `bom:render` 568 |
| 593-598 | `updateBomCollapseState` | collapses when empty |
| 600-616 | `renderBomRows` | |
| 618-640 | `wireBomEvents` | delegated input/remove |
| 642-651 | `addBomRowAndFocus` | |
| 573-582 | save-as-product, update-product, print-estimate buttons | |
| 584-589 | marketplace dropdown | toggles `#marketplace-custom` |
| 590-606 | auth UI, module inits, onboarding, help, `initSharedQuote` 605 | |
| 607-640 | keyboard shortcuts | Ctrl+P print, Ctrl+Enter save quote, 1-6 tabs, Alt+Z undo |
| 591-593 | `initAuthUI`, `updateAccountUI`, `renderGroupSection` | pill reads "Connecting…" until the SDK settles |
| 641-657 | initial render, deferred `startAuthListener` 657 | `initStickyTotal` 650; B23: SDK loads after first paint (rAF, then timeout 0) |

**state.js** (188 lines) — keys, constants, defaults, presets, shared mutable state.

| Lines | Symbol | Note |
|---|---|---|
| 10 | storage key constants | `printpricer:*`, `LOW_STOCK_THRESHOLD = 50`; `JOB_DETAILS_KEY` is per device (B43) |
| 18-26 | `MARKETPLACE_PRESETS` | listingFee (per unit), txnPct, paymentPct, paymentFlat; eBay also lowFlat up to lowUpTo; US rates, dated in `index.html` |
| 28-36 | `FIREBASE_CONFIG`, `CLOUD_ENABLED` | public config |
| 38-73 | `defaultSettings` | |
| 76-79 | `MATERIALS` | |
| 82-120 | `PRINTER_PRESETS` | grouped, with watts |
| 126-135 | `settings`, `loadSettings` | merge localStorage over defaults |
| 138-155 | `state`, `isInCloudMode` | user, groupId, syncGen, pending, syncError, isApplyingRemote |
| 158-188 | `filaments`, `addons` | per-estimate rows and add-ons |

**storage.js** (250 lines) — localStorage per collection plus diff push to Firestore, JSON backup (172-240:
`BACKUP_PARTS` 174, `buildBackup` 184, `parseBackup` 192, `describeBackup` 225, `restoreBackup` 232).

| Lines | Symbol | Note |
|---|---|---|
| 16-23 | `readJson` | |
| 25-28 | `loadHistory/Spools/Printers/Products` | |
| 30-50 | `loadActivePrinterId`, `saveActivePrinterId`, `loadJobDetails` 39, `saveJobDetails` 42, `getActivePrinter` 46 | per device; job details = may customers see printer, grams and print time (B43) |
| 54-65 | `bumpPending`, `syncFailText` | sync indicator |
| 69-76 | `writeLocal` | catches quota errors |
| 79-89 | `failedIds`, `settingsFailed`, `failedTotal`, `failedSet` | per-doc push failures |
| 92-98 | `saveSettings` | also `groups/{gid}/settings/main` |
| 116-148 | `pushDiff` | per-doc set/delete |
| 151-158 | `makeCollectionSaver`, `saveSpools/History/Printers/Products` | archive saver is `saveHistory` |
| 153-160 | `seedGroupCollection(name, data, gid)` | full write for a new group |

**ui.js** (368 lines) — focus trap, errors, toasts, picker overlay, tabs, sync indicator. Imports nothing.

| Lines | Symbol | Note |
|---|---|---|
| 5-34 | `FOCUSABLE`, `focusables`, `trapFocus` 13, `focusFirstIn` 30 | modal focus handling |
| 37-56 | `friendlyError` | Firebase codes to plain text |
| 63-83 | `toast` | |
| 97-157 | `toastWithUndo` | 5 s window and "Undo" unless told otherwise, Alt+Z; closes before it calls `undoFn`, so a toast from there stays |
| 161-164 | `pickerSwatch` | local colour check |
| 169-237 | `openPicker` 169, `closePicker` 213, `initPickerOverlay` 224 | |
| 269-287 | `initCommaNote` | note at a number field when a typed comma does not work (B46); the key after the comma decides, the value is never changed; `hideCommaNote` also runs on a tab switch |
| 291-328 | `onPaneShow` 291, `initTabs` 293, `activePane` 322, `switchToPane` 326 | arrow-key tablist |
| 335-368 | `updateSyncIndicator` | Synced flash, error state |

**utils.js** (276 lines) — pure helpers. Imports nothing.

| Lines | Symbol | Note |
|---|---|---|
| 3-36 | `num`, `fmt` | |
| 38-58 | `escapeHtml` 38, `safeColor` 49, `safeImageSrc` 55 | output sanitising |
| 60-77 | `formatHours`, `parseTimeStr` | |
| 83-102 | `rafDebounce`, `splitHours` 99 | |
| 107-113 | `SPOOL_LOG_MAX`, `logSpoolChange` | adds a dated line to a spool's `refillHistory`, last 200 kept (B50) |
| 118-129 | `generateJoinCode` | |
| 133-163 | `toCsv`, `downloadFile` 154 | formula-escaped cells |
| 216-258 | `resizeImageToDataUrl` | JPEG, 800 px default |

**calc.js** (486 lines) — cost pipeline and breakdown.

| Lines | Symbol | Note |
|---|---|---|
| 15-32 | `lastValues`, `setValue` | flashes changed `bd-*` cells |
| 44-61 | `computeFees` | exported; marketplace fee for a price and a quantity; `flatFee` picks eBay's small-order fee, for `breakEvenPrice` too |
| 88-98 | `priceEarns` | exported; what an order earns at a price: fees, net, profit, share of the price, profit per hour; used by `computeCost` and the target row |
| 101-136 | `pos` 101, `computeCost` 132 | pure cost chain from plain inputs and `settings`; shared with products |
| 245-349 | `recalc` | reads DOM, filaments, addons, active printer; calls `computeCost` |
| 352-398 | `updateBlockCallouts` | block header callouts |
| 414-430 | `updateStickyTotal` 414, `initStickyTotal` 422 | IntersectionObserver on `.total-stamp` |
| 443-486 | `loadSettingsToForm` | fills `s-*` inputs |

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

**spools.js** (663 lines) — spool inventory, weighing, log of changes (B50), forecast, CSV import.

| Lines | Symbol | Note |
|---|---|---|
| 16-22 | `normalizeSpoolInput` | |
| 33-60 | `weighSpool` 33, `SPOOL_LOG_WORDS` 53, `spoolLogLine` 56 | scale reading to grams left; one log line as HTML (B50) |
| 110-269 | CSV import: `MAX_CSV_BYTES` 110, `MAX_CSV_ROWS` 111, `parseCsv` 114, `CSV_ALIASES` 134, `SPOOL_EXPORTS` 149, `exportFigures` 174, `spoolManagerRows` 185 (Spoolman and SpoolManager files, B42), `parseSpoolCsv` 196, `importSpoolsFromFile` 248 | names cut to 200 for the rules |
| 275 | edit state, `getEditingSpoolId` 275 | |
| 277-389 | `renderSpools` | |
| 393-419 | `DAY_MS`, `forecastSpoolDays` 394 | 30-day burn rate from archive |
| 421-647 | `buildSpoolForm` | add/edit form; the last thing typed wins between Remaining and the scale; an untouched Remaining keeps the count as it is at save |
| 649-663 | `initSpoolsUI` | import button and hidden file input |

**printers.js** (500 lines) — printer CRUD, legacy migration, active printer.

| Lines | Symbol | Note |
|---|---|---|
| 19 | edit state, `getEditingPrinterId` 19 | |
| 21-42 | `migrateLegacySinglePrinter` | one-time |
| 44-120 | `nonNeg`, `optNonNeg`, `normalizePrinterInput` 48, `activateIfNoneActive` 109, `printerRateBits` 114 | |
| 122-144 | `updateActivePrinterDisplay` | |
| 146-277 | `renderPrinters` | |
| 292-466 | `buildPrinterForm` | uses `PRINTER_PRESETS` |
| 468-500 | `initPrintersUI` | |

**products.js** (855 lines) — product catalog, edit mode, print sheets, CSV.

| Lines | Symbol | Note |
|---|---|---|
| 30-52 | edit-mode state and UI | `findProduct` 30, `getEditingProductId` 34, `clearEditingMode` 38, `setEditingMode` 45, banner 54, buttons 67 |
| 82-89 | `productDisplayPrice` | |
| 91-185 | `renderProducts` | |
| 189-264 | `spoolIdByName`, `loadProductIntoEstimate` 197 | |
| 273-288 | `checkProductSize` | 700 KB warn, 950 KB cloud limit |
| 293-350 | `saveEstimateAsProduct` | update or create |
| 357-360 | `computeProductTotals` | via `computeCost` |
| 372-386 | `computeProductBreakdown` | `computeCost` plus printer and target delta; `rush` only comes from the unsaved estimate |
| 410-452 | `printProduct` 410, `printEstimate` 424 | |
| 457-666 | `printSpecSheet` | every figure is for the whole order; above quantity 1 the headings name it (B36) |
| 718-799 | `printProductCatalog` | time, grams and target are for all units; printer, time and grams only when `loadJobDetails()` (B43) |
| 803-843 | `localYmd` 803, `exportProductsCsv` 807 | figures cover the units in the last column, `quantity`; labour and shipping once |
| 845-855 | `initProductsUI` | |

**archive.js** (797 lines) — quote history, B18 dashboard, stamp and archive, CSV, print.

| Lines | Symbol | Note |
|---|---|---|
| 14-60 | `lastStampAt` 14 (double-tap debounce), `applyFilter` 30, `rebuildMonthDropdown` 48 | |
| 96-227 | dashboard: `entryKwh` 96, `entryNet` 102, `summarizeArchive` 115, `monthLabel` 167, `dashboardChart` 173, `renderDashboard` 195 | last 12 local months, kWh = electricity / snapshot $/kWh; once one of them is won (`isWon`), only won ones count and `open` holds the rest (B41) |
| 229-336 | `renderHistory` | calls `renderDashboard` before its early returns; per-row Share link button `data-share` calls `copyShareLink` |
| 338-408 | `applyEntryToSheet` 338, `loadFromHistory` 383, `cloneFromHistory` 392, `deleteFromHistory` 401 | |
| 418-464 | `gramsToPutBack` 418, `gramsPhrase` 440, `offerGramsBack` 447 | after a delete: "Put it back" toast; `taken` per row, older entries grams × quantity up to a full spool; skips a spool refilled, weighed or typed since |
| 466-532 | `initArchive` | save-quote, reset, filters, CSV |
| 534-708 | `stampAndArchive` | deducts spools, logs it on each (B50) and keeps what it took in `filaments[i].taken`, undo toast, low-stock and short-stock warning |
| 710-716 | `localYm`, `localYmd` | local-time month and day keys |
| 718-768 | `exportArchiveCsv` | |
| 770-797 | `printQuote` | popup CSS only; body comes from `quoteBodyHtml(quotePayload(e))` in share.js |

**share.js** (292 lines) — B20 shareable read-only quote link in the URL fragment (`#quote=` plus base64url JSON,
never sent to a server, no customer name). `quotePayload` (customer-facing keys only; no printer, hours or grams unless `loadJobDetails()`, B43), `encodeQuote`,
`decodeQuote` (validates untrusted input, null on anything malformed, 16 KB cap), `shareLink`, `quoteBodyHtml`
(one builder for the print popup and the link view; the payload holds one unit's hours and grams, so it multiplies by `qty`), `copyShareLink` (clipboard, prompt fallback),
`initSharedQuote` (on load and `hashchange`; fills `#shared-quote-body`, toggles `body.is-shared-quote`), `nameAddress` (B48: the canonical link, only on the `www` host and only while no quote is open).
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

**firestore.rules** (388 lines; optional fields added 2026-12-04 for B1 and 2026-12-23 for B38 and B40)

| Lines | Symbol | Note |
|---|---|---|
| 3-23 | header comment | data model and join-code mechanism |
| 28-78 | helpers | `signedIn`, `tokenEmail` 33, `groupPath` 37, `groupData` 41, `isMember` 45, `isGroupOwner` 49, `isCode` 53, `str` 58, `strOrNum` 63, `ymdOrBlank` 68, `listMax` 72, `validName` 76 |
| 84 | `users/{uid}` | owner only, no anonymous |
| 96 | `joinCodes/{code}` | get only; create via getAfter |
| 120-201 | `groups/{gid}` | `changed` 134, `emailsChanged` 137, `wasMember` 141, `ownerUpdate` 148, `memberUpdate` 162, `leaving` 173, `joining` 185 |
| 202-282 | sub-collections | `okId` 209, spools 213 (`validSpool` 217), printers 239 (`validPrinter` 243), products 257 (`validProduct` 262) |
| 283-321 | `validArchive` 287, `archive/{id}` 312 | owner-only update, except `status` |
| 323-366 | `validSettings` 327, `settings/{id}` 363 | only doc `main` |
| 368-384 | `activity/{id}` 371 | self-authored create, owner delete |

**rules-tests/rules.test.js** (776 lines): `seed` 55, `joinBatch` 75, `rotateBatch` 81, describes users 92,
joinCodes 139, groups 195, `crud()` 259, legacy product photo 310, archive 314, settings 349, activity 387,
hole 1-7 regressions 419-574, phase 4 hardening 575, backlog B1 fields 656, B38 and B40 fields 707, B8 status 747. **tests/rules-api.mjs** (171 lines): fixtures 7-25,
case builder `t()` 28, cases about 35-145, API call 146-171. **docs/RULES-REVIEW.md** (263 lines): findings
1-9 at 26-135, deploy order 136, automated checks 143, manual 179, phase 4 changes 219, backlog B1 233, B38 and B40 250.

**docs/research.md** (354 lines, 2026-12-23): summary 16, comparables 33, what customers say 60, makers 97, already ahead 120, ranked features 142 (table 146-179, how to build R19-R34 181-229), do not build 242, pricing 285, open questions 317 (decisions for Nick 333), gaps 343. Evidence in **docs/research/**: `log.md` (one entry per run), `check.md` (verdicts 15, design for the two new stored fields 58, the session's own checks 393), `brief.md`, `previous-report.md` (2026-11-08, R1-R18) and 40 notes files, one per search worker.

### Parser

**parser.js** (773 lines) — G-code, binary G-code, 3MF and STL to `{hours, filaments[]}`.

| Lines | Symbol | Note |
|---|---|---|
| 29-39 | `RE_*`, size caps (`MAX_GCODE_BYTES`, `MAX_XML_BYTES`, `MAX_PLACEMENTS`, `MAX_PLATES`) 29, `attrOf` 35 | non-backtracking attribute reads |
| 42-66 | `metadataValue`, `filePaths` 55, `filamentRow` 56, `filamentLabel` 57, `readEntry` 59 | capped zip reads |
| 75-87 | `GCODE_HEAD/TAIL`, `lineWindow` 75 | head 16 KB, tail 64 KB, plus 64 KB before a config marker |
| 89-140 | `parseGcode` | `=` lines first, then Bambu's colon lines, then Cura |
| 148-163 | `BAMBU_CONFIG`, `bambuWeights` 150 | B35: raw Bambu / QIDI Studio header; slots from `; filament:`, material from `filament_type` |
| 173-202 | `BGCODE_ERROR`, `parseBgcode` 175 | B45: PrusaSlicer `.bgcode`; plain printer and print blocks only, compressed ones skipped; figure lines go through `parseGcode` |
| 207-259 | `slicerFigures` 207, `parseWarnings` 226 | B33 cross-checks, plate by plate when there are several |
| 264-289 | `MATERIAL_DENSITY`, `curaWeights` 269 | Cura length to grams |
| 293-405 | `parse3mf` | five strategies: slice_info 304, plate json 329, embedded gcode 352, Prusa config 366, geometry 378; `plates[]` only with two or more sliced plates (B49) |
| 411-451 | `parsePlateBody`, `plateMassG` 438, `sumPlates` 443 | one plate as `{ name, hours, filaments }`; the sum has one row per material and colour |
| 457-488 | `transformScale`, `meshVolumeMm3` 468, `triArea` 481 | |
| 490-539 | `readPartExtruderMap`, `readFilamentLabelsFromZip` 519 | |
| 543-554 | `massAndHours` | shared 3MF and STL maths: volume x density x fill, hours from active printer |
| 556-722 | `estimateFromGeometry` | 3MF volume per colour; calls `massAndHours` |
| 732-773 | `parseStl` 732 | bare STL, binary or ASCII, mm; caps 10M triangles |

### Tests: `tests/`

Helpers: `setup.js` (33 lines; resolve hooks to about 30, JSZip global 33). `helpers/env.js` (123):
`makeElement` 18, `el` 66, `elHandlers` 72, `fire(id, type, ev)` 79, `resetElListeners` 89, `resetEnv` 92,
fake `localStorage` 97, `docHandlers` 106, `document` 108, `window` 122, rAF 123. `helpers/reset.js` (32):
`resetApp` 9, `setPrinters` 23, `enterCloudMode` 29. `stubs/firebase.js` (19, no-op SDK, `stubCalls` counts, `__firebaseStubFail` flag, including
query/orderBy/limit). `stubs/jszip.js` (95, class at 61). `fixtures/` holds 30 `.3mf`/`.gcode` files and
`make-3mf.js` (manual generator; run by hand, commit output). Each test file runs in its own process.

| Test file | Lines | Tests | Covers |
|---|---|---|---|
| `archive.test.js` | 352 | 22 | stamp, CSV, apply entry, short-stock toast |
| `archive.render.test.js` | 988 | 68 | history list, filters, print quote, archive-double-tap |
| `archive.dashboard.test.js` | 207 | 14 | `summarizeArchive` months, kWh, net, printers, quotes not won yet; `renderDashboard` |
| `auth-ui.test.js` | 682 | 57 | account modal, group section, busy states |
| `calc.test.js` | 690 | 73 | `computeCost`, `recalc`, fees, target price, callouts |
| `filaments.test.js` | 102 | 3 | rows |
| `filaments.more.test.js` | 369 | 26 | render, picker, undo, spool shortfalls |
| `firebase.test.js` | 71 | 3 | cloud off |
| `firebase.load.test.js` | 70 | 6 | B23 lazy load: loading state, memoized, sign-in waits, UI refresh |
| `firebase.loadfail.test.js` | 46 | 4 | B23 blocked SDK: `cloudLoadFailed`, pill, sign-in error |
| `dropzone.test.js` | 41 | 5 | B24 privacy line inside the dropzone label; B47 the file field is reachable by Tab and rings the zone |
| `jszip.cdn.test.js` | 21 | 2 | B25 JSZip 3.10.2 tag and SRI hash |
| `firebase.sdk.test.js` | 45 | 3 | B23 step 2: SDK pinned to 13.x, multi-tab offline cache, memory-cache fallback |
| `firebase.sync.test.js` | 708 | 46 | fake `onSnapshot` registry, groups, join, rotate, leave |
| `main.test.js` | 96 | 8 | `handleFile` |
| `bambu-raw.test.js` | 188 | 15 | B35 raw Bambu and QIDI Studio headers, what a file without time or weight clears |
| `bgcode.test.js` | 198 | 15 | B45 binary G-code built from the published layout, cut and damaged files |
| `backup.test.js` | 133 | 12 | build, parse, restore, cloud push |
| `main.ui.test.js` | 739 | 65 | photos, BOM, shortcuts, defaults form, backup buttons |
| `parser.test.js` | 425 | 54 | gcode, sliced 3mf, geometry, bad input |
| `printers.test.js` | 157 | 13 | migration, normalise, active display |
| `printers.render.test.js` | 533 | 38 | list and form |
| `products.test.js` | 298 | 27 | totals, breakdown, parity with `recalc`, size check |
| `products.render.test.js` | 911 | 64 | catalog, edit mode, print sheets, CSV |
| `security.cloud.test.js` | 101 | 7 | listener errors, activity limit |
| `security.inventory.test.js` | 234 | 19 | XSS in spool/printer/product cards |
| `security.parser.test.js` | 118 | 10 | ReDoS, DAG, zip-bomb and STL caps |
| `stl.test.js` | 110 | 12 | `parseStl` binary and ASCII, detection, errors, `handleFile` .stl |
| `security.sheet.test.js` | 145 | 13 | print popups, CSV injection, share-quote XSS |
| `quote.test.js` | 200 | 15 | B5 printed quote: `validDays`, customer only on print, terms, stamp/load/reset, CSV columns |
| `share.test.js` | 391 | 32 | payload keys, encode/decode validation, `quoteBodyHtml` escaping, copy + prompt fallback, `initSharedQuote`, canonical link and head texts (B48) |
| `spools.test.js` | 209 | 20 | `forecastSpoolDays`, normalise |
| `spools.render.test.js` | 759 | 55 | list and form |
| `spools.import.test.js` | 295 | 30 | CSV parse, header aliases, import, undo, cloud push |
| `state.test.js` | 111 | 9 | defaults, `loadSettings`, `isInCloudMode` |
| `storage.test.js` | 52 | 2 | savers |
| `storage.more.test.js` | 358 | 30 | `pushDiff`, failures, quota |
| `maintenance.test.js` | 110 | 11 | B21 printer hours from the archive, service status, Mark serviced |
| `spool-details.test.js` | 55 | 5 | B22 detail cleaning, stock value, dried age, CSV vendor/location |
| `crosscheck.test.js` | 95 | 11 | B33 slicer cost/length/volume lines, `parseWarnings`, red toast |
| `ui.test.js` | 17 | 1 | toast |
| `ui.more.test.js` | 688 | 51 | picker, tabs, focus trap, sync indicator |
| `utils.test.js` | 439 | 56 | one describe per helper |

Line coverage is about 99%, branches about 90% (`--experimental-test-coverage`).

### Front end

**index.html** (866 lines; B20 `#shared-quote` section 742-749 before `sticky-total` (now 750), rows below 742 sit 8 lower; B2 Backup block 578-591 in Defaults, rows below 576 sit 17 lower; B10 Spools toolbar 255-262, rows below 262 sit 4 more lower)

| Lines | Section | Key ids |
|---|---|---|
| 3-43 | head | title, description and `og:` tags 7-14 (B48, no `og:url` on purpose), fonts 17, `styles.css?v=78` (21), modulepreload links (B26) 25-41, JSZip 3.10.2 with SRI, deferred (42) |
| 24-48 | title block, tab bar | `title-date` 31, `account-pill` 32; `.layers` tablist 40, `button.layer[data-pane]` |
| 51-246 | `pane-calc` (01 Estimate) | `editing-banner` 52, `onboard-card` 57, dropzone 80, Print 89, Filaments 140, Add-ons 150, BOM 181, Breakdown 200, `reset-quote` 237 |
| 248-335 | `pane-spools` 248, `pane-printers` 277, `pane-products` 306 | `*-count`, `*-form-container`, `*-grid` |
| 338-598 | `pane-settings` (05 Defaults) | group block 339, defaults 416, marketplace 497 (`marketplace-custom` 517), business 553, formula 576 |
| 600-626 | `pane-history` (06 Archive) | B18 `archive-dashboard` block 627-634 (`archive-dashboard-body` 633), then `archive-filter` 643, `history-list` 655 |
| 628 | footer | |
| 635-710 | account modal, sticky total | `auth-signin` 649, `auth-signedin` 688, `sticky-total` 707 |
| 712-804 | help modal | static text, formula 759 |
| 806-820 | toast (role=status), picker overlay 808, `spool-list` datalist 818, `main.js?v=78` 841 | |

**styles.css** (2556 lines; B20 shared-quote block 2527-2556 at the end; `.backup-note` 669, rows below 668 sit 10 lower; B9 `.spool-short-tag` 449-461, B10 `.spool-toolbar-actions` 971, rows below 448 sit 13 lower)

| Lines | Section |
|---|---|
| 3-76 | `:root` tokens |
| 77-156 | reduced motion, reset, page frame, focus ring 92 |
| 157-305 | title block, layer tabs 228 (help slot 274) |
| 306-524 | drawing block 310, fields 375, `.check` 424 (tick box with text, B43), filament rows 442, buttons 499 (`btn-quiet` 533) |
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
