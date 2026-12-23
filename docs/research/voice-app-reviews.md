# voice-app-reviews
Model claude-sonnet-5-6, 2026-12-23. Pages: review feeds for 46 iOS app ids (20 country stores), Play listings/reviews for about 110 apps (12 languages), 1 Product Hunt page. Searches: about 13 iTunes, 5 web.

## Findings
Counts are written reviews; "low" = 3 stars or fewer. After dropping slicer/farm/learning apps: calculators 247 (62 low), inventory 264 (116 low).
F1 pattern: price/subscription/free cap is the top complaint: 49 of 116 low inventory reviews match price words (8 apps), 12 of 62 low calculator reviews (keyword count, floor). S1 S2 S3 S5 S9
F2 pattern: buyers accept a small one-time fee and reject subscriptions; several say they go back to Excel instead. S1 S2 S3 S4 S7
F3 some: a cap found only after data entry (20 spools, 2nd spool, 8 spools, 10 filaments) draws 1-2 star anger. S3 S8 S10 S2
F4 pattern: a forced account before first use is rejected (Spoolstock, SimplyPrint, BambuFarm). S3 S12 S13
F5 pattern: lost data after updates, no backup, or unusable offline; users ask for local use plus export/import. S3 S6 S9 S14
F6 pattern: spreadsheets are the substitute and the yardstick, both ways ("came from Excel"; "Excel is better"). 6 of 116 low inventory and 4 of 62 low calculator reviews name one. S1 S3 S4 S15
F7 some: calculators are faulted for leaving out labour, wear, markup/profit, waste (about 6 of 26 low in the largest one). S1 S16
F8 some: others say the opposite: too many inputs, unexplained fields, confusing layout, beginners lost. S15 S17 S18 S19
F9 pattern: input/locale bugs: decimals or comma refused, currency label says euro but computes dollars, dollar only, minutes entry unclear. S1 S16 S20
F10 some: wanted on a quote: share with client, company name/logo, editable PDF, set own selling price, taxes, discount, quantity per plate. S18 S16 S21 S4
F11 pattern: inventory: want the number of rolls per material and to add a roll to an entry. S5 S7 S11
F12 pattern: inventory: named colours, not hex only; 24 reviews in 10 apps mention colour/hex (9 low, includes praise). S7 S11 S22
F13 pattern: want usage deducted by a print record or a g-code log, and to edit or correct a wrong entry. S5 S11 S23 S8
F14 pattern: barcode/QR scanning is unreliable: 9 of 57 low Spoolstock reviews (both stores) match scan words; scan crashes elsewhere. S3 S24 S25
F15 some: missing printer presets (Snapmaker U1, X2D) and a generic printer that cannot be deleted annoy. S21 S26 S27
F16 some: storage locations and sorting by remaining/material are praised or requested (shopping list, dryer, sets). S3 S5
F17 some: paying happens: lifetime about 10 euro called worth it, "happy to pay $20" for a local app; over about $25 lifetime called too dear. S8 S3 S1
F18 some: a subscription front end for a self-hosted free server gets near-uniform 1 star (12 of 14). S9 S28
F19 single: farm voices are few; one 36-printer farm values desktop/phone sync; one user with about 500 spools finds the app very slow. S6 S3

## Candidates
- Stay free with no account and no spool/quote cap, and say so on the first screen (F1-F4). exists (free, no account); the on-screen claim is partly (brief lists only the "files never uploaded" line).
- If money is ever wanted: tip or one-time, never subscription or a cap added later (F1-F3, F17).
- Name "leaving a spreadsheet" and "leaving a subscription tracker" in positioning (F2, F6).
- Spool CSV export to match the CSV import, and a visible backup reminder (F5). partly (JSON backup, CSV import, quote CSV exist).
- Roll count per material/colour, with a reorder/shopping view (F11, F16). partly (spools, shortage warning; check for grouping).
- Editable usage history on a spool; deduct from a saved quote or parsed file (F13). not listed in brief; check the code first.
- Colour name field beside the swatch (F12). not listed in brief; check the code; needs a rules change if a new field.
- Accept decimal comma; hours+minutes entry (F9). not listed in brief; check the code first.
- Short "simple" input view or hints on unfamiliar fields (F8 against F7). partly (help.js); all cost factors of F7 exist.
- Logo/business name on the printed quote; discount line (F10). partly (customer quote and share link exist).
- Confirm before delete; delete or replace any default printer (F15, S29). not verified here.
- Do not build barcode scanning or a bundled filament database (F14). Brief's "no" still holds.
- Do not build a phone app just to compete on stores: dozens of 2025-26 entrants with 0-5 ratings. Brief silent.
- Printer connection / Spoolman link: requested by a few (S3 S10); Spoolman front ends draw little and angry use. Brief's "no" still holds.
- NFC/QR labels: asked for by some inventory users (S3 S5); scanning is the weak part (F14). Treat printed QR labels as a minor option, NFC as no.
- Resin mode: a few requests only (S3 S30). Brief's "no" holds.

## Detail
### Per app (written reviews / low; store P=Play, A=App Store; mean stars of written reviews)
Spoolstock P 93/52 3.0; A 9/5 2.7. Listing 3.99, 203 ratings, 10K+ installs.
3D Print Cost Calculator (com.threed_print_calculator) P 48/26. Listing 3.95, 180 ratings, 10K+. Same-titled apps: electrogeek P 13/5, codeensis PrintCost P 17/2.
3D Print Pricing (com.ivan...) P 40/5 4.5. 3D Printing Price Calculator P 34/4 4.5. 3D Print Filament Tracker (com.filament3d) P 32/13 3.8. Spool Buddy A 32/2 4.7. My Filaments P 16/10 2.9. Spoolman GO P 14/13 1.3. PrintMate A 14/1 4.7. my_pkg cost estimate P 14/4. Spool 3D A 12/3, P 7/2. Spooly P 11/0.
SimplyPrint (farm/remote tool, left out of the totals): A 14/7; P about 60/31; listing 4.37, 383 ratings.
Ratings without text are not counted. Keyword matching is multilingual but partial.

### Price (F1-F3, F17)
- Spoolstock: 35 of 57 low reviews (both stores) match price/subscription/limit words, 2024-06 to 2026-06; the v1 to v2 move to subscription is called bait and switch (2024-06); limit revealed after 20 rolls (2026-05).
- Largest calculator: about 9 of 26 low reviews (hand count, single pull) on paywall/price, 2023-10 to 2026-11. One made it free in Excel and would pay 2-3 euro lifetime (2023-10); $25 lifetime called "daylight robbery" (S1).
- com.filament3d: subscription on first screen (2026-02, 2026-10), no lifetime option (2026-02/03/05).
- A Spoolstock user would pay "$20 for working local app with local export/import" (2025-07, S3).
- Praise: Spool Buddy for no subscription/ads/account with optional tips (S5); krausgedruckt for fair one-time unlock, core free (S4).
- One buyer of an annual plan never got it unlocked after paying 3 times (2026-12, S6).

### Trust (F4, F5)
- "requires to be connected to Internet and is totally useless without" (fr, 2025-06, S14).
- Data gone after update/login failure (Spoolstock A; com.filament3d A 2025-12-10; dekoa P history vanished 2026-02). One Spool Buddy iCloud/crash issue forced re-entry (2026-07; not confirmed fixed).

### Quotes and calculators (F7-F10, F15)
- "too much info" and add-printer loop (au, 2025-09, S19). No printer list or PLA preset, paid app (2022, S19).
- Requests: hours+minutes, saved presets, filament deduction per calculation (S1); logo, PDF catalogue (S18); extras like magnets and screws, dryer cost (S16; BOM exists here).

### Inventory (F11-F16)
- Spool Buddy roll count asked about 4-5 times 2025-10/11, later added. Editing logged usage asked 2026-07, 08, 12-09, still missing.
- Excel import/export and purchase date/price asked 2025-11/12 (both mostly exist here).
- My Filaments also faulted for intrusive ads (about 6 of 10 low).

### Sample limits
Small counts per app; hobbyists dominate. Early 5-star clusters on some new apps (e.g. 4 Russian 5-star in a week) look seeded. No reply from any vendor was tallied.

## Not reached
- alternativeto.net (Spoolman and calculator pages): comments; search showed none, pages not opened.
- producthunt.com other listings (Calc3DPrint, Printforge CRM, PrintMate): comment threads.
- g2.com/capterra.com 3DPrinterOS, DigiFabster: farm/print-shop reviews; only search summaries seen, not used as findings.
- Trustpilot, Reddit: blocked, not this angle.

## Sources
Play = https://play.google.com/store/apps/details?id=<pkg>; Apple = https://itunes.apple.com/<cc>/rss/customerreviews/page=1/id=<id>/sortby=mostrecent/json (cc=us unless said). All opened 2026-12-23; dates are review ranges.
S1 https://play.google.com/store/apps/details?id=com.threed_print_calculator - reviews - 2023-2026
S2 https://play.google.com/store/apps/details?id=com.ivan.calc3dprintflutter - reviews - 2026
S3 https://play.google.com/store/apps/details?id=io.pixelbus.spoolstock - reviews - 2024-2026
S4 https://itunes.apple.com/us/rss/customerreviews/page=1/id=6502561182/sortby=mostrecent/json - krausgedruckt calculator - 2025-2026
S5 https://itunes.apple.com/us/rss/customerreviews/page=1/id=6752347588/sortby=mostrecent/json - Spool Buddy (and de store) - 2025-2026
S6 https://play.google.com/store/apps/details?id=com.codeensis.printcost - reviews - 2026
S7 https://play.google.com/store/apps/details?id=com.filament3d - reviews - 2025-2026
S8 https://itunes.apple.com/us/rss/customerreviews/page=1/id=6743996044/sortby=mostrecent/json - PrintMate - 2025-2026
S9 https://play.google.com/store/apps/details?id=com.spoolmango.android - Spoolman GO reviews - 2026
S10 https://play.google.com/store/apps/details?id=com.filamentgenius - reviews - 2025-2026
S11 https://play.google.com/store/apps/details?id=com.fab3dmaker.myfilaments - reviews - 2025-2026
S12 https://itunes.apple.com/us/rss/customerreviews/page=1/id=1519749400/sortby=mostrecent/json - SimplyPrint - 2021-2026
S13 https://itunes.apple.com/us/rss/customerreviews/page=1/id=6757677427/sortby=mostrecent/json - BambuFarm reviews - 2026
S14 https://itunes.apple.com/fr/rss/customerreviews/page=1/id=6480470069/sortby=mostrecent/json - Spoolstock iOS (also ca, dk, gb) - 2024-2026
S15 https://play.google.com/store/apps/details?id=com.danverse.costscalculator - reviews - 2025-2026
S16 https://play.google.com/store/apps/details?id=ar.com.electrogeek.printcalc - reviews - 2025-2026
S17 https://play.google.com/store/apps/details?id=com.spoolsense.app - reviews - 2026
S18 https://play.google.com/store/apps/details?id=com.sp.a3dprintingitemcostcalculator - reviews - 2025-2026
S19 https://itunes.apple.com/us/rss/customerreviews/page=1/id=1518476783/sortby=mostrecent/json - Cost Calculator Pro (also au, de) - 2022-2025
S20 https://play.google.com/store/apps/details?id=my_pkg.myapp - reviews - 2024-2026
S21 https://play.google.com/store/apps/details?id=com.spool3d.printcost - reviews - 2026
S22 https://play.google.com/store/apps/details?id=com.slcmotor.filamenttracker - reviews - 2025-2026
S23 https://play.google.com/store/apps/details?id=eu.spooly.app - reviews - 2026
S24 https://play.google.com/store/apps/details?id=com.spooltrac - reviews - 2025-2026
S25 https://play.google.com/store/apps/details?id=uno.filament.android - reviews - 2025-2026
S26 https://itunes.apple.com/us/rss/customerreviews/page=1/id=6758672926/sortby=mostrecent/json - Spool 3D iOS - 2026
S27 https://itunes.apple.com/us/rss/customerreviews/page=1/id=6757280580/sortby=mostrecent/json - 3DPrinter Cost Calculator - 2026
S28 https://www.producthunt.com/products/makerprice - no reviews or comments - 2026-01/03
S29 https://play.google.com/store/apps/details?id=com.spool3d.printcost - swipe delete complaint - 2026
S30 https://play.google.com/store/apps/details?id=com.appricode.filamentdepot - reviews - 2025-2026
