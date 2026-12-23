# From cost to price (deep-market-price)

Model claude-sonnet-5-6. 2026-12-23. About 27 pages and forum threads opened, about 20 web searches plus forum search queries. Reddit not tried.

## Findings

- F1. Sellers treat cost as a floor, then get to a price by a multiple, an hourly rate or a comparison, and often two of these. Pattern. S1-S5, S7, S8, S10, S12, S13.
- F2. Of 13 price-method threads: 6 use a multiple or markup on cost, 7 an hourly machine rate, 6 check against market or value. They overlap. Pattern. S1-S5, S7-S14.
- F3. Multiples named: material x2 to x4; cost x3 to x4 for retail; (labour+material) x4 retail and x2 wholesale. Pattern. S1, S4, S7, S8.
- F4. Hourly figures are two things: a charge rate ($0.28/min, $1-2.50/h) and a profit target (about $2-3 per print hour). No single rate holds. Pattern. S1-S3, S13-S16.
- F5. Profit per printer hour as a target or check: a 70+ printer farm (at least $2/h, seen $0.50-5), a Prusa forum seller (EUR 2-3), an article's anecdotes (about $3-7), two laser owners on run time. Pattern, small numbers. S9, S10, S14-S16.
- F6. The farm uses it to choose products: an item with no path to the target loses its printer hours to another; minimum 30% gross margin online. Single. S15.
- F7. Compare a laser job's or a print's price with a farm-out or service quote (Xometry, PCBWay). Some. S3, S10.
- F8. Material is priced at today's replacement or retail price, not the price paid, or padded (30% buffer against rises; 1 kg counted as 900 g). Some. S1, S3.
- F9. Handmade sellers who raised prices mostly did so for rising supply or general costs: 7 of about 10 repliers raised, none reported lost sales. Cadence runs from yearly (half the line each year) to once in 8 years. Some. S17.
- F10. Filament prices moved both ways in 2026 (Bambu cut everyday prices in September; round one saw a spring jump). No seller found saying they re-priced saved items because of it. Single (vendor threads). S6.
- F11. No first-person request to re-cost saved products at today's prices, and none against it. A vendor article advises a quarterly cost review; its tool recalculates unit cost on a new purchase price. Single, marketing. S19.
- F12. Drop or re-price by sales and margin: raise what sells well; lower or drop what sells badly. Some. S11, S15.
- F13. Raise prices when busy, or until demand sits just under capacity. Some (laser owners). S8, S11.
- F14. Wholesale is about half of retail (2x vs 4x cost; 50/50 wholesale, 60/40 consignment). Pattern across crafts; no 3D-print voice. S7, S8, S18.
- F15. A small gap between cost and price means a small price change moves profit a lot; if wholesale is possible later, set retail markup high enough now. Some. S8, S11.
- F16. Quantity discounts rest on prep and design time being done once; setup spread over 100 gave $5.44 each vs $18.50 one-off. Some. S8, S13.
- F17. Numbers for breaks are scarce: one suggests 100 items for the price of 90 (10% off). Single. S11.
- F18. A minimum charge or per-order fee recurs ($30 minimum on custom laser work; one-hour minimum; fee plus minimum). Already round one; more support. Pattern. S2, S5, S12, S13.
- F19. Markup and margin get confused; people ask for clear labels. Some, one of the two voices is a tool maker. S5.
- F20. Tools elsewhere: target margin solved after channel fees, price-floor warning, quantity price table (KraftyQuote; per-product per-hour is paid). Found no user reaction to floor warnings or what-if tables. Single. S19, S20.
- F21. Several say a formula only gives a starting point and the market sets the price; spreadsheets are enough for some. Pattern. S4, S5, S7, S11.

## Candidates

- C1. Show what a chosen price earns (profit, margin %, per print hour), by the target-price line. partly. F1, F2, F5, F21.
- C2. Product cards show profit and profit per print hour at the sell price, sortable. missing. F5, F6, F12.
- C3. Re-cost a saved product at today's spool price, old cost beside new. missing. F8, F9, F11.
- C4. Minimum price / per-order fee. missing (round one). F18.
- C5. Quantity and wholesale view on the sheet: profit per break, optional discount %, half-of-retail check. partly (breaks only on quote and share link, price only). F14-F17.
- C6. Label the field as markup, or show both markup and margin. partly (round one). F19.
- C7. Target profit per hour setting with a warning under it. missing. F5, F6.

### Strongest: C1, smallest version

In the target-compare line, when a target price is entered, add profit, margin % of price and profit per print hour at that price, using the fee and VAT math already in `breakEvenPrice`. No new stored field, so no rules change. The demand evidence is indirect (how people decide), not a request for this line.

### Stored fields

- C1, C2, C6: none. C3: none if spools are matched by name, as `spoolIdByName` already does; the old cost is derived from the saved `costPerKg`.
- C4, C7, and a saved discount % in C5: new settings or product field, so `firestore.rules` changes and deploys first.

### Do not build

- AI or market-price suggestions, competitor-listing scraping (F21 is a reason to leave the price to the seller).
- One universal per-gram or per-hour price (F4).
- Demand curves or a price optimiser (F13 is a rule of thumb).
- Automatic re-pricing or pushing prices to marketplaces; silent re-costing of saved products (show old and new, let the seller choose).
- Wholesale order or consignment tracking.
- Fee-change alerts with no data source.

## Detail

### What the code has (paths under `printpricer/`)

- `js/calc.js:142` margin is `afterFailure * marginPct/100`, so a markup.
- `js/calc.js:174-175` profit per print hour and break-even, shown at `:246-247`, `:280`. Both are for the computed price or the whole order.
- `js/calc.js:293` target compare: `delta = target - gross`. It shows the difference only, no profit at the target.
- `js/calc.js:64` `breakEvenPrice` solves fees on the VAT-inclusive total.
- `js/calc.js:192` `quantityBreaks`, fixed 1/5/10/25, returns quantity, unit and total price. Used by `js/archive.js:527` and drawn by `js/share.js:177-181`. The sheet shows only a per-unit row (`js/calc.js:249`).
- `js/products.js:80` `productDisplayPrice`: target price if set, else computed estimate. `renderProducts` (`:87`) shows no profit, margin or per hour, and has no sort.
- `js/products.js:190` onward, `loadProductIntoEstimate`: printer, settings and fees are current, but filament `costPerKg` is the saved one (`:217-222`). Today's spool price is not pulled in.
- `js/products.js:365` `computeProductBreakdown` also uses the saved `costPerKg`; `printProductCatalog` (`:698`) and `exportProductsCsv` (`:781`) carry no profit.
- `js/archive.js:109` `summarizeArchive`: monthly revenue, net, margin, hours; no ranking by product.
- No target-per-hour, minimum-price or discount setting found in `js/state.js`.

### Tallies and notes

- S1 (2025-09, about 14 people): material at current price x2 x2 then adjusted by customer; $2/h plus filament; one stayed a hobby; one charges filament only; one splits machine and labour, adds 5-10% waste and takes a deposit.
- S2 (2026-07, about 17): per-minute and per-hour rates; two say local comparison sets the price; cost-plus then market check; partial last plate priced as a round quantity; marketplace fees make a 50c item a loss unless bundled.
- One quote, on cost as floor: "If that price is below your cost, the job is not worth taking" (S2).
- S8 (2017-09, about 31): cost about $10, wholesale $20, retail $40; others say 3-4x cost; 25% off sales read as a deal.
- S13 (2026-08 to 12): maker's calculator plus manual adjustment, $20 quote fee on large jobs; another uses $1-2.50/h machine, $40/h labour, 10% failure, 30% margin, bulk discount at 10.
- S14 (2019-2022): one seller reports EUR 2-3 per print hour, against EUR 80-90 per machine hour for CNC.
- S16 is an article collecting about 6 people's anecdotes, one of them raising a model from $20 to $30 and still selling.
- S21: one reviewer of 10 read says it helps price jewellery; 2-3 complain about plan paywalls; none praised margin or re-price alerts.

## Not reached

- Reddit (refuses all routes). Etsy seller forum pages on re-pricing after fee changes: none found first-hand for 2026.
- How often 3D print sellers re-price: no count found.
- Woodworking forums; a 3D-print wholesale or consignment voice; reactions to price-floor warnings or what-if tables.
- Search leads seen but not opened, so not used: Craftybase pricing help, Printify on keep or drop by profit per hour, Etsy Community consignment splits.
- `cuttingforbusiness` redirected to a storefront; not fetched.

## Sources

All opened 2026-12-23.

- S1. https://forum.bambulab.com/t/197260 - thread, charge per printer hour - 2025-09-23
- S2. https://forum.bambulab.com/t/256018 - thread, pricing a print job - 2026-07-02
- S3. https://forum.bambulab.com/t/263056 - thread, costing printed parts - 2026-11-19
- S4. https://forum.bambulab.com/t/36732 - thread, how to price a print - 2023-11
- S5. https://forum.bambulab.com/t/260689 - thread, calculator feature request - 2026-10-06
- S6. https://forum.bambulab.com/t/259817 and https://forum.bambulab.com/t/259832 (second read in part) - filament price change threads - 2026-09
- S7. https://community.glowforge.com/t/18717 - thread, how to price projects - 2018
- S8. https://community.glowforge.com/t/11697 - thread, wholesale pricing - 2017-09-21
- S9. https://community.glowforge.com/t/68859 - thread, run time and profit - 2020
- S10. https://community.glowforge.com/t/19534 - thread, mass production viability - 2018
- S11. https://community.glowforge.com/t/39257 - pricing tips post and replies - 2019-05-04
- S12. https://community.glowforge.com/t/40087 - thread, price vs customer expectation - 2019
- S13. https://community.prusa3d.com/forum/english-forum-general-discussion-announcements-and-releases/how-long-does-it-take-you-to-quote-a-custom-print-job/ - thread - 2026-08 to 2026-12
- S14. https://community.prusa3d.com/forum/english-forum-general-discussion-announcements-and-releases/let-s-talk-business/ - thread - 2019 to 2022
- S15. https://blog.prusa3d.com/interview-with-zac-hartley_118000/ - print farm interview (vendor blog, first person) - 2025-07-17
- S16. https://3dprinterly.com/how-to-maximize-profit-per-print-hour-with-3d-prints/ - article of anecdotes - 2024-10-03
- S17. https://community.squareup.com/t5/Artists-Makers/Raising-prices-on-your-handmade-items/td-p/729954 - thread, partly loaded - 2024-05 to 07
- S18. https://www.billiterstudio.com/blog/2023/10/21/questions-and-answers-about-starting-up-a-print-business - paper-print maker's Q&A - 2023-10-21
- S19. https://stocksmith.io/blog/how-to-reprice-when-ingredient-costs-rise - vendor article - undated
- S20. https://kraftyquote.com/ - tool page (marketing) - 2026
- S21. https://apps.shopify.com/stocksmith-inventory-manufacturing/reviews - app reviews, 10 of 31 shown - various
