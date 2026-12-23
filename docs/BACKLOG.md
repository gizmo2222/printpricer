# Backlog

Built 2026-12-04 by `/backlog` from the Deferred list in `docs/overhaul-state.md`, the deferred and
logged rows of `docs/overhaul-findings.md`, the top ten in `docs/overhaul-summary.md` and the ranked
features in `docs/research.md` section 4. Items the overhaul already fixed (archive-double-tap, core-15,
products-8/9/10, cloud-13/14/15, parser-12/13, css-7, html-1, pushDiff falsy rejection) are left out.

2026-12-23: B35-B50 added by /research, see `docs/research/log.md`. Nick approved the new stored fields of B38 and B40 the same day.
(Sources written "research n" on the older rows are R1-R18, now in `docs/research/previous-report.md` section 4.)

Every session reads this file first and writes it last. Work happens on `backlog/<id>` branches cut from
`main`, merged with `--no-ff`. A push to `main` deploys the app (`deploy.yml`); `firestore.rules` is
deployed by hand only.

Size: S under an hour, M a session, L several sessions. Value: 3 high, 1 low.
Status: todo, done, blocked (reason in the row), needs-decision (question and recommendation in the row).

**Rules gate.** Every Firestore schema uses `keys().hasOnly`, so a client that writes a new field is refused
until the rules that allow it are live, and every push to `main` deploys the client at once. So no row may
merge a client that writes a new stored field before those rules are deployed. B1 adds all the planned
fields to the rules in one change (rules only, CI does not deploy it); Nick deploys it once, together with
the phase 4 hardening that is still not live (B3). Rows marked "blocked: B3" become todo after that.

| Id | Item | Source | Size | Value | Status |
|---|---|---|---|---|---|
| B1 | Rules prep: add every optional field in "B1 field list" below to `firestore.rules`, with emulator tests | research 1, 2, 4, 9, 10, 14, 15; rules gate | S | 3 | done 2026-12-04 (c50d214, merge b5191f4). Rules-only: new `ymdOrBlank` helper; every listed field optional, numbers as `strOrNum` so form strings pass. Emulator suite 177 pass. Not deployed: the B3 hand deploy now covers B1 + phase 4; B3-blocked rows still wait for it |
| B2 | JSON backup and restore of all collections and settings (Defaults pane), restore in a group goes through the savers | research 3 | S | 3 | done 2026-12-04 (0dc8eb7, merge 1d35983). Defaults pane Backup block; logic in `storage.js` (`buildBackup`/`parseBackup`/`restoreBackup`), UI `restoreFromFile` in `main.js`; confirm then undo toast. Writes only existing fields, so no rules change. Cache-bust now `?v=39`; 693 tests |
| B3 | Deploy `firestore.rules` by hand: `firebase login --reauth`, then `firebase deploy --only firestore:rules --project printpricer`. Live ruleset is still `777fe7c2` (no phase 4 hardening); no record of a deploy since the 2026-11-08 failure | overhaul-state Deferred, summary top 2 | S | 3 | done 2026-12-05. Deployed from main at edb383c after Nick's reauth (`firebase deploy --only firestore:rules --project printpricer`); emulator suite 177 pass first, live client was v55. B1 fields and phase 4 hardening are now live; B4, B5, B7, B14, B15, B21, B22 unblocked |
| B4 | VAT/sales tax % and currency symbol: `bd-vat` row, net and gross, fees on gross, symbol in `fmt`, sheets, quote and CSV headers | research 1, summary top 4 | S | 3 | done 2026-12-05 (0d66a7a, merge 9b0d3b0). `computeCost` returns `vatPct`, `vatAmt`, `gross`; `total` stays the price before VAT, fees are on gross, VAT is kept out of net; break-even solves with VAT. `fmt(n, sym)` uses `setCurrencySymbol` (cleaned: no HTML chars, digits, spaces; max 4), static labels carry `.cur`. Entries store `vatPct`, `currencySymbol`, `breakdown.vat`/`gross`; quote, share link (`vat`, `vatPct`, `cur`) and CSV (new columns, headers kept) use them. Target price compares with gross. B5/B7/B14 build on `gross`; v56, 840 tests |
| B5 | Fuller printed quote: quote number (short archive id), valid-until date, payment terms, customer name and contact on `printQuote` | research 4, summary top 6 | S | 3 | done 2026-12-05 (e292376, merge 5388c03). `quotePayload(e, { customer: true })` adds the customer for the print only; share links carry `valid` (days, `validDays`: blank or missing 14, 0 drops the line) and `terms`, never the customer. Settings `quoteValidDays`, `paymentTerms` (Defaults quote header); `#customer-name`/`#customer-contact` in Add details fill `addons.customerName/customerContact`, stamped as top-level `customerName`/`customerContact` only when non-blank. CSV appends `customer`, `customer_contact`. B8 can filter on `customerName`; v57, 855 tests |
| B6 | One cost pipeline: `computeProductBreakdown` calls the same maths as `recalc` and `computeFees` so catalog and sheet prices cannot drift | core-4, products-5, summary top 3 | M | 3 | done 2026-12-04 (c4436fd, merge be94c86). New pure `computeCost` in `calc.js` (exported with `computeFees`); `recalc` and `computeProductBreakdown`/`computeProductTotals` both call it, so product values are now clamped like the sheet. Parity tests cover both paths. B7 builds its break table on `computeCost` |
| B7 | Quantity pricing: quantity on the Estimate sheet, per-unit price, setup items counted once, 1/5/10/25 break table on the quote built from B6's function | research 2, summary top 8 | M | 3 | done 2026-12-05 (24247d5, 9e5d420, merge 4ef392f). `computeCost({quantity})`: filament, power, machine time, packaging, BOM per unit; labour and shipping once; returns order totals plus `quantity`, `unitPrice`, `unitGross`; `quantityBreaks()` and `sheetInputs()` in calc.js. `#quantity` on the sheet (`addons.quantity`), `#bd-unit-row` when qty > 1. Entries store top-level `quantity` (> 1 only), `breakdown.unitGross`/`breaks`; stamping deducts grams × qty, shortage warning, forecast and dashboard hours count every unit; products store `quantity`; quote and share link show the quantity line and break table (validated). CSV adds `quantity`. Browser-checked; v58, 872 tests |
| B8 | Quote status (Draft, Sent, Accepted, Printed, Paid) and customer on archive entries, with a filter | research 6 | M | 3 | done 2026-12-06 (client 2798e1b, merge 7b0ff2c; rules step a9420cf, deployed 2026-12-05). Each archive row has a status select (`setEntryStatus` changes `status` only, so members pass the rule; logs activity); `entryStatus` reads absent or unknown as draft. Filter bar gains status and customer (distinct `customerName`) selects; meta line shows the customer; CSV `status` column. v59 |
| B9 | Spool shortage and material-mismatch warning on filament rows, and before `stampAndArchive` deducts | research 5, summary top 7 | S | 2 | done 2026-12-04 (54eed61, merge 8827d2e). `spoolShortfalls` in `filaments.js` sums grams per spool; rows get `.is-short` and a "Only N g left" tag, the archive toast adds "Short on stock". Archiving is never blocked. Material mismatch skipped: it needs a stored material field on the estimate, so a rules change (add to a B3-gated row if wanted) |
| B10 | CSV spool import (name, material, colour, cost/kg, grams; SpoolManager columns) | research 3 | S | 2 | done 2026-12-04 (2443e42, merge 0c86be2; name cap 9baa6cd). Import CSV button on Spools; `parseSpoolCsv` maps header aliases onto existing fields only (no rules change), 1 MB / 1000 rows, confirm then undo toast. SpoolManager headers are assumed, not checked against a real export: if its price is per spool, cost/kg comes out wrong. Names cut to 200 for the rules |
| B11 | Profit per print hour and break-even price on the breakdown | research 7 | S | 2 | done 2026-12-04 (51fc87e, merge f3238c6). `computeCost` returns `profit`, `profitPerHour`, `breakEven`; new `breakEvenPrice(cost)` in calc.js solves price = cost + fees. Breakdown shows `#bd-profit` (two dotted rows) once there is a total. |
| B12 | Depreciation helper on the printer form: price, lifetime hours, yearly repairs fill `hourlyRate` (stores nothing new) | research 8 | S | 2 | done 2026-12-04 (f536969, merge abd7334). `depreciationRate()` in printers.js; a `details.rate-helper` on the printer form fills `#pf-rate`. Stores nothing new, no rules change. |
| B13 | Etsy offsite ads: add an "Etsy + offsite ads (15%)" marketplace preset (no new stored field) | research 11 | S | 2 | done 2026-12-04 (9fb5dad, merge acbe606). Preset `etsyOffsite` (txn 21.5%) in `MARKETPLACE_PRESETS` and the Defaults select. `marketplacePreset` is `strOrNum` in the rules, so no rules change; the $100 ads cap is not modelled. |
| B14 | Price rounding (to .99 or whole units) and rush surcharge % after margin | research 10 | S | 2 | done 2026-12-06 (98ff12f, merge df39442). Settings `rushPct`, `roundTo` ('' / `whole` / `99`); sheet Turnaround select sets `addons.rush` (stamped as `entry.addons.rush` only when true). Rush is % of price after margin, before shipping; rounding lifts the per-unit price incl. VAT up (`roundPrice`), the difference a pre-VAT Rounding line, so gross = qty × clean unit price. `breakdown.rush`/`rounding`, CSV columns. v60 |
| B15 | Monthly fixed costs to an hourly overhead line | research 9 | S | 2 | done 2026-12-06 (9118355, merge 6cb7fa9). Settings `monthlyOverhead`, `monthlyPrintHours`; `overheadPerHour()` (0 unless both > 0) × hours × qty goes into the subtotal, so failure and margin apply. Overhead row on the sheet and spec sheet, rate note under the Defaults inputs, `breakdown.overhead`, CSV column. v61, 904 tests |
| B16 | CI hardening of `deploy.yml`: pin `actions/checkout` to a SHA, `permissions: contents: read`, key-based SFTP | ci-deploy-hardening-1 | S | 2 | done 2026-12-04 (d73bac0, merge 9d00e14). `actions/checkout` pinned to the v5.1.0 SHA, `permissions: contents: read`; `tests/deploy.test.js` checks pins, permissions and the SFTP put list. Key-based SFTP still waits for a secret from Nick |
| B17 | One print-popup shell for `printSpecSheet`, `printProductCatalog` and `printQuote` (keep `<\/script>` escaped) | products-6, products-7 | M | 2 | done 2026-12-04 (b6a55f6, merge b7c7e6e). `printShell` and `printBizHeader` in `utils.js`, `openPrintSheet` in `ui.js` (popup-blocked toast); the catalog letterhead margins now match the quote |
| B18 | Archive dashboard: monthly revenue, net, margin, hours and kWh per printer, inline SVG bars | research 13 | M | 2 | done 2026-12-04 (1d2e2c0, merge 821b120). `summarizeArchive` and `renderDashboard` in `archive.js`, `#archive-dashboard` block above the Archive list; stores nothing new |
| B19 | Geometry estimate from bare STL (binary and ASCII), reusing `meshVolumeMm3` | research 16 | M | 2 | done 2026-12-04 (387c02f, a8af6f1, merge 9c4ec80). `parseStl(buf, maxTriangles)` in `parser.js` (binary when the size matches the count, else ASCII), sharing `massAndHours` with the 3MF geometry path; `handleFile` and the dropzone accept `.stl`. Stores nothing new |
| B20 | Shareable read-only quote link in the URL fragment, no customer name by default | research 17 | M | 2 | done 2026-12-04 (ea1e430, merge 8e388d1). New `share.js`: `#quote=` base64url payload (no customer fields), validated `decodeQuote`, `quoteBodyHtml` shared with `printQuote`; Archive "Share link" button; `#shared-quote` view checked in a browser. `$` is hardcoded in `quoteBodyHtml`, so B4 must touch it |
| B21 | Maintenance reminders by print hours per printer, hours summed from the archive | research 14 | M | 2 | done 2026-12-07 (f104484, merge 417bc86). No rules split: `maintIntervalHours`/`maintLastHours` went in with B1 and are live since B3. `printerPrintHours` (archive hours × quantity by `printerId`), `maintStatus`, `markPrinterServiced` in printers.js; form fields Service every / Last serviced at (blank last = hours so far), card line and Mark serviced, Estimate printer line says "service due" in rust. Printers without a reminder gain no fields. Browser-checked; v62 |
| B22 | Spool location, vendor, purchase and dried dates; stock value total | research 15 | M | 2 | done 2026-12-07 (6c64aea, merge 38118b2). No rules split: the four fields went in with B1, live since B3. `normalizeSpoolDetails` cuts text to 100 and keeps only `YYYY-MM-DD` dates (as `ymdOrBlank`); blank details are not stored unless they clear a value. Card shows vendor · location · dried N days ago and value left; count line totals stock value (`stockValue`). CSV import maps vendor/brand and location. Browser-checked; v63 |
| B23 | Lazy Firebase SDK load (no top-level await) and Firebase 10.13 to 13.x, both rules suites rerun | perf-1, perf-first-load-blink, dep-1, summary top 9 | L | 2 | done 2026-12-04. Step 1 (95d465b, merge 5825fc4): memoized `loadFirebase()` after first paint, "Connecting…" pill. Step 2 (dde0c86, merge 279ce84): CDN 13.4.0 via `FIREBASE_SDK`; `initializeFirestore` + multi-tab `persistentLocalCache` replaces the deprecated `enableIndexedDbPersistence` (memory-cache fallback); rules harness on firebase 13.4.0. Emulator suite 177 pass; Rules API suite not run (no `$env:TOKEN`); browser smoke test on localhost loads 13.4.0 with no console warnings. Not done: the signed-in two-browser sync check (needs Nick's Firebase sign-in) |
| B24 | "Files are read on this device and never uploaded" line on the dropzone | research 12 | S | 1 | done 2026-12-04 (f82b8d6, merge de5e779). `span.privacy` under the dropzone hint in `index.html`, `.dropsheet .privacy` (Plex Sans 12 px, `--ink-faint`) in `styles.css`; `tests/dropzone.test.js`. Cache-bust v50 |
| B25 | JSZip 3.10.1 to 3.10.2 with a new SRI hash (`index.html` line 15) | dep-2 | S | 1 | done 2026-12-04 (c820c52, merge 396e5a6). cdnjs 3.10.2 tag with sha512 SRI, checked against cdnjs's API and the npm tarball; browser load and zip round-trip on localhost pass. `tests/jszip.cdn.test.js`. No JS/CSS change, cache-bust stays v50 |
| B26 | `<link rel=modulepreload>` for the 16 modules, each with the right `?v=` | perf-modulepreload | S | 1 | done 2026-12-04 (59fb37e, merge d5f557e). 17 `<link rel=modulepreload>` in the `index.html` head, one per module except `main.js`, each on the importers' `?v=`; `bump-cachebust.ps1` already bumps them. Firebase SDK left out on purpose (lazy after first paint). `tests/modulepreload.test.js`; browser: 18 module fetches, none twice |
| B27 | Decode photos off the main thread and at reduced size before the resize | perf-photo-decode | S | 1 | done 2026-12-04 (1cccbd1, merge 25d80c0). `resizeImageToDataUrl` (now async) decodes with `createImageBitmap` and shrinks with a second call (`resizeQuality: high`) before the canvas; fallback `<img>` on an object URL, no base64 of the original. Browser check: 3000x1500 PNG to 800x400 JPEG. Cache-bust v51 |
| B28 | Layout: corner marks on short panes (layout-6); two filled buttons in product edit mode (hierarchy-1) | layout-6, hierarchy-1 | S | 1 | done 2026-12-04 (3403ccb, merge e433554). `.page-frame` gets `min-height: 100vh/100dvh`, so the bottom corner marks sit at the window bottom on short panes; `#update-product` is `btn-ghost`, leaving Stamp & Archive the one filled button. `tests/layout.test.js`. Cache-bust v52 |
| B29 | Legacy 6-character join codes stay valid until rotated | joincode-legacy-1 | S | 1 | done 2026-12-04. Legacy codes stay valid (no rules change). `renderGroupSection` shows the owner `#group-code-legacy` under an ABC-DEF code, pointing at Change join code; members never see it. `isLegacyJoinCode` exported from `auth-ui.js`, three tests in `auth-ui.test.js` |
| B30 | Parser checks against real files: Bambu `paint_color` offset; `estimated` set when a sliced file also reaches strategy 5 | findings "outside scope", overhaul-state Deferred | S | 1 | skipped 2026-12-04 (recommendation): no real files; revisit when a user reports it |
| B31 | Small refactors: core-11 to core-14, layers-8 to layers-11, cloud-12 | findings phase 5 | M | 1 | done 2026-12-04. core-11 (printer picker `costLabel`), core-13 (`formatHours` on `splitHours`, NaN reads 0h 0m), core-14 (stamp toast variant and CSS gone), layers-9 (photo drop calls `movePhoto`), layers-10 (`#help-btn` gone), layers-11 (`displayedTotal` in calc.js), cloud-12 (`pushInBackground` in storage.js). Not done by choice: core-12 (`ui.js` imports nothing on purpose), layers-8 (spools/printers merge is a rewrite for no user gain) |
| B32 | Move the 46 inline `style=` attributes in `index.html` into classes | html-2 | M | 1 | done 2026-12-04. 35 moved into classes in a block at the end of styles.css (`mt-*`, `note-*`, `mini-head`, `rule-top`, ...); `style="display:none"` stays on 18 elements that modules toggle via `el.style.display`. Computed styles of all 35 checked equal at 375 and 1024 px. `tests/inline-style.test.js` guards it |
| B33 | Cross-check parsed results against the slicer's own cost and weight lines; toast on implausible values | research 18 | M | 1 | done 2026-12-07 (3e7d4bc, merge aaa13ee). `parseGcode` returns `slicer` {cost, lengthMm, volumeCm3} (also via 3MF embedded gcode); `parseWarnings` flags > 500 h, > 10 kg, g/h outside 0.3-250, density outside 0.8-2.2, g/m outside 1.5-14, sheet filament cost off the slicer's by more than a third. `handleFile` appends them to a red toast; nothing blocked, geometry estimates skipped. Stores nothing. Bambu's `total filament length` line format is assumed, not checked against a real file; v64 |
| B34 | Content-Security-Policy that still allows the print popups and the auth popup | csp-missing-1 | M | 1 | skipped 2026-12-04 (recommendation): a meta CSP risks the popups for defence in depth only |
| B35 | Read Bambu Studio's `:` weight lines in raw `.gcode`, and clear the old rows when a file carries no weight. Read the `:` line after the `=` patterns, map values to slots through `; filament: 1,4`, look past today's head window, never read `[cm^3]`, and say "No filament weight in this file. Type the grams." (`js/parser.js`, `js/main.js:81`; evidence and build notes in `docs/research/check.md` B2) | R19 | S | 3 | todo |
| B36 | Printed estimate and quote show the same total, time and grams as the sheet when a quantity or rush is set (`js/products.js:416-441`, `js/share.js:195`, tests `products.render.test.js:567-600`). Add the hint "counted once per order, whatever the quantity" beside shipping and labour. A product saved with quantity above 1 has the same mix: its spec sheet and card show the price of all pieces without naming the quantity, beside one piece's hours, and the catalogue and CSV put one piece's hours beside the grams and filament cost of all (`js/products.js:80-85,141-148,446-694,717-725,787-802`). Name the quantity there (check.md A8, part E) | R20 | S | 3 | todo |
| B37 | Correct, dated US fee presets: eBay 13.6% + $0.40 ($0.30 on orders of $10 or less), Etsy's listing fee per item (`computeFees(price, qty)`), and a line "US rates, checked December 2026" (`js/state.js:13-21`, `js/calc.js:36`; check.md A2) | R21 | S | 3 | todo |
| B38 | Minimum order price on the sheet and the quote. Defaults field "Minimum order, before shipping and tax", blank = off; compared with goods after failure, markup and rush; added before shipping; own line under Rush, hidden at 0; not on product cards, catalog or spec sheets. Nick approved storing `settings.minimumOrder` on 2026-12-23 (optional, `strOrNum`). Two steps, because of the rules gate: (1) one rules-only change that adds this field and B40's `product.unitLaborMinutes`, with emulator tests, after which B38 and B40 are "blocked: rules deploy" until `firestore.rules` is deployed by hand; (2) the client (check.md A1 and "The two rows that need a new stored field") | R22 | S | 3 | todo |
| B39 | Call the markup a markup ("Markup on cost", "Profit $X (Y% of the price)") and show what a typed price earns: profit, share of the price, profit per print hour, fees. Keep the key `marginPct` and the CSV column (`index.html:258`, `:520`; check.md A3, A4) | R23 | S | 3 | todo |
| B40 | Finishing minutes per piece, beside the labour minutes for the whole order: (order minutes + piece minutes x quantity) / 60 x rate. Stamped in the archive's `addons`, restored on load; blank leaves today's prices as they are; shipping stays once per order. Nick approved storing `product.unitLaborMinutes` on 2026-12-23 (optional, `strOrNum`). Its rules go in with step 1 of B38, and the client waits for that deploy (`js/calc.js:126`; check.md A7) | R24 | M | 3 | todo |
| B41 | Offer "Put it back" (the grams) when an archive entry is deleted, and keep drafts out of revenue (`js/archive.js:109-149`, `:376-382`, `:556-594`). Stock does not follow the status: the check cut that part (check.md C2) | R25 | M | 3 | todo |
| B42 | Import real Spoolman and SpoolManager exports correctly. The README says both work; Spoolman rows come in with wrong grams and prices, and SpoolManager files are refused (check.md D2a) | R26 | S | 2 | todo |
| B43 | A customer copy that leaves out printer, grams and print time by default; the choice is kept on the device (`js/share.js:156`, `:188`, `:195`; check.md C4) | R27 | S | 2 | todo |
| B44 | Keep private Notes off the printed catalog (`js/products.js:720`) and name a licence fee in the parts hint (check.md C9) | R28 | S | 2 | todo |
| B45 | Read `.bgcode` files, time and weight only. Nobody has tried a real file yet: do that before release (check.md B3) | R29 | S | 2 | todo |
| B46 | Warn when someone types a decimal comma in a number field: hint on `beforeinput`, and never turn `1,000` into 1. Fault reproduced; whether customers meet it was not checked (check.md part E, B4) | R30 | S | 2 | todo |
| B47 | Choose a file from the keyboard (file input hidden visually, not with `display: none`) and give the 13 unnamed fields in the spool and printer forms a label `for`. Fault reproduced; customer demand not checked (check.md part E, B6) | R31 | S | 2 | todo |
| B48 | Page title, description, canonical link (`https://www.metacrystal.com/printpricer/`) and Open Graph tags that say what the page is; no FAQ schema, no ratings. Fault reproduced; customer demand not checked (check.md part E, B7) | R32 | S | 2 | todo |
| B49 | Count every sliced plate of a 3MF: sum by default, a visible line and a tick per plate, never the slicer's own total (`js/parser.js:219-251`, `index.html:922`, `tests/parser.test.js:143`, README row; check.md B1) | R33 | M | 2 | todo |
| B50 | Weigh a spool to correct what is left, and log every change in `refillHistory` (check.md C1) | R34 | M | 2 | todo |

**Batch 2026-12-04 (B29, B31, B32).** Cache-bust is now `?v=55`; `npm test` runs 825 tests in 186 suites.
New presentational CSS goes in a class, not `style=`: `tests/inline-style.test.js` allows only `style="display:none"`.
Tests that slice `index.html` by a class attribute should match a prefix (`class="btn-row`), since classes were added.

**Batch 2026-12-04 (B9, B6, B10).** Cache-bust is now `?v=40`; `npm test` runs 727 tests in 159 suites.
Follow-up: worktrees check the `.gcode`/`.3mf` fixtures out as CRLF under `core.autocrlf=true`, which
fails `tests/parser.test.js` 107 and 128 inside a worktree only (main passes). A `.gitattributes` with
`*.gcode eol=lf` (and `binary` for `.3mf`) fixes it.

**Batch 2026-12-04 (B11, B12, B13).** Cache-bust is now `?v=43`; `npm test` runs 740 tests in 162 suites.
New `tools/bump-cachebust.ps1` bumps every `?v=N` at once (`-WhatIf` to preview); index in `tools/README.md`.

**Batch 2026-12-04 (B16, B17, B18).** Cache-bust is now `?v=45`; `npm test` runs 760 tests in 168 suites.
`tests/deploy.test.js` fails when a new app file has no `put` line in `deploy.yml`. If a `describe`
callback throws, the node runner summary can still say `fail 0`: check the exit code and the `✖` count.

**Batch 2026-12-04 (B26, B27, B28).** Cache-bust is now `?v=52` (104 app references, 17 of them modulepreload
links); `npm test` runs 820 tests in 184 suites. A new app module needs a `modulepreload` line in `index.html`
as well as a `deploy.yml` put line (`tests/modulepreload.test.js` fails otherwise).

**Batch 2026-12-04 (B23 step 2, B24, B25).** Cache-bust is now `?v=50`; `npm test` runs 809 tests in 182
suites; emulator rules suite 177 pass. Firebase is 13.4.0 (`FIREBASE_SDK` in `firebase.js`); the Rules API
suite and the signed-in two-browser sync check still need Nick (token, sign-in). B26 must preload 13.4.0 too.

**Batch 2026-12-04 (B19, B20, B23 step 1).** Cache-bust is now `?v=48`; `npm test` runs 802 tests in 178
suites. `.gitattributes` keeps the `.gcode`/`.3mf`/`.stl` fixtures byte-exact, so worktrees pass now.
Tests that read `fb` must `await loadFirebase()` first; the stub has a `__firebaseStubFail` flag.

**Batch 2026-12-05 (B4 only).** Stopped after one row at the session's context budget. Cache-bust is now `?v=56`; `npm test` runs 840 tests in 190 suites. Money in new code goes through `fmt` (never a literal `$`), and archive views pass the entry's own `currencySymbol`. Next todo in order: B5, B7, then B8's rules-only step.

**Batch 2026-12-05 (B5 only).** Stopped after one row at the session's context budget. Cache-bust is now `?v=57`; `npm test` runs 855 tests in 195 suites. Customer fields live in `addons` on the sheet but are written top-level on the entry, never into `entry.addons` (rules) or products. Next todo in order: B7, then B8's rules-only step. Not checked in a browser: the printed quote layout (tests cover the markup).

**Batch 2026-12-05 (B7, B8 rules step).** Stopped after two rows at the session's context budget. Cache-bust is now `?v=58`; `npm test` runs 872 tests in 199 suites; emulator rules suite 182 pass. Money totals from `computeCost` are for the whole order and `hours` stays per unit: B14's rounding and rush apply to the order `total` (round the per-unit price, then multiply, so the quote's per-unit line stays clean). B8's client must save status with every other field unchanged (the member rule allows a diff on `status` only). Next todo in order: B8 client, B14, B15.

**Batch 2026-12-06 (B8 client, B14, B15).** All three done, merged and pushed. Cache-bust is now `?v=61`; `npm test` runs 904 tests in 206 suites. B14/B15 pricing tests live in `tests/pricing.test.js`. The archive CSV now ends `...,quantity,status,rush,rounding,overhead`; new columns go at the end. Checked in a browser (local): overhead, rush and rounding rows, status select and filters. Next todo in order: B21, B22, B33.

**Batch 2026-12-07 (B21, B22, B33).** All three done, merged and pushed; no todo rows remain. Cache-bust is now `?v=64`; `npm test` runs 940 tests in 220 suites. No rules change was needed: B21/B22 fields were part of B1 and deployed with B3. Checked in a browser (local): service reminders and Mark serviced, spool details and stock value, the red cross-check toast.

## B1 field list (approved 2026-12-04)

Nick approved the backlog as built (no rows struck or moved, B23 split when it is reached). On 2026-12-04
he asked for every row to be worked without stopping, taking the recommendation on each open decision:
B8, B16 and B29 are now todo or blocked with the choice written in, B30 and B34 are skipped.

All optional, so old documents stay valid. Types use the existing helpers (`strOrNum`, `str(max)`).

- Settings (`validSettings`): `vatPct`, `currencySymbol` (str 4), `quoteValidDays`, `paymentTerms`
  (str 1000), `monthlyOverhead`, `monthlyPrintHours`, `roundTo`, `rushPct`.
- Archive (`validArchive`): `vatPct`, `currencySymbol`, `quantity` (number), `customerName` (str 200),
  `customerContact` (str 500). `status` is added only if B8 is approved, with its own update rule.
- Product (`validProduct`): `quantity` (number).
- Printer (`validPrinter`): `maintIntervalHours`, `maintLastHours` (numbers).
- Spool (`validSpool`): `location`, `vendor` (str 100), `purchasedAt`, `driedAt` (str 10, `YYYY-MM-DD`).

Quote numbers come from the archive id, so there is no counter field and no counter race.

## How the L item splits

**B23 Firebase.** Step 1 (M): remove the top-level await in `firebase.js`; load the SDK on first use or
after first paint, and make every module that reads `fb` tolerate "not loaded yet" (sign-in button disabled
until ready). Local-only users stop waiting on the SDK. Step 2 (M): move the CDN imports from 10.13.0 to
13.x, fix any API changes in `firebase.js` and `tests/stubs/firebase.js`, rerun `npm test`, `npm run
test:rules` and a manual two-browser sync check (sign in, create group, join, edit, leave).

## Orchestrator hand-off (2026-12-04)

The first orchestrator session stopped at its context budget. State at 3cf6504:
- Every unblocked row up to B32 is done and deployed (cache-bust v55, 825 tests). B30 and B34 were skipped by decision.
- Last todo row: B33. Start it with `/backlog work`.
- B3 is still pending: `firebase login:list` shows the account, but its credentials have expired. Nick runs `firebase login --reauth`, then the next orchestrator runs `firebase deploy --only firestore:rules --project printpricer`, marks B3 done and sets B4, B5, B7, B14, B15, B21 and B22 to todo. B8 needs its own rules change and a second deploy before its client merges.
- At the end: check https://metacrystal.com/printpricer/ and decide whether a release is worth running.

**Update 2026-12-05.** B3 done: rules deployed after Nick's reauth. B4, B5, B7, B14, B15, B21 and B22 are todo.
B8 stays blocked until its own rules change is merged and deployed by hand; work B8 as two rows' worth: rules
first, then the client only after the orchestrator confirms the deploy.
