# Leavers and wishers (leavers-wishers)

Model: Claude Sonnet 5.6. Date: 2026-12-23. About 45 pages and issue lists opened, about 25 searches run.
Questions served: Q1, Q3, Q4. Vendor-written sources are marked (v) and weighed down.

## Findings
- F1 pattern: price is still worked out in home-made sheets despite many calculators. S8 S9 S11 S12 S14 S15 S16
- F2 pattern: people want a job log with an outcome (sold, stock, failed, scrap, personal) and grams lost, so the failure rate is measured, not guessed. S2 S13 S17 S18(v)
- F3 some: stock should be reserved for open orders, with a shopping/reorder list; running out of a colour mid-order. S4 S17 S19
- F4 single: realised profit differs from the estimate (actual fees, refunds, discounts); hand CSV matching gets abandoned. S18(v)
- F5 pattern: multi-plate, multi-part projects need totals and per-plate progress (3 of 10 done). S2 S6 S10
- F6 pattern: spool weight needs a history with reasons, and a way to enter a weighed remainder. S1 (#751) S6 S4
- F7 pattern: spool data must move in and out as CSV; people retype from Excel, or copy out to do sums. S1 (#566 #212 #705 #572)
- F8 some: minimum order charge (one-hour minimum, small jobs). S11 S12
- F9 some: per-unit licence fee and design time spread over expected sales. S11 S12 S24
- F10 some: separate labour rates or stages (prep, support removal, finishing, packing); per-order vs per-plate time. S11 S12
- F11 some: the price is set by the market and cost is only the floor. S11 S14
- F12 single: subscriptions and crashes send people back to Excel. S19
- F13 pattern: hand entry is the burden that kills trackers; logs drift within weeks. S17 S18(v) S19 S1(#751)
- F14 single: broken NFC/barcode scanning draws repeated complaints. S19
- F15 some: shared stock between several people (friend, makerspace, small company). S1 (#501 #852)
- F16 single: whether spool cost includes VAT should be recorded. S3 (#2997)
- F17 pattern: cost tools should read the inventory's actual spool price; a price change should flow through. S5 S2(#1572) S8
- F18 pattern: the biggest open-source votes are printer and hardware integrations (Bambu, OpenPrintTag, NFC). S1 S7
- F19 some: measured wattage (smart plug) instead of a guess. S6 S9 S2(#1251)
- F20 single: markup is confused with margin. S11

## Candidates
- Job/print log with outcome and measured failure rate fed back into failure % (F2): partly (failure % is typed in; no log)
- Reserve grams for open quotes/orders; "to buy" list (F3): partly (run-out forecast and shortage warning exist)
- Actual fees, refunds and discount recorded on an archived quote, estimate vs actual (F4): partly (status, monthly dashboard)
- Project view: several plates summed, per-plate done count (F5): partly (product catalog, multi-filament); check multi-plate 3MF
- Spool weight history with note; "set remaining from scale reading" (F6): not listed in brief; check the code
- Spool CSV export to match the import (F7): partly (CSV import and JSON backup exist)
- Minimum order charge field (F8): not listed in brief; small
- Licence fee per unit and design cost spread over N units (F9): partly (BOM add-ons, labour)
- Labour split into named stages; setup once per order (F10): partly (labour)
- "Your floor" wording beside target price (F11): partly (break-even and target price exist)
- VAT included/excluded flag on spool cost (F16): partly (VAT %)
- Finished-goods stock and craft-fair tally: brought, sold, returned, event fee (F2, detail D): no
- Keep free, no account (F12): exists
- Spool price flows into estimates (F17): exists for new estimates, check saved catalog items
- Shared group stock (F15): exists (group sync)
- Printer integration, NFC, barcode (F14 F18): no; the earlier "do not build" still holds
- Manual wattage (F19): exists

## Detail
### A. Spoolman issues by thumbs-up (S1)
#776 OpenPrintTag 30; #217 Bambu integration 21; #156 15; #69 auto density 15; #501 auth/multi-tenancy 12; #552 filament picture 11; #356 fuzzy search 11; #723 NFC 9; #739 filter by colour 8; #685 labels 8; #600 sort by extra field 8; #88 price per spool 7; #68 QR URL 7; #751 weight-decrement history 7 (cannot remember whether it was taken off; falls back to a text file); #705 import/export 6; #789 barcode 6; #882 unopened filaments 5; #852 multi-user roles 5; #572 total available 5 (copies spools to a sheet to add up); #566 CSV/Excel 4; #212 CSV/XML 4; #406 Home Assistant add-on 3.
### B. bambuddy (S2, S3, S5)
- #1467 (2026-05-20, closed): "Today users have to calculate these values manually in spreadsheets or external tools". Asks electricity, depreciation, maintenance, failures, labour, packaging, shipping, taxes, margin. One commenter says it should not be a cost tracker. Spoolman #938 has the same text, so it is one voice.
- #1898 (2026-07-05): outcome good/reject, for prints "completed but scrap", now tracked on paper or a sheet; a commercial user agrees.
- #1897: progress per file, e.g. 13 plates x 10 sets, tracked on an external sheet.
- #1572 (2026-05): costs only from defaults; spool price change does not change cost. #2997 (2026-08-29): VAT basis. #2988: suppliers list kept in ERP or sheet. #3557: maintenance log with comment and CSV. #694, #1251 (6 votes): depreciation, measured electricity.
### C. OctoPrint plugins (S4, S5)
FilamentManager: notes on filament profiles #113 (10), colour swatch #153, archive spools #106, barcode #177, import/export #21. SpoolManager: enter weighed remaining weight #202 (5), "shopping list" print-out #179 (4), multi-tool #46 (6). CostEstimation: support SpoolManager #2 (6), pull from Spoolman #24. PrintJobHistory: integrate SpoolManager #75 (8), Spoolman #233. Theme: cost tool must read inventory.
### D. What home-made sheets have that tools lack
- Job log with Result: Sold/Stock/Failed/Personal; spool picked per job with used/left/low at 150 g; failure rate from own log; profit counted on Sold and Failed only; per-printer hours and payback against purchase price (S13).
- Cost per plate with smart-plug wattage, later a date and colour column (S9).
- Parts list of 10+, split across printers, currency and VAT, postage; at least 6 people asked for the link (S10; one thread).
- Paid Etsy templates (search snippets only, pages refused): print log, material tracker, client tracker, order queue, shipping, profit by channel, failed-print log, restock level, printer payback, craft-fair brought/sold/returned. Prices seen about $3.89 to $29.49. Not opened, so not used as evidence.
- Forum: shared Google Sheet with hardware and post-processing; later wish to capture actual spool price (S8).
- Home-built tools: HA add-on with spool weight log, per-project cost, kWh per print, spend by purchase place, last-dried date; issue #66: parts cancelled mid-print did not correct weight (S6). "The Moment" was built because Prusa Connect kept no filament or cost log (S7).
### E. Forum wishes
- S11 (2026-10): saved profiles, per-stage labour rates, default failure 10%, minimum charge, batch, quote export, manual vs slicer data kept apart. Replies: per-print licence fees; "Costs don't set prices. Markets set prices."; 30% markup is not 30% margin.
- S12 (2026-07 to 12): formulas, one-hour minimum, licence per unit, development cost over expected units, partial last plate. Several tool makers self-promote; the calculator space is crowded.
- S15 (2024): wants to "spit out a part quote without needing to use a spreadsheet", with images, logo, date, settings.
- S17 (2026-07 to 10, 8-printer user; some posters are vendors): colour ran out mid-order; typed logs drift within a week; reserve grams per open order; log failed prints in grams.
### F. Why people leave or refuse to pay
- Spoolstock iOS (131 ratings, 4.56; about 35 recent reviews, 2024-06 to 2026-11). Praise: not re-buying owned filament, locations, per-print cost for accounting, web plus phone. Complaints: subscription ("I'll continue using my excel spreadsheet before I pay a monthly fee", 2025-11), crashes (2025-02/03), NFC/barcode fails (2025-03, 2025-11, 2026-03), manual entry (2024-08, 2026-04), no offline (2025-08), no total time per project, fear of abandonment (2026-02), wants slicer import.
- One tool maker says they built it because each quote meant "20 minutes redoing these sums in a spreadsheet" (S16, v).
- Open-source calculators on GitHub get little engagement (53 and 23 stars); issues are bugs (settings not saved, profiles lost), no wish signal (S25).
- Google suggestions lead with "excel" and "template": demand for a sheet is real (S26).

## Not reached
- reddit.com (search tool blocked): threads on leaving a tracker or calculator.
- etsy.com listings and market pages (403): template tabs, columns, reviews.
- Capterra, softwareadvice for Craftybase (403): churn reasons. Search summaries only.
- Shopify app reviews (404). engineeringmonkey.gumroad.com product (404). 3ddb.gumroad.com/l/Etsy (no content returned).
- App Store reviews for calculator apps (feed empty).
- Search summaries only, not used as evidence: dev.to/ibudahin and dev.to/zahidthani Etsy profit articles; Craftybase reviews; forum.bambulab.com/t/cost-calculation-filament-time-energy-consumption/106190.
- community.home-assistant.io/t/blueprint-bambu-lab-3d-printer-cost-notification-telegram-bambu-hacs/934966 (not opened).
- Printables calculator pages and comments (not found). Browser extensions (not searched).

## Sources
All opened 2026-12-23. "n/d" = no date recorded.
- S1 https://github.com/Donkie/Spoolman/issues - issues by reactions - n/d
- S2 https://github.com/maziggy/bambuddy/issues - #1467 #1898 #1897 #1572 #1251 - 2026-05 to 07
- S3 https://github.com/maziggy/bambuddy/issues/2997 - VAT basis - 2026-08-29
- S4 https://github.com/OllisGit/OctoPrint-SpoolManager/issues and https://github.com/malnvenshorn/OctoPrint-FilamentManager/issues - n/d
- S5 https://github.com/OllisGit/OctoPrint-CostEstimation/issues and https://github.com/OllisGit/OctoPrint-PrintJobHistory/issues - n/d
- S6 https://github.com/cgradl/filament-manager - user-built HA add-on, README and issues - n/d
- S7 https://community.prusa3d.com/forum/prusa-connect-prusalink/the-moment-automatic-filament-tracking-and-cost-logging-for-prusalink-printers/ - maker post - n/d
- S8 https://forum.bambulab.com/t/project-cost-estimation-in-bs/22185 - 2024-05 to 2025-01
- S9 https://forum.bambulab.com/t/proposal-for-a-very-simple-cost-assessment-of-3d-printing/221025 - 2026-01 to 05
- S10 https://forum.bambulab.com/t/filament-calculator-excel-template-job-calculation/131530 - 2025 to 2026
- S11 https://forum.bambulab.com/t/feature-request-integrated-print-cost-selling-price-calculator/260689 - 2026-10-06
- S12 https://forum.bambulab.com/t/pricing-a-print-job-how-much-to-charge-for-a-print/256018 - 2026-07 to 12
- S13 https://dev.to/blackspectre512/what-does-a-3d-print-really-cost-spreadsheet-formulas-for-pricing-prints-ha3 - spreadsheet write-up - n/d
- S14 https://forum.bambulab.com/t/how-do-you-price-a-given-print/36732 - 2023 to 2024
- S15 https://forum.bambulab.com/t/in-slicer-part-quotation/69530 - 2024
- S16 https://stimalo.com/blog/3d-print-cost-calculation/ - tool maker (v) - n/d
- S17 https://forum.bambulab.com/t/we-need-better-tools-for-managing-our-print-farm/10484?page=2 - 2026-07 to 10
- S18 https://spoolpilot.app/resources/3d-printing-profit-calculator - vendor (v) - n/d
- S19 https://apps.apple.com/app/id6480470069 - Spoolstock reviews (read by review feed) - 2024-06 to 2026-11
- S24 https://forum.bambulab.com/t/big-news-a-little-question/246829 - new seller, licence and design time - n/d
- S25 https://github.com/AndreasReitberger/3D-Print-Cost-Calculator and https://github.com/jkga/3dpcalc - issues - n/d
- S26 Google search suggestions for "3d print pricing calculator" and "3d print pricing spreadsheet"
