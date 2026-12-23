# r3-who-has-it
Claude Sonnet 5.6, 2026-12-23. About 60 tool calls; source of 8 open-source repos searched, about 16 closed tools' pages or script bundles read, about 8 searches.

## Findings
- F1 pattern: a minimum price or setup fee exists in print-price-bench, printmetric and Plateprice; most tools checked show none. This app has none (calc.js:80-82 charges labour and shipping once per order). S2 S4 S17
- F2 pattern: summing every sliced plate is common (3DCoster, printpaca, bare-box, printcalc, BenchTare, print-price-bench). This app reads only the heaviest plate, silently (parser.js:241-253). S1 S2 S3 S5 S6 S9
- F3 some: .bgcode is read by Prusa's calculator, BenchTare, bare-box and printcalc; this app's file list omits it (index.html:107). S3 S6 S9 S21
- F4 some: a backup reminder was found only in PrintMate (weekly). This app has backup and restore (storage.js:172-240), no reminder found by grep. S12
- F5 pattern: deposit and balance are now in PrintMate, FoxTrack, printpaca and the 3D Print Pricing listing; due dates in PrintMate, FoxTrack, MakerQ, Bambuddy. This app has neither. User demand is weak (notes: none of 10 PrintMate reviews mention deposits). S5 S11 S12 S22
- F6 pattern: stock given back on cancel or delete is done by 3DCoster, FoxTrack, printpaca (items). This app deducts on quote stamp, offers an 8 s undo, and delete does not restore (archive.js:376-382, 566-576). S1 S5 S11
- F7 some: a customer document without grams and hours is normal (3DCoster, print-price-bench, bare-box, printpaca). This app's quote link and print show filament grams, hours and printer with no option to hide (share.js:188,195). S1 S2 S5 S6
- F8 pattern: "alone" claim BROKEN for spool run-out forecasting (Bambuddy, SpoolPilot; Spooly by a directory listing). S13 S15 S19
- F9 some: "alone" claim BROKEN for maintenance reminders inside a pricing tool (3DCoster per-printer hours alert; FoxTrack by hours or days). S1 S11
- F10 some: "alone" claim BROKEN for a calculation carried whole in the address: PrintFarm Pricer "Copy link" puts inputs after #s=, read back in the browser. It reopens the calculator; no found tool sends a read-only customer quote this way. S10
- F11 single: group sharing by join code still standing after searches "team invite code filament inventory quotes free", "craft pricing app share join code" and source checks. Nearest: FoxTrack invite links (paid Farm plan); print-price-bench shared saved jobs when run as a claude.ai artifact. S2 S11
- F12 single: warnings when a sliced file's own numbers disagree: still standing after one search ("warns when gcode weight and time don't match slicer") and a BenchTare bundle check. Weakest of the verdicts. S9
- F13 some: fee presets, stock with deduction, quote archive with status, product catalog and group sharing together and free: still standing. 3DCoster has the first four but no group sharing found; FoxTrack's team sharing is paid; printpaca is self-hosted with a different sharing model. S1 S5 S11
- F14 single: new since October and in no note: "3D Print Pricing" (calculator plus CRM, listed on Product Hunt 2026-12-01, free to start, 21-day trial, web/iOS/Android sync, per a directory page). S22

## Candidates
- Minimum order price / setup fee (F1): not in the app.
- Sum all plates, or say which was read (F2): partly (reads one).
- .bgcode (F3): not in the app.
- Backup reminder (F4): partly (backup exists).
- Deposit, due date, open-jobs list (F5): partly (status filter only).
- Give stock back on cancel/delete (F6): partly (8 s undo).
- Hide printer/grams/hours on the customer quote (F7): not in the app.
- Spool list CSV export: not found in the app (CSV import exists, spools.js:119); Spoolman, Bambuddy and FoxTrack export. S11 S13 S14
- Run-out forecast, maintenance reminders (F8 F9): exist; do not claim as unique.
- Join code sharing, file cross-checks (F11 F12): exist.

## Detail
y yes, n no, p partly, u unknown (not mentioned or not checked), - not applicable. "n" for a closed tool means its page or bundle shows the feature's absence or a scope that excludes it; treat it as weaker than a source-code "n".

Features: 1 min price/setup fee; 2 sums all plates; 3 .bgcode; 4 decimal comma; 5 fee presets dated or by country; 6 markup and margin apart; 7 price to profit; 8 backup + reminder; 9 weigh spool; 10 stock off/back; 11 due date + open jobs; 12 deposit/balance; 13 failed print takes filament; 14 quote can hide printer/grams/hours; 15 several items per quote; 16 re-price saved products; 17 estimate vs actual; 18 spool export.

Columns: 3DC 3DCoster, PPB print-price-bench, PCA printcalc, PME printmetric, BB bare-box, SC SlicerCost, 3DP 3D Print Calc, PFP PrintFarm Pricer, PPL Plateprice, PTS printtosell.de, C3D creative3dptools, PRU Prusa calculator.

### Calculators
| # | 3DC | PPB | PCA | PME | BB | SC | 3DP | PFP | PPL | PTS | C3D | PRU |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
|1|n|y|n|y|n|u|u|n|y|n|n|n|
|2|y|y|y|p|y|u|p|n|n|n|n|u|
|3|n|n|y|n|y|n|n|n|n|n|n|y|
|4|u|u|u|u|y|u|u|u|u|u|u|u|
|5|p|p|n|n|p|p|p|y|u|y|p|n|
|6|u|y|p|p|p|y|p|u|u|p|p|p|
|7|p|y|n|n|y|u|p|y|u|u|n|u|
|8|p|p|u|n|n|u|u|p|u|n|n|u|
|9|n|n|n|n|p|u|u|n|u|n|n|n|
|10|y|n|n|n|n|u|u|n|u|n|n|n|
|11|n|n|n|n|n|u|n|n|u|n|n|n|
|12|n|n|n|n|n|u|n|n|u|u|n|n|
|13|n|n|n|n|n|u|n|n|u|u|n|n|
|14|y|y|u|n|y|p|p|n|u|u|n|u|
|15|n|n|n|n|n|y|y|n|u|u|n|u|
|16|u|u|n|n|n|u|n|p|u|n|n|n|
|17|n|n|n|n|n|n|n|u|u|n|n|n|
|18|p|n|n|n|n|n|u|u|u|n|n|n|

Columns: BT BenchTare, PPA printpaca, SPP SpoolPilot, FM FilaMeter, KG krausgedruckt, PM PrintMate, FT FoxTrack, MQ MakerQ, SP SimplyPrint, PG Printago, SM Spoolman, BBD Bambuddy.

### Order and stock tools
| # | BT | PPA | SPP | FM | KG | PM | FT | MQ | SP | PG | SM | BBD |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
|1|n|n|u|u|u|u|u|u|u|u|-|n|
|2|y|y|u|u|u|u|u|u|u|u|-|p|
|3|y|n|u|u|u|u|u|u|u|u|-|n|
|4|u|u|u|u|u|u|u|u|u|u|y|y|
|5|n|p|y|u|u|p|p|u|u|u|-|n|
|6|p|p|u|u|u|u|u|p|u|u|-|n|
|7|u|y|u|u|u|u|u|u|u|u|-|n|
|8|p|p|u|u|u|y|p|p|u|u|p|p|
|9|u|p|n|u|u|u|u|u|p|u|y|p|
|10|p|p|u|u|u|p|y|p|u|p|-|p|
|11|n|p|u|u|u|y|y|y|u|u|-|y|
|12|n|y|u|u|u|y|y|u|u|u|-|n|
|13|p|n|u|u|u|u|y|n|p|p|p|y|
|14|p|y|u|u|u|u|p|u|u|u|-|n|
|15|u|y|u|u|u|u|y|u|u|u|-|n|
|16|u|u|u|u|u|u|u|u|u|u|-|u|
|17|y|n|u|u|u|u|p|u|u|u|-|p|
|18|u|p|u|u|u|u|y|u|u|u|y|y|

### Evidence, once per tool
- 3DC S1: threeMfParser.ts loops every plate; db/stockEvents.ts deducts and returns; MaintenanceAlertModal.tsx; generateQuotePdf.ts prints one line; 18 is an asset CSV export.
- PPB S2: src/page.html. Fees are US only.
- PCA S3, PME S4 (client PDF shows duration, material, printer), BB S6 (app.js:89 replaces the comma).
- PPA S5: docs/configuration.md:483 (all plates); invoices.go:351-372 (stock restored on cancel); payments and balance due.
- SM S14: utils/numeric.ts parseDecimal; spool.py /{spool_id}/measure; api/v1/export.py.
- BBD S13: services/stock_forecast.py, spool_csv.py, print_log counts failed runs, projects due_date; no bgcode hit in code search.
- BT S9: JS bundle names .bgcode, sums plates, includes failed attempts; recorded vs estimated usage.
- PFP S10: app.js #s= link; data.js Etsy fees by region, policy dated 2026-02-13.
- SC S7, 3DP S8, PPL S17, PTS S18, C3D S20, PRU S21, SPP S15, PM S12, FT S11, MQ S16, SP S23, PG S24, FM S25, KG S26.

### Twelve most important
| tool | kind | price today | status | best at | top complaint (count, source) |
|---|---|---|---|---|---|
|3DCoster S1|direct|free, MIT|v1.9.0 2026-07-03; push 2026-10-22|parse, stock, quotes in one free app|wear counted once per job (1 issue of 2 open, S1)|
|print-price-bench S2|direct|free|v1.5.0 2026-12-06|min price, price-to-profit|no user voice found|
|BenchTare S9|direct|public beta, no account|page read 2026-12-23|.bgcode, plates, actual usage|wants offline version (1 person, repeated; notes, S27)|
|printpaca S5|direct|free, self-hosted|v1.2.0 2026-11-05; push 2026-12-17|quotes to invoices and payments|no user voice found (0 issues)|
|SlicerCost S7|direct|free|© 2026, no date|markup and margin side by side|no user voice found|
|3D Print Calc S8|direct|free; Studio $19 once|no date|multi-design quotes|no user voice found|
|PrintFarm Pricer S10|direct|free; Pro $24 once|fee data 2026|regional fees, share link|no user voice found|
|FoxTrack S11|adjacent|free; Pro $12, Farm $39 /mo|changelog 2026-12-19|orders, deposits, stock that follows jobs|no user voice found|
|PrintMate S12|adjacent|$2.99/mo, $9.99/yr, $29.99 once|v2026.12.01|backup reminder, deposits, deadlines|PayPal invoices (1 of 10 web reviews, all 5 stars; notes)|
|Bambuddy S13|substitute|free|v.1.4.1 2026-12-23|actual cost, stock forecast|money features requested and declined (4+ requests; notes)|
|Spoolman S14|substitute|free, MIT|v0.27.1 2026-10-31; push 2026-12-23|spool weights and export|OpenPrintTag wanted (+30 on #776)|
|SpoolPilot S15|adjacent|free tier; Pro $17.99/mo after $7.99 first month, $149.99/yr, $349 once|no date read|forecast, real fees|no user voice found beyond 5-star reviews (notes)|

### New since 2026-10-01 (d)
"3D Print Pricing" (S22) is the only one confirmed through a page and not in the notes. The directory page names no maker and has no comments. Launch date is the Product Hunt feature date as the page gives it.

## Not reached
- Reddit (refuses). FilaMeter: JS shell, loaded chunks show no pricing features, so all u. krausgedruckt: store page only. SimplyPrint help pages. Spooly Play listing came back truncated.
- Seen only in search results, not opened, so unverified: ELAIA "3D Print Pricer" (elaia-studios.itch.io), github.com/Flux76HQ/3dprint_pricing, cotiza3d.com, Makr3D.
- Share links of Prusa, OmniCalculator, miniwebtool and printtosell not checked for where the data lives.
- Decimal comma in this app: not tested in a browser (number inputs follow the browser locale; only CSV import handles it, spools.js csvNumber).

## Sources
S1 https://github.com/Waarangel/3dcoster - source, issues - 2026-10-22 - 2026-12-23
S2 https://github.com/JarvisAKF/print-price-bench - source - 2026-12-07 - 2026-12-23
S3 https://github.com/Gunderson3d/printcalc - source - 2026-12-04 - 2026-12-23
S4 https://github.com/theo79/printmetric - source - 2026-11-09 - 2026-12-23
S5 https://github.com/SkilledAlpaca/printpaca - source, docs - 2026-12-17 - 2026-12-23
S6 https://github.com/fatgeek/bare-box - source - 2026-12-17 - 2026-12-23
S7 https://slicercost.com - product page - 2026 - 2026-12-23
S8 https://3dprintcalc.app - product page - n/a - 2026-12-23
S9 https://benchtare.com/ - page and JS bundle - n/a - 2026-12-23
S10 https://printfarmpricer.com - page and scripts - n/a - 2026-12-23
S11 https://foxtrack.studio/changelog - page and changelog - 2026-12-19 - 2026-12-23
S12 https://apps.apple.com/us/app/id6743996044 - PrintMate listing - 2026-12 - 2026-12-23
S13 https://github.com/maziggy/bambuddy - source - 2026-12-23 - 2026-12-23
S14 https://github.com/Donkie/Spoolman - source, issues - 2026-12-23 - 2026-12-23
S15 https://spoolpilot.app - product page - n/a - 2026-12-23
S16 https://makerq.io/faq - product page - n/a - 2026-12-23
S17 https://plateprice.app - product page - n/a - 2026-12-23
S18 https://printtosell.de/preisrechner - calculator - fees as of 2026-11 - 2026-12-23
S19 https://alternativeto.net/software/spooly-filament-manager/about/ - directory listing (search result text) - n/a - 2026-12-23
S20 https://creative3dptools.pages.dev - calculator - 2026 - 2026-12-23
S21 https://blog.prusa3d.com/3d-printing-price-calculator_38905/ - calculator - n/a - 2026-12-23
S22 https://prori.ai/products/3d-print-pricing--1dacd9c7-3cfc-4f8e-aa75-95b42c217ca0 - directory listing - 2026-12-01 - 2026-12-23
S23 https://simplyprint.io/pricing.md - pricing - n/a - 2026-12-23
S24 https://printago.io/changelog - changelog - 2026-12-21 - 2026-12-23
S25 https://filameter.com - page and chunks - n/a - 2026-12-23
S26 https://apps.apple.com/us/app/id6502561182 - krausgedruckt listing - 2026-11-29 - 2026-12-23
S27 https://forum.bambulab.com/t/259805 - BenchTare thread (read by an earlier worker) - 2026-10-12 - n/a
