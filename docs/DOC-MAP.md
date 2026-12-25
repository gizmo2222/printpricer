# Doc map

`CLAUDE.md` points here. Search this file for a symbol or heading, then read that line range.

## Doc map

Line numbers are as of 2026-12-25 (cache-bust 84), checked against a symbol index of the code. Ranges are
`start-end` for top-level functions; single numbers are where a symbol or block starts.

### Core: `printpricer/js/`

**main.js** (775 lines) — entry point; imports every module, wires the Estimate sheet, initial render.

| Lines | Symbol | Note |
|---|---|---|
| 3-18 | imports | all `?v=84` |
| 20-28 | title-block date | sets `#title-date` |
| 30-37 | tabs | `initTabs` 30, `hideStickyTotal` 31 |
| 39-49 | `initPickerOverlay` 40, `initCommaNote` 43, `initFieldHints` 46 (B55), `migrateLegacySinglePrinter` 49 | before printer UI |
| 51-64 | file dropzone | `fileGen` 56, `MAX_FILE_BYTES` 57, `MAX_FILAMENTS` 58, `fileGrams` 63 and `fileTime` 64 (what the last file put on the sheet, B35) |
| 66-149 | `handleFile` | exported; parses gcode/3mf/stl, fills filaments and time, says what the file did not hold |
| 151-232 | `platesList` 156, `plateSet` 157, `showPlates` 159, `countPlates` 176 | B49: line and ticks under the drop zone; a tick recounts only what the file put on the sheet |
| 234-256 | `fileInput` change 234, `dropzone` drop 245 | a file dropped anywhere else is ignored |
| 258-309 | defaults form | `save-settings` 261, `reset-settings` 300; both call `applyDefaultCost` and `showSettings` 295 (form, printer line, spool suggestions) |
| 311-375 | backup and restore | `localYmd` 315, `refreshAfterRestore` 320, `restoreFromFile` 335, `backup-download` 365, `backup-restore` 370 |
| 377-405 | time fields, quantity, rush, notes, target price, customer | write `addons`, recalc |
| 407-594 | photos | `addons.photos` is source of truth |
| 416-443 | `renderPhotos` | thumbnails plus add cell; `photo:render` listeners 448 |
| 451-474 | Add details disclosure | `expandDetails` 459, `collapseDetails` 463, `maybeExpandDetails` 467 |
| 477-483 | `movePhoto` | reorder |
| 486-591 | photo click 486, keys 517, drag 543 | delegated on `#photo-row` |
| 596-605 | add-ons inputs | `addon-labor` 597, `addon-packaging` 600, `addon-shipping` 603 |
| 607-688 | BOM rows | `addons.bom` is source of truth; `bom:render` 683 |
| 617-622 | `updateBomCollapseState` | collapses when empty |
| 624-640 | `renderBomRows` | |
| 642-664 | `wireBomEvents` | delegated input/remove |
| 666-675 | `addBomRowAndFocus` | |
| 690-699 | sheet buttons | `save-as-product` 691, `update-product` 694, `print-estimate` 697 |
| 701-705 | marketplace dropdown | toggles `#marketplace-custom` |
| 707-710 | `initAuthUI` 708, `updateAccountUI` 709, `renderGroupSection` 710 | pill reads "Connecting…" until the SDK settles |
| 712-722 | module inits | `initSpoolsUI` 713 to `initProductsUI` 717, `initOnboarding` 720, `initHelp` 721, `initSharedQuote` 722 |
| 724-757 | keyboard shortcuts | Ctrl+P print, Ctrl+Enter save quote, 1-6 tabs, Alt+Z undo |
| 759-775 | initial render, deferred `startAuthListener` 775 | `resetFilaments` 763, `initStickyTotal` 768; B23: SDK loads after first paint (rAF, then timeout 0) |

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

**storage.js** (325 lines) — localStorage per collection plus diff push to Firestore, JSON backup (233-313:
`BACKUP_PARTS` 242, `buildBackup` 257, `parseBackup` 265 (refuses a name, list or map of the wrong kind, `fits` 240), `describeBackup` 298, `restoreBackup` 309, all of it or nothing).

| Lines | Symbol | Note |
|---|---|---|
| 16-23 | `readJson` | |
| 25-28 | `loadHistory/Spools/Printers/Products` | |
| 30-49 | `loadActivePrinterId`, `saveActivePrinterId`, `loadJobDetails` 39, `saveJobDetails` 42, `getActivePrinter` 45 | per device; job details = may customers see printer, grams and print time (B43) |
| 53-64 | `bumpPending`, `syncFailText` | sync indicator |
| 75-110 | `writeAll` 75, `pushAll` 95, `commit` 102 | a change is `{ key, text, push }`; `writeAll` stores all of them, or none and throws; `commit` adds the toast and pushes once everything is stored |
| 113-123 | `failedIds`, `settingsFailed`, `failedTotal`, `failedSet` | per-doc push failures |
| 126-135 | `settingsChange` 126, `saveSettings` 133 | also `groups/{gid}/settings/main` |
| 153-185 | `pushDiff` | per-doc set/delete |
| 189-205 | `makeCollectionSaver`, `saveSpools/History/Printers/Products` | archive saver is `saveHistory`; `save.change(list)` gives the change without storing it |
| 212-214 | `saveHistoryAndSpools` | stamp, its undo, "Put it back": both lists or neither; pushes to the group after both writes |
| 219-226 | `seedGroupCollection(name, data, gid)` | full write for a new group |

**ui.js** (404 lines) — focus trap, errors, toasts, picker overlay, tabs, sync indicator. Imports nothing.

| Lines | Symbol | Note |
|---|---|---|
| 5-34 | `FOCUSABLE`, `focusables`, `trapFocus` 13, `focusFirstIn` 30 | modal focus handling |
| 37-56 | `friendlyError` | Firebase codes to plain text |
| 63-84 | `toast` | goes after 1.8 s or the `ms` given; an error stays until it is clicked |
| 97-99 | `closeUndo` | exported; ends an open Undo offer without a word, for a change that would make it wrong (a plate tick) |
| 103-163 | `toastWithUndo` | 5 s window and "Undo" unless told otherwise, Alt+Z; closes before it calls `undoFn`, so a toast from there stays |
| 167-170 | `pickerSwatch` | local colour check |
| 175-243 | `openPicker` 175, `closePicker` 219, `initPickerOverlay` 230 | |
| 275-293 | `initCommaNote` | note at a number field when a typed comma does not work (B46); the key after the comma decides, the value is never changed; `hideCommaNote` also runs on a tab switch |
| 300-323 | `initFieldHints` | B55: Tab opens the hint of a field (`.hint-open` on its box or label); the first character, Escape or leaving closes it, and that Escape does nothing else |
| 327-364 | `onPaneShow` 327, `initTabs` 329, `activePane` 358, `switchToPane` 362 | arrow-key tablist |
| 371-404 | `updateSyncIndicator` | Synced flash, error state |

**utils.js** (285 lines) — pure helpers. Imports nothing.

| Lines | Symbol | Note |
|---|---|---|
| 3-45 | `num`, `toCents` 22, `fmt` 33 | `toCents` is the one rounding rule for money, half up on the decimals as written (B52) |
| 47-67 | `escapeHtml` 47, `safeColor` 58, `safeImageSrc` 64 | output sanitising |
| 69-86 | `formatHours`, `parseTimeStr` | |
| 92-111 | `rafDebounce`, `splitHours` 108 | |
| 116-122 | `SPOOL_LOG_MAX`, `logSpoolChange` | adds a dated line to a spool's `refillHistory`, last 200 kept (B50) |
| 127-138 | `generateJoinCode` | |
| 142-172 | `toCsv`, `downloadFile` 163 | formula-escaped cells |
| 225-267 | `resizeImageToDataUrl` | JPEG, 800 px default |

**calc.js** (497 lines) — cost pipeline and breakdown.

| Lines | Symbol | Note |
|---|---|---|
| 15-32 | `lastValues`, `setValue` | flashes changed `bd-*` cells |
| 44-61 | `computeFees` | exported; marketplace fee for a price and a quantity; `flatFee` picks eBay's small-order fee, for `breakEvenPrice` too |
| 88-98 | `priceEarns` | exported; what an order earns at a price: fees, net, profit, share of the price, profit per hour; used by `computeCost` and the target row |
| 101-136 | `pos` 101, `computeCost` 132 | pure cost chain from plain inputs and `settings`; shared with products |
| 251-262 | `targetLine` | exported; the one line about a target price (profit, share, per hour, fees), on the sheet and the printed estimate |
| 264-360 | `recalc` | reads DOM, filaments, addons, active printer; calls `computeCost` |
| 363-409 | `updateBlockCallouts` | block header callouts |
| 425-441 | `updateStickyTotal` 425, `initStickyTotal` 433 | IntersectionObserver on `.total-stamp` |
| 454-497 | `loadSettingsToForm` | fills `s-*` inputs |

**filaments.js** (251 lines) — filament rows on the Estimate sheet.

| Lines | Symbol | Note |
|---|---|---|
| 11-56 | `defaultCost`, `newFilament` 14, `resetFilaments` 23, `applyDefaultCost` 33, `setFilaments` 46, `findSpoolByName` 51 | `applyDefaultCost`: a changed default goes to rows without a cost and to a row nobody typed in; called by the defaults form, a restore and the settings listener |
| 60-90 | `spoolShortfalls` 60, `shortText` 77, `updateShortages` 80 | grams needed vs left per spool; also used by archive |
| 93-127 | `spoolMarks`, `removeLabel` 103, `applyName` 108 | naming a filament updates its row in place, so the click that leaves the field still lands |
| 129-136 | `updateSpoolDatalist` | exported, used by the spools listener |
| 138-198 | `renderFilaments` | `.is-short` row, `.spool-short-tag`; × and PICK read the index from the button, not from `e.target` |
| 200-217 | `removeFilamentWithUndo` | |
| 219-251 | `openSpoolPicker` 219, `initFilamentsUI` 245 | low-stock aware |

### Layers (tabs): `printpricer/js/`

**spools.js** (671 lines) — spool inventory, weighing, log of changes (B50), forecast, CSV import.

| Lines | Symbol | Note |
|---|---|---|
| 16-22 | `normalizeSpoolInput` | |
| 33-60 | `weighSpool` 33, `SPOOL_LOG_WORDS` 53, `spoolLogLine` 56 | scale reading to grams left; one log line as HTML (B50) |
| 110-272 | CSV import: `MAX_CSV_BYTES` 110, `MAX_CSV_ROWS` 111, `parseCsv` 114, `CSV_ALIASES` 135, `SPOOL_EXPORTS` 150, `exportFigures` 175, `spoolManagerRows` 186 (Spoolman and SpoolManager files, B42), `parseSpoolCsv` 198, `importSpoolsFromFile` 250 | names cut to 200 for the rules |
| 278 | edit state, `getEditingSpoolId` 278 | |
| 280-392 | `renderSpools` | |
| 396-422 | `DAY_MS`, `forecastSpoolDays` 397 | 30-day burn rate from archive |
| 424-655 | `buildSpoolForm` | add/edit form; the last thing typed wins between Remaining and the scale; an untouched Remaining keeps the count as it is at save; an emptied one is refused; a spool deleted meanwhile closes the form |
| 657-671 | `initSpoolsUI` | import button and hidden file input |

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

**products.js** (888 lines) — product catalog, edit mode, print sheets, CSV.

| Lines | Symbol | Note |
|---|---|---|
| 30-52 | edit-mode state and UI | `findProduct` 30, `getEditingProductId` 34, `clearEditingMode` 38, `setEditingMode` 45, banner 54, buttons 67 |
| 82-89 | `productDisplayPrice` | a target price is what the buyer pays; an estimate says "before VAT" when a rate is set |
| 93-97 | `productBuyerPrice` | B54: for the sum above the list: a target price as it is, an estimate with VAT on top |
| 99-194 | `renderProducts` | |
| 198-293 | `spoolIdByName`, `loadProductIntoEstimate` 206 | clears rush and the customer of the job before (B51); one message, which also says when the printer is gone |
| 302-317 | `checkProductSize` | 700 KB warn, 950 KB cloud limit |
| 322-379 | `saveEstimateAsProduct` | update or create |
| 386-389 | `computeProductTotals` | via `computeCost` |
| 401-411 | `computeProductBreakdown` | `computeCost` plus printer and target price; `rush` only comes from the unsaved estimate |
| 435-477 | `printProduct` 435, `printEstimate` 449 | |
| 482-698 | `printSpecSheet` | every figure is for the whole order; above quantity 1 the headings name it (B36) |
| 751-832 | `printProductCatalog` | time, grams and target are for all units; printer, time and grams only when `loadJobDetails()` (B43) |
| 836-876 | `localYmd` 836, `exportProductsCsv` 840 | figures cover the units in the last column, `quantity`; labour and shipping once |
| 878-888 | `initProductsUI` | |

**archive.js** (827 lines) — quote history, B18 dashboard, stamp and archive, CSV, print.

| Lines | Symbol | Note |
|---|---|---|
| 16-62 | `lastStampAt` 16 (double-tap debounce), `applyFilter` 32, `rebuildMonthDropdown` 50 | |
| 99-230 | dashboard: `entryKwh` 99, `entryNet` 105, `summarizeArchive` 118, `monthLabel` 170, `dashboardChart` 176, `renderDashboard` 198 | last 12 local months, kWh = electricity / snapshot $/kWh; once one of them is won (`isWon`), only won ones count and `open` holds the rest (B41) |
| 232-339 | `renderHistory` | calls `renderDashboard` before its early returns; per-row Share link button `data-share` calls `copyShareLink` |
| 341-411 | `applyEntryToSheet` 341, `loadFromHistory` 386, `cloneFromHistory` 395, `deleteFromHistory` 404 | |
| 423-487 | `gramsToPutBack` 423, `gramsPhrase` 449, `putGramsBack` 457 (also for the undo of a stamp), `offerGramsBack` 467 | after a delete: "Put it back" toast; `taken` per row, older entries grams × quantity up to a full spool; skips a spool refilled, weighed or typed since, one that has its grams back already, and one whose log no longer shows the stamp |
| 489-555 | `initArchive` | save-quote, reset, filters, CSV |
| 557-734 | `stampAndArchive` | deducts spools, logs it on each (B50) and keeps what it took in `filaments[i].taken`, undo toast (the undo redraws an open Printers tab), low-stock and short-stock warning |
| 736-742 | `localYm`, `localYmd` | local-time month and day keys |
| 744-798 | `exportArchiveCsv` | hours, grams, filaments and parts are for one unit; the last two columns, `order_hours` and `order_grams`, for the order (B53) |
| 800-827 | `printQuote` | popup CSS only; body comes from `quoteBodyHtml(quotePayload(e))` in share.js |

**share.js** (298 lines) — B20 shareable read-only quote link in the URL fragment (`#quote=` plus base64url JSON,
never sent to a server, no customer name). `quotePayload` (customer-facing keys only; no printer, hours or grams unless `loadJobDetails()`, B43), `encodeQuote`,
`decodeQuote` (validates untrusted input, null on anything malformed, 16 KB cap), `shareLink`, `quoteBodyHtml`
(one builder for the print popup and the link view; the payload holds one unit's hours and grams, so it multiplies by `qty`; the item line is the printed total less the printed shipping and tax, B52), `copyShareLink` (clipboard, prompt fallback),
`initSharedQuote` (on load and `hashchange`; fills `#shared-quote-body`, toggles `body.is-shared-quote`), `nameAddress` (B48: the canonical link, only on the `www` host and only while no quote is open).
Tests: `tests/share.test.js`, XSS case in `security.sheet.test.js`. Nothing is stored, so no rules change.

**activity.js** (30 lines): `renderActivity` 6-30. **onboarding.js** (63 lines): `onboardingComplete` 17,
`markOnboardingComplete` 21, `maybeShowOnboarding` 26, `hideOnboarding` 38, `initOnboarding` 43-63.
**help.js** (43 lines): `initHelp` 3-43 (focus trap, Escape, shortcut list).

### Cloud

**firebase.js** (515 lines) — lazy SDK load (13.4.0, `FIREBASE_SDK` 29, `openFirestore` 73), listeners, auth, groups, activity.

| Lines | Symbol | Note |
|---|---|---|
| 25-69 | `fb`, `cloudLoadFailed` 26, `isFirebaseLoading` 37, `loadFirebase` 40, `importSdk` 51 | B23: memoized lazy load, never rejects, refreshes account UI when settled; `fb` null until then, and when cloud off or load fails |
| 86-120 | `withGen` 86, `applyRemote` 100, `clearListeners` 105, `resetGroupState` 111, `refreshGroupUI` 117 | generation guard for stale snapshots |
| 126-159 | `membersFromGroup`, `ensureUserDoc` 134, `loadUserGroup` 149 | |
| 149-252 | `subscribeToGroup` | `listen` with error callback 171, collections 189, activity (limit 50) 239; the settings listener calls `applyDefaultCost` and redraws the printer line and the spool suggestions |
| 270-292 | `cloudUnavailableText`, `doSignIn` 275, `doSignUp` 280, `doSignOut` 285 | each awaits `loadFirebase()` first |
| 296-349 | `createGroup`, `registerJoinCode` 337 | seeds before setting `state.groupId`; awaits `loadFirebase()` |
| 354-402 | `normalizeJoinCode` (private), `joinGroupByCode` 361 | backs up local data to `printpricer:prejoin:*` |
| 407-476 | `rotateJoinCode`, `leaveGroup` 437 | both await `loadFirebase()` |
| 480-515 | `logActivity`, `startAuthListener` 495 | async; awaits `loadFirebase()` |

**auth-ui.js** (285 lines): `sdkWaitDisabled` 8, `updateAccountUI` 9-65 ("Connecting…" and sign-in/sign-up disabled
while `isFirebaseLoading()`), `renderGroupSection` 72-126, `openAccountModal` 128-149,
`closeAccountModal` 152-161 (focus return and trap release 150-151), `busy` 164-177, `showAuthError` 178-182,
`initAuthUI` 184-285.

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

**parser.js** (795 lines) — G-code, binary G-code, 3MF and STL to `{hours, filaments[]}`.

| Lines | Symbol | Note |
|---|---|---|
| 20-58 | `RE_*` 20, size caps (`MAX_GCODE_BYTES`, `MAX_XML_BYTES`, `MAX_PLACEMENTS`, `MAX_PLATES`) 29, `attrOf` 36, `elements` 44 | non-backtracking attribute reads; `elements` yields each `<tag>…</tag>` block in one pass, so unclosed tags cost linear time |
| 61-85 | `metadataValue`, `filePaths` 74, `filamentRow` 75, `filamentLabel` 76, `readEntry` 78 | capped zip reads |
| 94-106 | `GCODE_HEAD/TAIL`, `lineWindow` 94 | head 16 KB, tail 64 KB, plus 64 KB before a config marker |
| 108-161 | `parseGcode` | `=` lines first, then Bambu's colon lines, then Cura; a figure counts only at the start of its own comment line |
| 169-184 | `BAMBU_CONFIG`, `bambuWeights` 171 | B35: raw Bambu / QIDI Studio header; slots from `; filament:`, material from `filament_type` |
| 194-224 | `BGCODE_ERROR`, `parseBgcode` 196 | B45: PrusaSlicer `.bgcode`; plain printer and print blocks only, compressed ones skipped, at most 4 MB of text each; figure lines go through `parseGcode` |
| 229-281 | `slicerFigures` 229, `parseWarnings` 248 | B33 cross-checks, plate by plate when there are several |
| 286-312 | `MATERIAL_DENSITY`, `curaWeights` 291 | Cura length to grams |
| 316-428 | `parse3mf` | five strategies: slice_info 325, plate json 350, embedded gcode 373, Prusa config 387, geometry 399; `plates[]` only with two or more sliced plates (B49) |
| 434-474 | `parsePlateBody`, `plateMassG` 461, `sumPlates` 466 | one plate as `{ name, hours, filaments }`; the sum has one row per material and colour |
| 480-511 | `transformScale`, `meshVolumeMm3` 491, `triArea` 504 | |
| 513-564 | `readPartExtruderMap`, `readFilamentLabelsFromZip` 544 | |
| 568-579 | `massAndHours` | shared 3MF and STL maths: volume x density x fill, hours from active printer |
| 581-744 | `estimateFromGeometry` | 3MF volume per colour; calls `massAndHours` |
| 754-795 | `parseStl` 754 | bare STL, binary or ASCII, mm; caps 10M triangles |

### Tests: `tests/`

Helpers: `setup.js` (33 lines; resolve hooks to about 30, JSZip global 33). `helpers/env.js` (126):
`makeElement` 18, `el` 66, `elHandlers` 72, `fire(id, type, ev)` 79, `resetElListeners` 89, `resetEnv` 92,
fake `localStorage` 97, `docHandlers` 108, `document` 110, `window` 125, rAF 126. `helpers/quota.js` (39, storage that is full or nearly full): `storedChars` 18, `limitStorage` 28, `fullFor` 37. `helpers/reset.js` (33):
`resetApp` 9, `setPrinters` 24, `enterCloudMode` 30. `stubs/firebase.js` (26, no-op SDK, `stubCalls` counts, `__firebaseStubFail` flag, including
query/orderBy/limit). `stubs/jszip.js` (95, class at 61). `fixtures/` holds 30 `.3mf`/`.gcode` files and
`make-3mf.js` (manual generator; run by hand, commit output). Each test file runs in its own process.

| Test file | Lines | Tests | Covers |
|---|---|---|---|
| `archive.test.js` | 465 | 28 | stamp, its undo after a later count or with the Printers tab open, full storage, CSV, apply entry, short-stock toast |
| `archive.render.test.js` | 1096 | 76 | history list, filters, print quote, archive-double-tap |
| `archive.dashboard.test.js` | 207 | 14 | `summarizeArchive` months, kWh, net, printers, quotes not won yet; `renderDashboard` |
| `auth-ui.test.js` | 713 | 63 | account modal, group section, busy states |
| `calc.test.js` | 690 | 73 | `computeCost`, `recalc`, fees, target price, callouts |
| `filaments.test.js` | 101 | 3 | rows |
| `filaments.more.test.js` | 491 | 34 | render, picker, undo, spool shortfalls, clicks on × and PICK, naming in place |
| `firebase.test.js` | 71 | 3 | cloud off |
| `firebase.load.test.js` | 75 | 6 | B23 lazy load: loading state, memoized, sign-in waits, UI refresh |
| `firebase.loadfail.test.js` | 46 | 4 | B23 blocked SDK: `cloudLoadFailed`, pill, sign-in error |
| `dropzone.test.js` | 41 | 5 | B24 privacy line inside the dropzone label; B47 the file field is reachable by Tab and rings the zone |
| `jszip.cdn.test.js` | 21 | 2 | B25 JSZip 3.10.2 tag and SRI hash |
| `firebase.sdk.test.js` | 45 | 3 | B23 step 2: SDK pinned to 13.x, multi-tab offline cache, memory-cache fallback |
| `firebase.sync.test.js` | 730 | 51 | fake `onSnapshot` registry, groups, join, rotate, leave, a new currency symbol |
| `main.test.js` | 109 | 9 | `handleFile`, hints wired at the start |
| `bambu-raw.test.js` | 188 | 15 | B35 raw Bambu and QIDI Studio headers, what a file without time or weight clears |
| `bgcode.test.js` | 206 | 16 | B45 binary G-code built from the published layout, cut and damaged files |
| `backup.test.js` | 229 | 23 | build, parse, damaged items, restore, cloud push, a restore without room changes nothing |
| `main.ui.test.js` | 918 | 81 | photos, BOM, shortcuts, defaults form, a new default filament cost or currency, backup buttons, the day in the restore question |
| `parser.test.js` | 461 | 56 | gcode, figures in object names, sliced 3mf, geometry, bad input |
| `printers.test.js` | 157 | 13 | migration, normalise, active display |
| `printers.render.test.js` | 547 | 39 | list and form |
| `products.test.js` | 385 | 34 | loading a product after another job (B51), totals, breakdown, parity with `recalc`, size check |
| `products.render.test.js` | 1009 | 72 | catalog and its sum (B54), edit mode, print sheets, CSV |
| `security.cloud.test.js` | 104 | 7 | listener errors, activity limit |
| `security.inventory.test.js` | 237 | 19 | XSS in spool/printer/product cards |
| `security.parser.test.js` | 149 | 24 | ReDoS, unclosed 3MF tags in linear time, DAG, zip-bomb and STL caps |
| `stl.test.js` | 110 | 12 | `parseStl` binary and ASCII, detection, errors, `handleFile` .stl |
| `security.sheet.test.js` | 145 | 13 | print popups, CSV injection, share-quote XSS |
| `quote.test.js` | 199 | 15 | B5 printed quote: `validDays`, customer only on print, terms, stamp/load/reset, CSV columns |
| `share.test.js` | 391 | 32 | payload keys, encode/decode validation, `quoteBodyHtml` escaping, copy + prompt fallback, `initSharedQuote`, canonical link and head texts (B48) |
| `spools.test.js` | 209 | 20 | `forecastSpoolDays`, normalise |
| `spools.render.test.js` | 819 | 59 | list and form |
| `spools.import.test.js` | 325 | 34 | CSV parse, header aliases, import, undo, cloud push |
| `state.test.js` | 111 | 9 | defaults, `loadSettings`, `isInCloudMode` |
| `storage.test.js` | 95 | 4 | savers, `saveHistoryAndSpools` |
| `storage.more.test.js` | 377 | 37 | `pushDiff`, failures, quota |
| `maintenance.test.js` | 110 | 11 | B21 printer hours from the archive, service status, Mark serviced |
| `spool-details.test.js` | 49 | 5 | B22 detail cleaning, stock value, dried age, CSV vendor/location |
| `crosscheck.test.js` | 94 | 11 | B33 slicer cost/length/volume lines, `parseWarnings`, red toast |
| `ui.test.js` | 17 | 1 | toast |
| `ui.more.test.js` | 805 | 60 | picker, tabs, focus trap, sync indicator, hints with Tab (B55) |
| `utils.test.js` | 453 | 58 | one describe per helper |
| `bump-cachebust.test.js` | 56 | 3 | the `tools/bump-cachebust.ps1` script on a scratch copy |
| `deploy.test.js` | 27 | 3 | `deploy.yml`: actions pinned to a commit, read-only token, every app file uploaded |
| `inline-style.test.js` | 15 | 1 | B32 no `style=` in `index.html` |
| `layout.test.js` | 125 | 11 | B28 page frame, wrapping breakdown labels, one filled button, no hint on a field itself, hints that Tab opens (B55), wraps for narrow phones |
| `modulepreload.test.js` | 37 | 4 | B26 one `modulepreload` per module, same `?v=`, before the entry script |
| `pricing.test.js` | 179 | 19 | `roundPrice`, rush surcharge, rounding, overhead per print hour |
| `currency.test.js` | 34 | 2 | no "$" written out in `index.html` or the modules, apart from the places that mean dollars |
| `vat.test.js` | 267 | 20 | currency symbol, VAT in `computeCost`, on the Estimate sheet and on the quote; the quote's lines add up (B52) |

Line coverage is about 99%, branches about 90% (`--experimental-test-coverage`).

### Front end

**index.html** (1014 lines)

| Lines | Section | Key ids |
|---|---|---|
| 3-43 | head | title, description and `og:` tags 7-14 (B48, no `og:url` on purpose), fonts 17, `styles.css?v=84` (21), modulepreload links (B26) 25-41, JSZip 3.10.2 with SRI, deferred (42) |
| 51-75 | title block, tab bar | `title-date` 58, `account-pill` 59; `.layers` tablist 67, `button.layer[data-pane]`, `help-btn-top` 74 |
| 78-314 | `pane-calc` (01 Estimate) | `editing-banner` 79, `onboard-card` 84, `dropzone` 107, `plates` 116 (B49), Print 125, Filaments 197, Add-ons 207, BOM 238, Breakdown 257, `reset-quote` 306 |
| 317-410 | `pane-spools` 317, `pane-printers` 351, `pane-products` 381 | `*-count`, `*-form-container`, `*-grid`; `.spool-toolbar` 324, 358, 388 |
| 413-758 | `pane-settings` (05 Defaults) | `group-block` 414, Defaults 495, Marketplace 626 (`marketplace-custom` 645), Business Info 684 (`s-job-details` 714, B43), Backup 723, Cost Formula 740 |
| 761-805 | `pane-history` (06 Archive) | B18 `archive-dashboard` 762 (`archive-dashboard-body` 768), Archive 774, `archive-filter` 778, `history-list` 799 |
| 807-811 | footer | |
| 814-884 | account modal | `auth-signin` 828, `auth-signedin` 867 |
| 886-897 | B20 `shared-quote` 886, `sticky-total` 894 | |
| 899-995 | `help-modal` | static text |
| 997-1012 | `toast` (role=status) 997, `comma-note` 998 (B46), `picker-overlay` 1000, `spool-list` datalist 1010, `main.js?v=84` 1012 | |

**styles.css** (2755 lines; `grep -n "^/\* ------" printpricer/css/styles.css` lists every section line)

| Lines | Section |
|---|---|
| 3-76 | `:root` tokens |
| 77-160 | reduced motion, reset, page frame 132, focus ring 92 |
| 161-309 | title block, layer tabs 232 (`.layer-help` 280) |
| 310-562 | drawing block 310, fields 375, `.check` 424 (tick box with text, B43), filament rows 442 (`.spool-short-tag` 475), buttons 501 (`btn-quiet` 535) |
| 563-786 | breakdown, dropsheet 644, plates of a 3MF 718 (B49), select 731, `.backup-note` 741, formula 750, empty state 764 |
| 787-1138 | history items, B18 archive dashboard 874, toast 957, `.comma-note` 1021 (B46), picker overlay 1040 |
| 1139-1376 | spool/printer cards, `.spool-toolbar-actions` 1155, `.spool-log` 1318 (B50), spool picker 1349 |
| 1377-1587 | print link, add-details disclosure 1406, photos 1436 |
| 1588-1785 | BOM 1588 (700 px media 1661), editing banner 1669, target compare 1728, edit hint 1760 |
| 1786-2015 | modal, account/group 1873, activity feed 1988 |
| 2016-2245 | footer, printer pick row 2034, sticky total 2126, flash 2183, callouts 2198, account cell 2208 |
| 2246-2590 | onboarding, archive filter 2340, help modal 2380, tooltip 2496 (`.hint-open` 2544, room at the window's edge 2563, B55), pick chip 2579 |
| 2591-2693 | responsive: 721-1200 px (2592), 720 px (2603), 420 px (2660) |
| 2694-2755 | B20 shared quote (print media 2722), B32 former inline styles 2727 |

**deploy.yml** (52 lines): triggers 3-5, SFTP step 19, the hand-maintained put list 29-48 (20 files, incl. `share.js`).
