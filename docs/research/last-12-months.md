# The last twelve months (Dec 2025 - Dec 2026)

Model: Sonnet 5.6. Date: 2026-12-23. Pages opened: about 27. Searches run: about 28.
"Search lead" = seen only in a search result summary, page not opened. Do not cite those without opening them.

## Findings

- F1 (pattern, S12 S13 S14 S15 S16): several free or cheap print-costing tools surfaced in late 2026 (3D Print Calc, Plateprice, makeyourprice, BenchTare). Free + browser + no account is already matched by rivals.
- F2 (pattern, S12 S13): makers ask for a per-order fee, setup/handling time and a minimum price, so small parts still pay. No minimum or per-order fee was found in the app's code.
- F3 (some, S12 S14 S16): slicer cost is called insufficient (filament, sometimes time); pricing is done in spreadsheets or home-made tools.
- F4 (single, S1): OrcaSlicer 2.5.0 (2026-11-07) can export per-plate statistics JSON, including cost, inside the exported 3MF.
- F5 (single, S3): PrusaSlicer 3.0.0-beta1 (2026-12-16) reworks cost/weight fields and estimate panels. The app's parser has not been tried on its output by this research.
- F6 (some, S8 S9): Etsy's regulatory operating fee changed 2026-06-22 (UK 0.32 to 0.48%, France 0.47 to 1.14%, more). The app's Etsy preset is US-style and has no such line.
- F7 (single, S8): Etsy core fees unchanged: $0.20 listing, 6.5% transaction, offsite ads 15% or 12% (policy updated 2026-10-05).
- F8 (some, S6 S7 S10): Etsy's "original design" rule for 3D-printed goods did not change in 12 months; the 2026-08-11 prohibited-items update shows no 3D-printing text.
- F9 (single, S21): US eBay is listed at 13.6% + $0.30/0.40; the app's preset says 13.25% + $0.30. Third-party page; check eBay's own.
- F10 (single, S22): eBay moved EU business sellers to flat category fees from 2026-07-01 (electronics, home goods). US not affected.
- F11 (single, S20): TikTok Shop's official US table still showed 6% on 2026-12-01; the reported 8% is unverified. No TikTok preset in the app.
- F12 (some, S19 S17): filament prices jumped in spring 2026 (basic PLA about $18 to $28/kg in many US shops, as reported second-hand).
- F13 (single, S18): EU sellers shipping in from outside face a EUR 3 per-classification duty on parcels under EUR 150 from 2026-07-01.
- F14 (single, S4): Spoolman added NFC/RFID and OpenPrintTag (Sep-Oct 2026). Leaving tags to Spoolman still holds.
- F15 (single, S11): farm tools are free or cheap (Bambu Farm Manager, Bambuddy, FDM Monster free); costing is not their focus. Printer control stays a poor target.
- F16 (single, S23): Craftybase became Stocksmith on 2026-07-01 with no price change. No pricing tool shutdown was found.

## Candidates

- Minimum order price and a fixed per-order (setup/handling) fee separate from per-unit labour (F2). Not in brief.md "already built"; labour and rush surcharge exist.
- Per-order vs per-plate setup time in the quantity table (F2). Partly: quantity break table and labour exist.
- Read Orca's statistics JSON from a 3MF as a cross-check source (F4). Partly: sliced 3MF and cross-check exist.
- Test fixtures from PrusaSlicer 3.0 beta G-code/3MF (F5). Partly: Prusa parser exists. Also answers Q5 on multi-plate 3MF only indirectly.
- Etsy preset by seller country with regulatory fee, and an "as of" date on fee presets (F6). Partly: presets and custom exist.
- Refresh the eBay preset after checking eBay's page (F9). Exists, possibly stale.
- "Filament price changed: see which catalog products now lose margin" (F12). Not listed in brief.md; catalog and spool inventory exist.
- Optional EU import duty line (F13). Partly: BOM add-ons and shipping can carry it. Low priority.
- Licence fee per print as its own cost line (F3, S12). Partly: BOM add-ons.
- Offline install (S15 asked a rival for it). Not listed in brief.md. Single thread.

## Detail

### Slicers (release lists via gh, 2026-12-23)
- OrcaSlicer: 2.3.2 (03-23), 2.4.0 (06-20), 2.4.2 (07-07), 2.5.0 (11-07), 2.5.4 (12-14). 2.5.0 adds `--export-statistics`: `plate_N.statistics.json` with time, travel, filament use and cost; GUI option under Preferences > Developer. Cost placeholders now work in custom G-code.
- Bambu Studio: 2.5.0 (01-27), 2.6.0 (04-17), 2.8.2 (08-14), 2.9.1 (11-03), 2.9.2.65 (12-08). 2.9.2 adds per-filament print time. No costing feature seen.
- PrusaSlicer: 2.9.5 (05-19) to 2.9.8 (12-10), 3.0.0-beta1 (12-16). 3.0 alphas add a "Cost & Weight" group and a "Bed estimates" panel with per-extruder breakdown.
- Spoolman: 0.24.0 to 0.27.1 (Jul-Oct); 0.27.0 NFC/RFID tags; 0.27.1 OpenPrintTag decode.

### Maker voice (Bambu forum)
- Feature request for built-in cost and selling price (10-06, 17 posts): "Selling price is the part that lives outside the slicer for most people" (https://forum.bambulab.com/t/260689). Replies: spreadsheets suffice (several); licence cost as its own category; one maker built their own calculator and notes that a 30% markup is not a 30% margin.
- Pricing thread (07-02 to 12-22, 18 posts): tally: per-order fee, minimum or setup time raised by 3 posts (12-07, 12-21, 12-22; the last is a one-hour minimum from non-print repair work); failure allowance 3; separate labour from machine wear 3; price by market/value 4; licensed vs original models 2. Four self-built calculators are named. https://forum.bambulab.com/t/256018
- Costing for production parts (11-19, 20+ posts): depreciation lifespan is the sticking point (guesses 4,000 to 25,000 h); one suggests counting a 1 kg spool as 900 g to absorb failures. https://forum.bambulab.com/t/263056
- Spreadsheet proposal (01-01 onward): "Bambu Studio still doesn't provide satisfactory information about printing costs" (https://forum.bambulab.com/t/221025). Multi-plate jobs are logged one row per plate.
- BenchTare (09-15, 33 posts): free, no account, imports sliced .gcode.3mf, files processed in the browser. Asked for: desktop/offline version, local data control, a legal notice. https://forum.bambulab.com/t/259805

### Marketplaces
- Etsy fees (S8, S9): December 2025 added a 1% Instant Transfer fee and sales tax on seller fees in TX and WA. From 07-27 fees are held in pending balance and the reserve minimum was retired (S24).
- Etsy creativity standards (S6, S7): "Last updated on Jun 10, 2025" in both January and December snapshots.
- Etsy prohibited items (S10): 08-11 diff shows a fur ban added and counterfeit text moved out of the section; nothing about 3D printing.
- Amazon Handmade 15% and Shopify plan prices: no confirmed 2026 change (search lead).

### Tool market
- 3D Print Calc: listed 2026-12-19, free single-design PDF quote, $19 one-time paid tier, imports G-code/3MF (S16). A price point for Nick if a paid tier is ever considered.
- Search leads: Shopify app "3D Print Quote Calculator" (launched 2026-05-20, $2.99-29/mo); Calc3DPrint, FilamentQuote (browser, local parsing); SimplyPrint and Bambuddy added print cost statistics.

### Costs and law
- Tariffs: search leads only (IEEPA tariffs voided Feb 2026; new Section 301 rate from July). Not verified.
- Bambu: some printer prices rose after Black Friday 2026; no filament list-price rise found (search lead).
- USPS: Ground Advantage up in Jan 2026, temporary surcharge from April, holiday increase 10-04 to 01-17 (search leads).
- Product safety (search leads): UK ordered an eBay seller to recall 3D-printed articulated dragons (May); a US Etsy seller recalled 3D-printed lit decorations over coin batteries (Feb); Cornwall seized 3D-printed toys (Dec). EU Product Liability Directive 2024/2853 applies to products placed on market after 2026-12-09.

### Against the do-not-build list (Q5)
- Printer control/queues: holds (F15). NFC tags and Spoolman-like features: holds (F14). Resin, QR labels, Etsy CSV import: no new evidence either way in this angle.

## Not reached

- https://all3dp.com/4/thousands-of-unsafe-3d-printed-toys-seized-what-sellers-need-to-know/ (403): dates of toy seizures.
- https://cornishstuff.com/cornwall-council/thousands-of-3d-printed-toys-seized-in-cornwall-what-to-check-before-you-buy/ (403): same.
- https://forum.bambulab.com/t/264614 (not retried): a free reverse-quote tool thread, 2026-12-17.
- eBay, Amazon Handmade, Shopify official fee pages (not opened): verify rates before changing presets.
- Bambu Farm Manager release notes: whether it reports cost.
- MakerWorld changes (commission incentives since March; AI Scanner shutdown) and Commercial License pricing: search leads only.

## Sources

Opened 2026-12-23.
- S1 https://github.com/OrcaSlicer/OrcaSlicer/releases - release notes - 2026
- S2 https://github.com/bambulab/BambuStudio/releases - release notes - 2026
- S3 https://github.com/prusa3d/PrusaSlicer/releases - release notes - 2026
- S4 https://github.com/Donkie/Spoolman/releases - release notes - 2026
- S6 https://web.archive.org/web/20261204165420/https://www.etsy.com/legal/creativity/ - Etsy policy - 2025-06-10
- S7 https://web.archive.org/web/20260105003649/https://www.etsy.com/legal/creativity/ - Etsy policy, earlier copy - 2025-06-10
- S8 https://web.archive.org/web/20261202115752/https://www.etsy.com/legal/fees/ - Etsy fees policy - 2026-10-05
- S9 https://www.feeproofed.com/guides/etsy-fee-increase-history-2018-2026/ - third-party fee history - 2026
- S10 https://web.archive.org/web/20260908083017/https://www.etsy.com/legal/prohibited/ (diffed with 20260706191015) - Etsy policy - 2026-08-11
- S11 printfarmsoftware.com - vendor-published comparison (Filafleet) - 2026-11
- S12 https://forum.bambulab.com/t/260689 - forum thread - 2026-10
- S13 https://forum.bambulab.com/t/256018 - forum thread - 2026-07 to 12
- S14 https://forum.bambulab.com/t/263056 and https://forum.bambulab.com/t/221025 - forum threads - 2026
- S15 https://forum.bambulab.com/t/259805 - forum thread (tool author's own) - 2026-09
- S16 https://makeroo.app/p/3d-print-calc - product listing - 2026-12-19
- S17 https://forum.bambulab.com/t/up-coming-filament-supply-issues/251135 - forum - 2026-04-25
- S18 https://makr3d.app/blog/eu-3-euro-duty-is-a-sku-data-problem-for-3d-print-sellers - vendor blog - 2026
- S19 https://filamentcheatsheet.com/blog/filament-price-surge-2026-tariffs/ - blog citing Yanko Design - 2026-05-14
- S20 https://feefact.com/tiktok-shop-referral-fee/ - third-party fee page - 2026-12
- S21 https://truebin.co/guides/ebay-fees - third-party fee guide - 2026-11-17
- S22 https://beancount.io/blog/2026/07/28/ebay-seller-fee-overhaul-flat-rate-refurbished-guide - blog - 2026-07-28
- S23 https://stocksmith.io/blog/craftybase-is-now-stocksmith - vendor post - 2026
- S24 https://www.alura.io/news/payment-account-fees-stay-pending - third-party news - 2026
