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

Expected: 662 tests, 144 suites, 661 pass and 1 todo (a known bug, see `docs/overhaul-findings.md`), in about 12 s. `tests/setup.js` is preloaded via
`--import`: it maps Firebase CDN imports to `tests/stubs/firebase.js`, strips the `?v=N` cache-bust from
app imports so every test shares one module instance, installs a stub `JSZip`, and loads
`tests/helpers/env.js` (fake `document`, `localStorage`, `requestAnimationFrame`).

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
change the workflow, secrets or `known_hosts` as part of routine work.

## Conventions

- Cache-bust: every relative import in `js/*.js` and both entry references in `index.html` (`styles.css?v=36`
  line 14, `main.js?v=36` line 822) carry `?v=36`. Bump the number everywhere at once when JS or CSS changes;
  mismatched queries load a module twice with separate state. `help.js`, `state.js`, `ui.js`, `utils.js`
  import nothing, so they have no `?v=` of their own.
- `state.js` holds singletons (`settings`, `state`, `filaments`, `addons`) that are mutated in place and never
  reassigned. Update `settings` with `Object.assign`.
- `storage.js` savers write `localStorage` first, then push a per-document diff to Firestore only when
  `isInCloudMode()` and not `state.isApplyingRemote`.
- Modules talk through document events `photo:render` and `bom:render` (dispatched after a loader replaces
  `addons.photos` or `addons.bom`).
- DOM ids are the contract between `index.html` and the modules; the test fake DOM creates any id lazily,
  so a typo reads blank instead of failing. Tab buttons use `data-pane=X` and show `#pane-X`.
- Archive entry ids are `Date.now()` values; `forecastSpoolDays` relies on that.
- Printable sheets (`printSpecSheet`, `printProductCatalog`, `printQuote`) open `window.open` popups with
  inline HTML; keep `<\/script>` escaped inside them.
- Firebase config in `state.js` is the public web config, not a secret; `CLOUD_ENABLED` is true when its
  `apiKey` is set, and `fb` in `firebase.js` is `null` otherwise.
- Design: no dark mode, no gradients, cream paper and blueprint blue, Big Shoulders Display and IBM Plex
  (see `.impeccable.md`).
- Commit messages: a subject line and at most three body lines.

## Doc map

Line numbers are as of the phase 1 map (2026-11-07). Ranges for top-level functions are exact; a few inner
spans are approximate.

### Core: `printpricer/js/`

**main.js** (512 lines) — entry point; imports every module, wires the Estimate sheet, initial render.

| Lines | Symbol | Note |
|---|---|---|
| 3-17 | imports | all `?v=36` |
| 19-26 | title-block date | sets `#title-date` |
| 28-36 | tabs | `initTabs`, `onPaneShow`, `hideStickyTotal` |
| 41-42 | migration | `migrateLegacySinglePrinter` before printer UI |
| 44-104 | file dropzone | drag/drop and file input |
| 48-88 | `handleFile` | parses gcode/3mf, fills filaments and time |
| 106-136 | defaults form | save-settings, reset-settings |
| 138-148 | time fields, notes, target price | write `addons`, recalc |
| 150-338 | photos | `addons.photos` is source of truth |
| 159-186 | `renderPhotos` | thumbnails plus add cell |
| 194-217 | Add details disclosure | `expandDetails`, `collapseDetails`, `maybeExpandDetails` |
| 221-227 | `movePhoto` | reorder |
| 228-335 | photo click/key/drag handlers | delegated on `#photo-row` |
| 340-349 | add-ons inputs | labour, packaging, shipping |
| 351-430 | BOM rows | `addons.bom` is source of truth |
| 361-366 | `updateBomCollapseState` | collapses when empty |
| 368-384 | `renderBomRows` | |
| 386-408 | `wireBomEvents` | delegated input/remove |
| 410-419 | `addBomRowAndFocus` | |
| 432-441 | save-as-product, update-product, print-estimate buttons | |
| 443-447 | marketplace dropdown | toggles `#marketplace-custom` |
| 449-463 | auth UI, module inits, onboarding, help | |
| 465-495 | keyboard shortcuts | Ctrl+P print, Ctrl+Enter save quote, 1-6 tabs |
| 497-512 | `startAuthListener`, initial render | |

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
| 117-134 | `state`, `isInCloudMode` | user, groupId, syncGen, pending, isApplyingRemote |
| 137-158 | `filaments`, `addons` | per-estimate rows and add-ons |

**storage.js** (115 lines) — localStorage per collection plus diff push to Firestore.

| Lines | Symbol | Note |
|---|---|---|
| 16-23 | `readJson` | |
| 25-41 | `loadHistory/Spools/Printers/Products`, active printer helpers | `getActivePrinter` 37 |
| 45-49 | `bumpPending` | sync indicator |
| 52-59 | `saveSettings` | also `groups/{gid}/settings/main` |
| 65-84 | `pushDiff` | per-doc set/delete |
| 87-102 | `makeCollectionSaver`, `saveSpools/History/Printers/Products` | archive saver is `saveHistory` |
| 107-115 | `seedGroupCollection` | full write for a new group |

**ui.js** (170 lines) — toasts, picker overlay, tabs, sync indicator.

| Lines | Symbol | Note |
|---|---|---|
| 9-29 | `toast` | |
| 33-59 | `toastWithUndo` | 5 s window |
| 64-116 | `openPicker`, `closePicker`, `initPickerOverlay` | |
| 119-141 | `onPaneShow`, `initTabs`, `activePane`, `switchToPane` | |
| 148-170 | `updateSyncIndicator` | |

**utils.js** (167 lines) — pure helpers.

| Lines | Symbol | Note |
|---|---|---|
| 3-22 | `num`, `fmt` | |
| 24-47 | `escapeHtml`, `formatHours`, `parseTimeStr` | |
| 53-63 | `rafDebounce` | |
| 68-79 | `generateJoinCode` | |
| 83-110 | `toCsv`, `downloadFile` | |
| 120-167 | `resizeImageToDataUrl` | JPEG, 800 px default |

**calc.js** (253 lines) — cost pipeline and breakdown.

| Lines | Symbol | Note |
|---|---|---|
| 14-29 | `setValue` | flashes changed `bd-*` cells |
| 33-50 | `computeFees` | marketplace fee |
| 52-152 | `recalc` | reads DOM, filaments, addons, active printer |
| 155-203 | `updateBlockCallouts` | block header callouts |
| — | (`escapeText` removed in phase 5) | uses `utils.escapeHtml` |
| 213-232 | `updateStickyTotal`, `initStickyTotal` | IntersectionObserver on `.total-stamp` |
| 234-253 | `loadSettingsToForm` | fills `s-*` inputs |

**filaments.js** (162 lines) — filament rows on the Estimate sheet.

| Lines | Symbol | Note |
|---|---|---|
| 12-36 | `newFilament`, `resetFilaments`, `setFilaments`, `findSpoolByName` | |
| 38-45 | `updateSpoolDatalist` | |
| 47-111 | `renderFilaments` | |
| 113-128 | `removeFilamentWithUndo` | |
| 130-162 | `openSpoolPicker`, `initFilamentsUI` | low-stock aware |

### Layers (tabs): `printpricer/js/`

**spools.js** (294 lines) — spool inventory, refills, forecast.

| Lines | Symbol | Note |
|---|---|---|
| 16-113 | `renderSpools` | |
| 117-141 | `forecastSpoolDays` | 30-day burn rate from archive |
| 143-285 | `buildSpoolForm` | add/edit form |
| 287-294 | `initSpoolsUI` | |

**printers.js** (311 lines) — printer CRUD, legacy migration, active printer.

| Lines | Symbol | Note |
|---|---|---|
| 18-35 | `migrateLegacySinglePrinter` | one-time |
| 37-58 | `updateActivePrinterDisplay` | |
| 60-170 | `renderPrinters` | |
| 172-272 | `buildPrinterForm` | uses `PRINTER_PRESETS` |
| 274-311 | `initPrintersUI` | |

**products.js** (857 lines) — product catalog, edit mode, print sheets, CSV.

| Lines | Symbol | Note |
|---|---|---|
| 28-71 | edit-mode state and UI | `getEditingProductId`, `clearEditingMode`, `setEditingMode`, banner, buttons |
| 75-165 | `renderProducts` | |
| 169-231 | `loadProductIntoEstimate` | |
| 244-259 | `checkProductSize` | 700 KB warn, 950 KB cloud limit |
| 261-312 | `saveEstimateAsProduct` | update or create |
| 318-324 | `computeProductTotals` | |
| 336-389 | `computeProductBreakdown` | full cost chain |
| 413-452 | `printProduct`, `printEstimate` | |
| 457-712 | `printSpecSheet` | popup HTML, print CSS from 594 |
| 716-809 | `printProductCatalog` | |
| 813-845 | `exportProductsCsv` | |
| 847-857 | `initProductsUI` | |

**archive.js** (496 lines) — quote history, stamp and archive, CSV, print.

| Lines | Symbol | Note |
|---|---|---|
| 18-54 | `applyFilter`, `rebuildMonthDropdown` | |
| 56-140 | `renderHistory` | |
| 142-200 | `applyEntryToSheet`, `loadFromHistory`, `cloneFromHistory`, `deleteFromHistory` | |
| 202-250 | `initArchive` | save-quote, reset, filters, CSV |
| 252-370 | `stampAndArchive` | deducts spools, undo toast, low-stock warning |
| 372-410 | `exportArchiveCsv` | |
| 412-496 | `printQuote` | |

**activity.js** (30 lines): `renderActivity` 6-30. **onboarding.js** (59 lines): `onboardingComplete` 17,
`markOnboardingComplete` 21, `maybeShowOnboarding` 26, `initOnboarding` 43. **help.js** (16 lines): `initHelp` 3.

### Cloud

**firebase.js** (386 lines) — lazy SDK load, listeners, auth, groups, activity.

| Lines | Symbol | Note |
|---|---|---|
| 24-39 | `fb` | top-level await; `null` when cloud off |
| 41-56 | `withGen`, `clearListeners` | generation guard for stale snapshots |
| 62-97 | `membersFromGroup`, `ensureUserDoc`, `loadUserGroup` | |
| 101-187 | `subscribeToGroup` | onSnapshot for group, collections, settings, activity |
| 191-206 | `doSignIn`, `doSignUp`, `doSignOut` | |
| 210-258 | `createGroup`, `registerJoinCode` | |
| 263-298 | `normalizeJoinCode`, `joinGroupByCode` | batch: users.joinCode plus group update |
| 303-352 | `rotateJoinCode`, `leaveGroup` | |
| 356-386 | `logActivity`, `startAuthListener` | |

**auth-ui.js** (183 lines): `updateAccountUI` 7-35, `renderGroupSection` 37-87, `openAccountModal` 89,
`closeAccountModal` 102, `showAuthError` 105, `initAuthUI` 111-183.

**firestore.rules** (325 lines)

| Lines | Symbol | Note |
|---|---|---|
| 3-23 | header comment | data model and join-code mechanism |
| 28-73 | helpers | `signedIn`, `tokenEmail`, `groupPath`, `groupData`, `isMember`, `isGroupOwner`, `isCode`, `str`, `strOrNum`, `listMax`, `validName` |
| 79-88 | `users/{uid}` | owner only, no anonymous |
| 91-112 | `joinCodes/{code}` | get only; create via getAfter |
| 115-192 | `groups/{gid}` | inner `changed`, `emailsChanged`, `wasMember`, `ownerUpdate` 143, `memberUpdate` 156, `leaving` 167, `joining` 178 |
| 199-242 | `spools`, `printers`, `products` | member CRUD with schemas |
| 248-269 | `validArchive`, `archive/{id}` | owner-only update |
| 275-304 | `validSettings`, `settings/{id}` | only doc `main` |
| 309-322 | `activity/{id}` | self-authored create, owner delete |

**rules-tests/rules.test.js** (572 lines): `seed` 55, `joinBatch`/`rotateBatch` 75-89, describes users 92,
joinCodes 139, groups 195, `crud()` 259, archive 314, settings 349, activity 387, hole 1-7 regressions 419-572.
**tests/rules-api.mjs** (171 lines): case builder `t()` 27-37, cases 39-144, API call 146-171.
**docs/RULES-REVIEW.md** (217 lines): findings 1-9 at 26-135, deploy order 136, automated checks 143, manual 179.

### Parser

**parser.js** (506 lines) — G-code and 3MF to `{hours, filaments[]}`.

| Lines | Symbol | Note |
|---|---|---|
| 15-22 | `RE_*` | global regexes, shared lastIndex |
| 26-69 | `parseGcode` | head 16 KB and tail 64 KB |
| 74-99 | `MATERIAL_DENSITY`, `curaWeights` | Cura length to grams |
| 103-217 | `parse3mf` | five strategies: slice_info 114, plate json / embedded gcode / Prusa config 141-189, geometry 190 |
| 221-249 | `parsePlateBody`, `plateMassG` | heaviest plate wins |
| 255-286 | `transformScale`, `meshVolumeMm3`, `triArea` | |
| 288-327 | `readPartExtruderMap`, `readFilamentLabelsFromZip` | |
| 329-506 | `estimateFromGeometry` | volume x density x fill; needs settings and active printer |

### Tests: `tests/`

| File | Lines | Covers |
|---|---|---|
| `setup.js` | 32 | resolve hooks 18-29, JSZip stub global 31 |
| `helpers/env.js` | 75 | `makeElement` 8, `el` 43, `resetEnv` 49, fake globals 54-75 |
| `helpers/reset.js` | 32 | `resetApp` 10, `setPrinters` 26, `enterCloudMode` 32 |
| `stubs/firebase.js` | 8 | no-op SDK exports |
| `stubs/jszip.js` | 97 | `loadAsync` on `inflateRawSync`, class at 63 |
| `fixtures/make-3mf.js` | | manual generator for the `.3mf` fixtures (run by hand, commit output) |
| `calc.test.js` | 271 | `recalc`: empty 24, inputs 49, fees 129, target price 183, rounding 215, callouts 257 (29 tests) |
| `parser.test.js` | 244 | `parseGcode` 16, sliced 3mf 114, geometry 149, bad input 214 (38 tests) |
| `products.test.js` | 152 | totals 18, breakdown 36, size check 117 (16 tests) |
| `spools.test.js` | 79 | `forecastSpoolDays` 19 (11 tests) |
| `state.test.js` | 104 | defaults 16, `loadSettings` 62, `isInCloudMode` 90 (9 tests) |
| `printers.test.js` | 68 | migration 12, active display 48 (7 tests) |
| `utils.test.js` | 213 | one describe per helper, 8-198 (35 tests) |

Phase 3 added per-module test files (`*.render.test.js`, `*.more.test.js`, `*.ui.test.js`, `auth-ui.test.js`,
`firebase.sync.test.js`). Line coverage is 99% (`--experimental-test-coverage`). `helpers/env.js` records element
handlers: `fire(id, type, ev)`, `elHandlers`, `resetElListeners`. The doc map rows above predate phases 2-3.

### Front end

**index.html** (824 lines)

| Lines | Section | Key ids |
|---|---|---|
| 3-16 | head | fonts, `styles.css?v=36` (14), JSZip 3.10.1 CDN (15) |
| 18-48 | title block, tab bar | `title-date`, `account-pill`, `sync-indicator`; `button.layer[data-pane]` |
| 51-245 | `pane-calc` (01 Estimate) | `editing-banner` 52, `onboard-card` 57, dropzone 80, Print block 89, Filaments/Add-ons 140, BOM 181, Breakdown 200 |
| 248-335 | `pane-spools`, `pane-printers`, `pane-products` | `*-count`, `*-form-container`, `*-grid` |
| 338-599 | `pane-settings` (05 Defaults) | group block 339, defaults 416, marketplace 499 (`marketplace-custom` 519), business 555, formula 578 |
| 602-628 | `pane-history` (06 Archive) | `archive-filter` 610, `history-list` 622 |
| 630-634 | footer | |
| 637-712 | account modal, sticky total | `auth-signin` 651, `auth-signedin` 690 |
| 714-806 | help modal | static text; says "04 Defaults" at 800 but Defaults is tab 05 |
| 808-822 | toast, picker overlay, spool datalist, `main.js?v=36` | |

**styles.css** (2394 lines)

| Lines | Section |
|---|---|
| 3-75 | `:root` tokens |
| 77-167 | reset, body, page frame, corner marks |
| 168-315 | title block, layer tabs |
| 316-534 | drawing block, fields, filament rows, buttons |
| 535-714 | breakdown, dropsheet, select, formula, empty state |
| 715-942 | history items, toast, picker overlay |
| 943-1145 | spool/printer cards, spool picker |
| 1146-1356 | print link, add-details disclosure, photos |
| 1357-1558 | BOM, editing banner, target compare, edit hint |
| 1559-1780 | account modal, group, activity feed |
| 1781-1973 | footer, printer pick row, sticky total, flash, callouts |
| 1974-2312 | onboarding, archive filter, help modal, tooltip, pick chip |
| 2313-2394 | mobile: 720 px (2314, 2350), 420 px (2365); BOM grid 700 px at 1437 |

**deploy.yml** (48 lines): triggers 3-6, SFTP step 13-44 with the hand-maintained put list 27-44.
