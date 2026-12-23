# Research: Print Pricer

- Date: 2026-12-23. Product kind: software, apps and online services (a free browser calculator for people who sell 3D prints).
- Run: 45 workers in three rounds (17, 19 and 4 researchers, then 4 checkers and the writer). About 1,500 pages opened before the check, plus review feeds for 46 iOS
  apps, about 110 Play apps and 30 more App Store apps.
- Evidence: 40 notes files in `docs/research/` (named here in backticks), the verdicts in `docs/research/check.md`, and this run's entry in `docs/research/log.md`.
- The last report (2026-11-08) is now `docs/research/previous-report.md`. Older docs that say "section 4" mean its ranked list.

Changed since then:
- All 18 ranked features of that report are built. Half of R5, the material-mismatch check, was skipped, and R11 has no $100 cap on Etsy's ad fee (it only bites above $667).
- Two claims of being alone broke: the run-out forecast and maintenance reminders. A third shrank: PrintFarm Pricer also carries a calculation in a link, but no customer quote.
- Free, no account, in the browser and able to read sliced files is now common. It was the main edge.
- Running the app on real files and matched sums found wrong or misleading numbers: R19 to R24 and R26.
- Counting every plate of a 3MF is now a checked row (R33). An order CSV went from "could come later" to never.

## Summary

1. Build next: make the numbers right (R19 to R24) before adding anything new.
2. The three worst: a raw Bambu Studio file keeps the last file's grams (R19), a five-piece rush order of $31.77 prints as $10.18 (R20), and the eBay and Etsy presets
   are out of date or short (R21).
3. Then a minimum order price (R22), the right word for markup plus what a price really earns (R23), and finishing minutes per piece (R24).
4. Ten more rows follow, R25 to R34 (for R30 to R32 only the fault was reproduced). R35 to R37 were weakened by the check. R38 to R45 were not checked.
5. R22 and R24 each need one new stored field. Nick approved both on 2026-12-23. The rules change is deployed by hand before the app writes them.
6. Never build printer control, a filament database, a live Spoolman link, price advice, a marketplace import, or CRM and MRP parts.
7. No subscription, cap, ads or forced account either: price is the top reason people leave neighbouring apps (theme 1).
8. At least six rivals are free, need no account, run in the browser and read sliced files, so that set is no longer an edge.
9. Still alone among the tools found: free group sharing by join code, a read-only customer quote inside a link, and warnings when a file's own numbers disagree.
10. The strongest rival is 3DCoster and the one to watch is BenchTare. The real competitor is a spreadsheet or a hand formula.
11. Trust: few voices are sellers with 1 to 10 printers, Reddit would not open, and six of the first 16 rows (R20, R25, R28, R30 to R32) rest on a fault seen in the
    app, not on requests.
12. Nothing found supports charging a subscription. A donation link is the most the evidence supports.

## Comparables

Prices and versions as read in December 2026. "None found" means no independent voice turned up, not that users are happy.

| Name | Kind | Price | Status | Does best | Top complaint |
|---|---|---|---|---|---|
| [3DCoster](https://github.com/Waarangel/3dcoster) | direct | free, MIT | v1.9.0 2026-07-03, last push 2026-10-22 | file reading, stock and quotes in one free app | wear counted once per job (1 of [2 open issues](https://github.com/Waarangel/3dcoster/issues?q=is%3Aissue)) |
| [print-price-bench](https://github.com/JarvisAKF/print-price-bench) | direct | free | v1.5.0 2026-12-06 | minimum price, and profit worked back from a price | none found |
| [BenchTare](https://benchtare.com/) | direct | free public beta, no account | live 2026-12-23 | reads `.bgcode` and every plate, logs actual usage | no offline version ([1 person, repeated](https://forum.bambulab.com/t/259805)) |
| [printpaca](https://github.com/SkilledAlpaca/printpaca) | direct | free, self-hosted | v1.2.0 2026-11-05, last push 2026-12-17 | quotes that turn into invoices and payments | none found (0 issues) |
| [3D Print Calc](https://3dprintcalc.app) | direct | free, Studio $19 once | live, no date shown | several designs on one quote | none found |
| [PrintFarm Pricer](https://printfarmpricer.com) | direct | free, Pro $24 once | live, 2026 fee data | regional fee tables, a share link | none found |
| [FoxTrack](https://foxtrack.studio/changelog) | adjacent | free tier, Pro $12 and Farm $39 a month | changelog 2026-12-19 | orders, deposits, stock that follows jobs | none found |
| [PrintMate](https://apps.apple.com/us/app/id6743996044) | adjacent (iOS) | $2.99 a month, $9.99 a year, $29.99 once | v2026.12.01 | backup reminder, deposits, deadlines | wants PayPal invoices (1 of 10 reviews read, all 5 stars) |
| [Bambuddy](https://github.com/maziggy/bambuddy) | substitute | free | v1.4.1 2026-12-23 | actual cost per print, stock forecast | money features asked for and declined (4 or more requests) |
| [Spoolman](https://github.com/Donkie/Spoolman) | substitute for stock | free, MIT | v0.27.1 2026-10-31 | spool weights, export | no OpenPrintTag support yet (+30 on #776) |
| Own or bought spreadsheet ([thread](https://forum.bambulab.com/t/filament-calculator-excel-template-job-calculation/131530), [Etsy](https://www.etsy.com/market/3d_print_price_calculator)) | substitute | free, or $2 to $49 once (median about $8) | in use 2026 | any sum you like | dead download links, print times over 24 h shown as dates |
| Rule of thumb, 2 to 10 times material ([thread](https://forum.bambulab.com/t/how-do-you-price-a-given-print/36732)) | substitute | free | in 6 of 16 threads | needs no tool | answers differ five-fold |
| [OctoFarm](https://github.com/NotExpectedYet/OctoFarm) | dead | free | last push 2023-05 | farm view | maintainer had no time left ([#1389](https://github.com/NotExpectedYet/OctoFarm/issues/1389)), domain lapsed ([#1399](https://github.com/NotExpectedYet/OctoFarm/issues/1399)) |
| [Shapeways](https://3dprintingindustry.com/news/shapeways-bankrupt-5m-rescue-bid-rejected-231387/) | dead (print service with shops) | per print | bankrupt 2024 | printed and sold for designers | [price rises](https://www.shapeways.com/blog/letter-from-the-ceo-changes-to-shapeways-pricing), [shops lost](https://forums.kitmaker.net/t/shapeways-is-dead/41875) |

Outside feedback on the direct rivals is very thin: five other people in the BenchTare thread, three GitHub users on 3DCoster, two SpoolPilot reviews. Also named below:
[SlicerCost](https://slicercost.com), [bare-box](https://github.com/fatgeek/bare-box), [printcalc](https://github.com/Gunderson3d/printcalc),
[printmetric](https://github.com/theo79/printmetric), [Plateprice](https://plateprice.app), [3DQuoteLab](https://3dquotelab.com/), [SpoolPilot](https://spoolpilot.app),
[MakerQ](https://makerq.io/faq), [3D Print Pricing](https://prori.ai/products/3d-print-pricing--1dacd9c7-3cfc-4f8e-aa75-95b42c217ca0),
[SimplyPrint](https://simplyprint.io/pricing.md).

## What customers say

Read this first: counts show what writers said, not how many people feel it. Forums lean to Bambu and Prusa owners, and people who built their own calculator are
over-represented in the 2026 threads. The 1,338 trade-app reviews (340 coded) come from neighbouring trades. Points are paraphrased and linked. The wording is in the
notes files.

1. **Price, subscriptions and caps drive people off.** Price words appear in 49 of 116 low reviews (three stars or fewer) of 8 stock apps and 12 of 62 low reviews of
   calculators. Price is the reason in 19 of 39 reviews where someone cancelled a trade app. One invoicing-app user lost all access on cancelling
   ([2025-07](https://play.google.com/store/apps/details?id=com.joistapp.android.joist)). Reviewers of
   [Spoolstock](https://play.google.com/store/apps/details?id=io.pixelbus.spoolstock) say its limit shows up only after 20 rolls. Small one-time fees are accepted,
   about 10 to 20 dollars or euros; above about $25 is called too dear. `voice-app-reviews`, `deep-pay-leave`
2. **A spreadsheet or a hand formula is the default.** In 16 threads people used a formula in 10, a web calculator in 9 and a spreadsheet in 8 (hand tally, plus or
   minus one). One poster on the Bambu Lab forum: "A spreadsheet with those four cells next to the slicer numbers does the job."
   ([2026-10](https://forum.bambulab.com/t/feature-request-integrated-print-cost-selling-price-calculator/260689)). In another worker's count, 13 of 43 threads mention
   one. `non-buyers-substitutes`, `voice-reddit-pricing`
3. **Filament cost is not a price.** Of 43 threads, 18 name labour, 18 electricity, 16 wear and 16 failures. One poster found that depreciation was the main thing left
   out ([2026-11](https://forum.bambulab.com/t/costing-printed-parts/263056)). `voice-reddit-pricing`
4. **The grams left on a roll are not trusted.** About 15 people on two forums, 2023 to 2026-11, none of whom says they sell. The hard part is keeping the number up to
   date ([2024-08](https://community.prusa3d.com/forum/english-forum-general-discussion-announcements-and-releases/tracking-filament-inventory/)). `inventory-voice`,
   `deep-spool-upkeep`
5. **The market sets the price, not the cost.** Said in 5 of 16 threads. In 6 of 13 threads about price methods people check against the market or the value
   ([2026-12](https://forum.bambulab.com/t/260689)). Nobody asks a tool to fetch prices. `deep-market-price`, `non-buyers-substitutes`
6. **Small orders need a floor.** Seven people use or want one (2014 to 2026), and a minimum or a fixed fee per order comes up in 4 of 16 threads. One suggests timing
   the quoting work first, to see whether a minimum pays ([2026-12](https://community.prusa3d.com/t/73259)). `deep-order-fee`, `non-buyers-substitutes`
7. **Markup gets taken for margin, and fees surprise.** Three separate mix-ups (2016 to 2025), none about a print tool ([one](https://community.shopify.com/t/389525)).
   Three people were caught out by fees, one of them a print seller ([2022](https://forums.overclockers.co.uk/threads/etsy.18954640/)). `r3-repricing-margins`
8. **After the quote comes a list of open orders.** Of 14 order sheets and trackers, 14 have a status, 10 a due date, 10 a customer and 2 a deposit. That shows what
   makers build, not what people use. Two sellers ask, one of them [in 2015](https://hubs.com/talk/t/better-order-management/3625). `deep-order-book`, `gap-order-tools`
9. **Lost data ends trust, but few report it.** Four first-person accounts: three in general tools (a drawing app, a task timer, a word game) and one in a filament
   tracker ([2025-12](https://itunes.apple.com/us/rss/customerreviews/page=1/id=6749328248/sortby=mostrecent/json)). None in 40 App Store reviews of 11 calculators.
   `gap-input-platform`, `first-use-platform`
10. **Keep the sums off the customer's copy (thin).** Two people in one [2024 thread](https://forum.bambulab.com/t/76091) keep time and cost from customers, who argue
    over them or want them explained. One poster wants print time [on the PDF](https://forum.bambulab.com/t/in-slicer-part-quotation/69530). `gap-custom-adjacent`,
    check.md C4

Not heard, or from one person only: a closest-colour match, a tool that fetches prices, automatic follow-up mail, timers. One German reviewer wants a translation.

## What the makers learned

- **It is crowded and quiet.** 97 of 106 App Store apps for print cost or filament have five ratings or fewer, and 81 came out in 2026. 30 of 42
  [GitHub calculators](https://github.com/search?q=3d+print+cost+calculator&type=repositories) have no star. `dead` F1, F2
- **Most makers sold prints, under-priced them, and built the tool for their own shop.** None publishes usage or revenue (`makers` F1, F2). US rating counts for
  calculators run from 1 to 52, against 185 for SimplyPrint ([one lookup](https://itunes.apple.com/lookup?id=6502561182)).
- **They charge for saving and volume, not for the sum.** [FoxTrack](https://foxtrack.studio/) free stops at 1 printer and 10 orders, 3 quotes and 3 invoices a month.
  One iOS calculator sells [saving, once](https://apps.apple.com/us/app/id6502561182?see-all=reviews). Printago
  [dropped billing per printer](https://printago.io/blog/printago-goes-free-forever-opens-api-access-for-developers).
- **Volunteer tools die when the time runs out.** OctoFarm (above), [SpoolManager](https://github.com/OllisGit/OctoPrint-SpoolManager/issues/333) and
  [FilamentManager](https://github.com/malnvenshorn/OctoPrint-FilamentManager/issues/226) for OctoPrint. Keep this app small enough for one person.
- **A platform that closes takes its sellers' data with it** (Shapeways). A backup file the seller keeps matters. `dead`
- **A slicer's own total can be wrong.** Bambu Studio's all-plates total showed 957 g as 1914 g, which staff called fixed in October 2024. The sums per plate were right
  ([thread](https://forum.bambulab.com/t/total-filament-not-calculating-correctly/106051)).
- **File formats keep moving.** [PrusaSlicer 3.0.0-beta1](https://github.com/prusa3d/PrusaSlicer/releases) came out on 2026-12-16 and was not tried here.
  [OrcaSlicer 2.5.0](https://github.com/OrcaSlicer/OrcaSlicer/releases) (2026-11-07) can write JSON per plate.
- **Farms price by the hour.** The owner of a farm with about 50 to 60 printers wants $2 or more profit per print hour plus 30% gross margin
  ([interview](https://blog.prusa3d.com/interview-with-zac-hartley_118000/)). The founder of MakerOS says labour was quoted about 70% too low
  ([article](https://3dprintingindustry.com/news/youre-pricing-wrong-how-to-better-price-your-3d-printing-projects-168312/)).
- **Launches barely move.** The one Show HN found for a pricing calculator got [1 point](https://news.ycombinator.com/item?id=46064652), and about 12 for other
  calculators got mostly 1 to 3. A maker of another free calculator site reports 4,140 search views and 3 clicks in three months
  ([2026-06](https://dev.to/canghun13/i-built-a-free-insurance-calculator-site-to-rank-on-google-heres-what-3-months-of-data-looks-like-2ld)).

## Where this project is already ahead

Only claims that `r3-who-has-it` tested against the rivals above. "Alone" means among the tools found.

Held:
- Free group sharing by join code. Nearest: FoxTrack invites on its paid Farm plan, and print-price-bench shares saved jobs when it runs as a claude.ai artifact.
- A read-only customer quote inside a link. PrintFarm Pricer keeps a calculation in its link; none found sends a customer a quote that way.
- Warnings when a file's own numbers disagree. This is the weakest claim, because it is hard to see from outside.
- The whole set, free and together: fee presets, stock with deduction, quote archive with status, product catalog, group sharing. 3DCoster has the first four.
- With matched inputs the core sums are right (`gap-pricing-math` F18). The faults are in presets, file reading and what gets printed.

No longer alone:
- Run-out forecast: Bambuddy, SpoolPilot, and [Spooly](https://alternativeto.net/software/spooly-filament-manager/about/) by its listing.
- Maintenance reminders: 3DCoster and FoxTrack.
- Free, no account, in the browser, reads sliced files: print-price-bench, 3D Print Calc, BenchTare, 3DCoster, bare-box, SlicerCost.

Behind (the row that would close it, and who has it):
- Every plate (R33) and `.bgcode` (R29): several rivals each. Minimum price (R22): print-price-bench, printmetric, Plateprice.
- Stock back on delete (R25): 3DCoster, FoxTrack, printpaca. Customer copy without grams (R27): 3DCoster, print-price-bench, bare-box, printpaca.
- Weigh a spool (R34): Spoolman, SimplyPrint. Spool export (R42): Spoolman, Bambuddy, FoxTrack. Backup reminder (R38): PrintMate.
- Several items on one quote (R40), due dates (R39) and deposits (R37): see the table. Regional fee tables: PrintFarm Pricer.

## Ranked features

Value: 3 high, 2 medium, 1 low. Size: S a small change, M a medium one. Paths are relative to `printpricer/`. Order and ids are final; R1 to R18 were the last report's.

| Id | Feature | Evidence | Who has it | Here now | Value | Size | Checked |
|---|---|---|---|---|---|---|---|
| R19 | Read Bambu Studio's weight lines in raw `.gcode`, and clear the old rows when a file carries no weight | 7 of 7 real file headers read with no grams; 10 people export plain G-code, 2024 to 2026 ([thread](https://forum.bambulab.com/t/61668)); 8 hit the same lines in other tools, mostly tool authors ([1](https://github.com/Arksine/moonraker/issues/955), [2](https://github.com/xiao-villamor/PrintStash/issues/445)). `r3-real-files` | not compared | partly: `js/parser.js:117`, `js/main.js:81` | 3 | S | confirmed |
| R20 | Printed estimate and quote show the sheet's total, time and grams when a quantity or rush is set | reproduced: $31.77 prints as $10.18. No customer report. check.md A8 | not compared | partly: `js/products.js:416-441`, `js/share.js:195` | 3 | S | confirmed |
| R21 | Correct, dated US fee presets, with Etsy's listing fee charged per item | [eBay](https://www.ebay.com/help/selling/fees-credits-invoices/selling-fees?id=4822) and [Etsy](https://help.etsy.com/hc/en-us/articles/115014483627) fee pages. `gap-fee-presets`, `gap-pricing-math` | PrintFarm Pricer (regional); none of four fee calculators opened dates its rates | partly: `js/state.js:13-21`, `js/calc.js:48` | 3 | S | confirmed |
| R22 | A minimum order price on the sheet and the quote | 7 people, 2014 to 2026: four state one in a price list or offer ([$12](https://coreyxyprinting.pages.dev/pricing.html), [$30](https://www.takt3d.com/faq), [£6.90](https://harktech.co.uk/printing)), three discuss it ([thread](https://hubs.com/talk/t/minimum-part-charge/304)). `deep-order-fee` | print-price-bench, printmetric, Plateprice | missing: `js/calc.js:143-148` | 3 | S | confirmed |
| R23 | Call the markup a markup, and show what a price really earns | 3 people, 2 of them print sellers ([1](https://forums.overclockers.co.uk/threads/etsy.18954640/), [2](https://forum.bambulab.com/t/264614), [3](https://community.shopify.com/t/389525)), plus a reproduced run. `r3-repricing-margins` | SlicerCost shows both; print-price-bench works from price to profit | partly: `js/calc.js:255`, `:285-302` | 3 | S | confirmed |
| R24 | Finishing minutes per piece, beside labour for the whole order | 2 people at most ([one](https://github.com/Waarangel/3dcoster/issues?q=is%3Aissue)), plus reproduced: 25 pieces quoted at $32.72 where cost alone is $66.09. check.md A7 | printmetric, 3DQuoteLab | partly: `js/calc.js:126` | 3 | M | confirmed |
| R25 | Put the grams back when an entry is deleted, and keep drafts out of revenue | nobody asks. Reproduced: 500 g spool, 200 g draft deleted, still 300 g. `deep-order-book`, `gap-order-tools` | 3DCoster, FoxTrack, printpaca | partly: `js/archive.js:109-149`, `:376-382`, `:556-594` | 3 | M | confirmed |
| R26 | Import real Spoolman and SpoolManager exports correctly | reproduced: a spool with 700 g used comes in full. One request for CSV import has [6 reactions](https://github.com/Donkie/Spoolman/issues/705). check.md D2a | Spoolman, Bambuddy and FoxTrack export | partly and wrong: `js/spools.js:93-160`, though the README says it works | 2 | S | confirmed |
| R27 | A customer copy that leaves out printer, grams and print time by default | 2 people in [one 2024 thread](https://forum.bambulab.com/t/76091) keep time and cost from customers (neither names grams), [1 wants print time on the PDF](https://forum.bambulab.com/t/in-slicer-part-quotation/69530), [one vendor guide](https://tools.creative3dp.com/blog/how-to-quote-3d-print-jobs/) says hide. `gap-custom-adjacent`, check.md C4 | 3DCoster, print-price-bench, bare-box, printpaca | missing: `js/share.js:156`, `:188`, `:195` | 2 | S | confirmed |
| R28 | Keep private Notes off the printed catalog, and name a licence fee in the parts hint | nobody complained; reproduced. 3 posters count a licence fee ([1](https://forum.bambulab.com/t/pricing-a-print-job-how-much-to-charge-for-a-print/256018), [2](https://forum.bambulab.com/t/feature-request-integrated-print-cost-selling-price-calculator/260689)). `gap-licences` | licence field: PrintFarm Pricer | partly: `js/products.js:720`, `index.html:229-231` | 2 | S | confirmed |
| R29 | Read `.bgcode` files, time and weight only | 5 people: 1 MK4 owner, 4 tool makers ([1](https://community.prusa3d.com/t/prusa-3d-printing-price-calculator-does-not-calc-bgcode-files), [2](https://github.com/HoffmanEngineering/3d-print-log-ui/issues/13)). The default format on [five Prusa printers](https://github.com/prusa3d/PrusaSlicer/blob/version_2.9.8/resources/profiles/PrusaResearch.ini). `gap-slicer-formats` | Prusa's calculator, BenchTare, bare-box, printcalc | missing: `js/main.js:61-68`, `index.html:107` | 2 | S | confirmed |
| R30 | Warn when someone types a decimal comma | reproduced: `12,5` becomes 125. [Spoolman](https://github.com/Donkie/Spoolman/issues/1046) fixed the same fault. `gap-input-platform` | not compared | missing: `js/utils.js:3-6` and 40 number fields | 2 | S | fault reproduced, demand not checked |
| R31 | Choose a file from the keyboard, and name every field in the spool and printer forms | reproduced. No complaint found. `gap-input-platform`, `first-use-platform` | not compared | missing: `css/styles.css:637`, `js/spools.js:344-405`, `js/printers.js:309` | 2 | S | fault reproduced, demand not checked |
| R32 | A page title, description, canonical link and share tags that say what the page is | seen on the live page. Pages that rank name the calculator in the title ([1](https://www.omnicalculator.com/other/3d-printing), [2](https://3dprintingcostcalculator.com/)). `gap-distribution` | the pages that rank | missing: `index.html:7` | 2 | S | fault reproduced, demand not checked |
| R33 | Count every sliced plate, with a visible line and a tick per plate | [one real two-plate file](https://github.com/gilsheps/Printlog/tree/main/test/unit/fixtures/slice/p1s-studio1-2plates) read as 51.56 g of 91.06 g; about 10 people split one order over plates ([1](https://forum.bambulab.com/t/239021), [2](https://forum.bambulab.com/t/28091)). No seller complaint. `deep-batch-plates` | 3DCoster, printpaca, bare-box, printcalc, BenchTare, print-price-bench | partly, heaviest plate only: `js/parser.js:219-251`, `index.html:922` | 2 | M | confirmed |
| R34 | Weigh a spool to correct what is left, and log every change | about 15 people on two forums, 2023 to 2026-11, none says they sell ([1](https://forum.bambulab.com/t/calculating-the-remains-on-a-spool/123429), [2](https://forum.bambulab.com/t/tare-function-for-filament-manager-needed/255043), [3](https://community.prusa3d.com/forum/english-forum-general-discussion-announcements-and-releases/automatic-filament-weight-record-keeping)). `deep-spool-upkeep` | SimplyPrint, Spoolman, OctoPrint SpoolManager | partly: `js/spools.js:376`, `:488-495`, `js/archive.js:558-579` | 2 | M | confirmed |
| R35 | Print an accepted or paid entry as an invoice or receipt | 6 or more sellers in five Hubs threads (2016 to 2017), 1 Prusa forum user (2023), 1 PrintMate reviewer (2026-11). Thread ids in check.md D7 | printpaca, FoxTrack, MakerQ | partly: the sheet always says "Quote", `js/share.js:187`; number from the save time, `:60` | 2 | S to M | weakened |
| R36 | Saved products follow today's filament price | 1 retired laser hobbyist ([2026-12](https://forum.lightburnsoftware.com/t/194488)); worth $0.52 on a 100 g print. check.md A5 | not compared | partly: `js/products.js:217-222`, `:298-311`, `:365-377` | 1 | S | weakened |
| R37 | Deposit and balance on the quote | 4 people take money up front, none wants it calculated ([1](https://bitbuilt.net/forums/threads/3d-printing-service-commissions-cases-multicolor-prints-custom-graphics-etc.7332/), [2](https://forum.bambulab.com/t/197260)) | PrintMate, FoxTrack, printpaca, 3D Print Pricing | partly, as payment terms text: `index.html:697`, `js/share.js:75`, `:183` | 1 | S | weakened |

From R38 on, value and size are estimates, nobody re-checked the claims, and the rows are not in the backlog.

| Id | Feature | Evidence | Who has it | Here now | Value | Size | Checked |
|---|---|---|---|---|---|---|---|
| R38 | A backup reminder, and asking the browser to keep the data | 4 first-person accounts of loss, 3 of them in general tools ([the filament app](https://itunes.apple.com/us/rss/customerreviews/page=1/id=6749328248/sortby=mostrecent/json)); Safari deletes stored data after [7 days of Safari use without a visit](https://webkit.org/blog/10218/full-third-party-cookie-blocking-and-more/). `gap-input-platform` | PrintMate | partly, backup buttons only: `js/storage.js:169-240`, `index.html:700-716` | 2 | S | not checked |
| R39 | One list of open jobs, oldest first, with a count and a total; perhaps a due date | 14 of 14 order sheets have a status, 10 a due date; 2 sellers ask ([1](https://community.prusa3d.com/t/73259), [2](https://hubs.com/talk/t/better-order-management/3625)). `deep-order-book` | PrintMate, FoxTrack, MakerQ, Bambuddy | partly: `js/archive.js:17`, `:34`, `:231-251` | 2 | S | not checked |
| R40 | Several items on one quote, shipping charged once | 7 people, 4 of them 2016 to 2024 ([1](https://www.hubs.com/talk/t/issues-with-startup-fee-and-multiple-files-in-one-order-thoughts/5877), [2](https://apps.apple.com/es/app/3dcalc/id6752701677)). Sums agree only if each line is rounded first. `r3-multi-item-quotes` | 3D Print Calc, printpaca, SlicerCost, MiniWebtool, BenchTare, 3DCalc+ | missing: `js/share.js:161` | 1 | M | not checked |
| R41 | A "Failed print" button that takes the grams off the spool | thin ([1](https://github.com/maziggy/bambuddy/issues/1898), [2](https://groups.google.com/g/k-12-fablabs/c/LILdEx-zNVA)). `deep-job-log` | Bambuddy, SimplyPrint | missing: `js/archive.js:285-290`, `:563-578` | 1 | S | not checked |
| R42 | Totals by material and colour, a spool CSV out, the quote number in the archive list | Spoolman requests with up to 6 reactions ([list](https://github.com/Donkie/Spoolman/issues), [one](https://github.com/Donkie/Spoolman/issues/882)). `inventory-voice`, `deep-spool-upkeep` | Spoolman, Bambuddy, FoxTrack | partly: one total for all spools `js/spools.js:213`; archive CSV only `js/archive.js:666` | 1 | S | not checked |
| R43 | Estimate against actual hours and grams | nobody asks; [one poster](https://forum.bambulab.com/t/260689) finds typing actuals tedious. `deep-job-log` | BenchTare, Bambuddy | missing | 1 | M | not checked; drop unless someone asks |
| R44 | A worked example, or a "Try an example" button | no measured result anywhere. `first-use-platform` | [3D PrintForce](https://3dprintforce.com/3d-printing-calculator) | missing: `js/onboarding.js` has jump links only | 1 | S | not checked |
| R45 | Read the lines of other slicers (Cura Griffin, Simplify3D, ideaMaker) | two real Cura S5 files gave no time and no filament; [one report](https://github.com/AndreasReitberger/3dPrintCostCalculatorSharp/issues/315) (2026-12-09). Who holds such files is unknown. `gap-slicer-formats` | [Moonraker](https://raw.githubusercontent.com/Arksine/moonraker/master/moonraker/components/file_manager/metadata.py) | partly: `js/parser.js:202-204`, `js/utils.js:66-77` | 1 | S | not checked |

### How to build R19 to R34

No new stored field unless the line says so. Backlog ids in brackets.

- **R19 (B35).** After the `=` patterns, read `; total filament weight [g] : 16.27,12.07`: one row per number, slot from `; filament: 1,4`, material from
  `filament_type` for that slot (blank when the counts differ). Look past today's 16 KB head. Treat 0.00 as no weight and never use the `[cm^3]` line. In
  `js/main.js:76-81` clear rows and time that came from the last file, not typed ones, and say "No filament weight in this file. Type the grams." Files with `=` headers
  must parse as now. Test on real one- and two-filament headers.
- **R20 (B36).** Pass quantity and rush into the `printEstimate` snapshot. On the quote, multiply time and grams by the quantity or label them "per piece". The spec
  sheet has the same fault: a product saved at quantity 5 prints "Estimated price $25.06" and never says it is for five (check.md part E). Name the quantity wherever a
  price stands: product card, catalog, CSV. Say beside shipping and labour that they count once per order. The sheet's own totals must not change.
- **R21 (B37).** `computeFees(price, qty = 1)` with the listing fee times the quantity. eBay becomes 13.6% plus $0.40, or $0.30 at $10 or less, and `breakEvenPrice`
  solves the low fee first. Name the options "Etsy US" and "eBay US (no store)" and add "US rates, checked December 2026". Archived entries keep the fees they were
  saved with. No country tables; the Custom row takes them. Today ten $2.60 keychains on Etsy show $3.08 profit instead of $1.28.
- **R22 (B38, approved by Nick).** A Defaults field "Minimum order, before shipping and tax", blank for off. The top-up is the minimum less the goods, never below zero,
  taken after failure, markup and rush. It gets its own line, hidden at zero, `breakdown.minimum` and a CSV column at the end. Product cards, catalog and spec sheets do
  not get it, and the hint says so. Stored field: `settings.minimumOrder`, rules deployed first.
- **R23 (B39).** Say "Markup on cost" on the sheet, in Defaults, on the spec sheet, in help and on the dashboard tile. First profit row: "Profit $2.94 (11.8% of the
  price)". At a typed price show profit, share of price, profit per print hour and fees; a loss gets a minus and the error colour. No number changes, and `marginPct`,
  `breakdown.margin` and the CSV column keep their names.
- **R24 (B40, approved by Nick).** A second input "Finishing minutes per piece". Labour is (order minutes + piece minutes x quantity) / 60 x rate, and the present field
  is labelled "whole order". The archive keeps the value inside `addons` and loads it back. Blank leaves today's prices alone. Shipping stays once per order. Stored
  field: `product.unitLaborMinutes`, rules deployed first.
- **R25 (B41).** After Delete, a toast says what was taken and offers "Put it back". It never happens silently and never on "Clear archive". Keep the grams really taken
  in `filaments[i].taken`, which needs no rules change; old entries use grams x quantity, capped at `spoolGrams`. On the dashboard, once any entry of the last 12 months
  is accepted, printed or paid, count only those and show the rest as quotes not won yet. Archives with no statuses keep today's sums.
- **R26 (B42).** In `js/spools.js:96-160` accept headers with a trailing `[...]`, plus `spool name`, `color code` and `filament vendor name`. Remaining is full less
  used when only used is given; full is `initial_weight`, else `filament.weight`, else `Total weight [g]`. Never read the empty-spool weight as filament. In these two
  exports the price is per spool, so divide by the full weight. Hand-made files import as today. Swap the test header for two real ones and fix `README.md:181-188`.
- **R27 (B43).** One box beside Payment terms (`index.html:696`): "Show printer, grams and print time to customers", off by default and kept on this device. Leave the
  values out of the quote link too, but keep material and colour names. The same box covers the catalog. Links already sent keep what they carry.
- **R28 (B44).** Drop Notes from the printed catalog, keep them on the spec sheet, and say so in the Notes hint (`index.html:138`). The parts hint adds a licence fee
  and a monthly fee divided by the pieces you expect to sell. Text only.
- **R29 (B45).** About 25 lines: walk the file's blocks, take the printer and print metadata blocks (types 3 and 4), stop at the first G-code block (type 1), turn
  `key=value` into the comment form and hand it to `parseGcode`. Check each size against the file length and show the way round when a file is damaged.
  [Layout](https://github.com/prusa3d/libbgcode/blob/main/doc/specifications.md). Only tested on a file built from that page, so try a real one before release.
  [PrusaSlicer 3.0](https://github.com/prusa3d/PrusaSlicer/issues/16285) may reduce the need.
- **R30 (B46).** Catch a typed comma (`beforeinput`) on number fields and show "Use a point for decimals". Never turn `1,000` into 1.
  [Why number fields do this](https://technology.blog.gov.uk/2020/02/24/why-the-gov-uk-design-system-team-changed-the-input-type-for-numbers/).
- **R31 (B47).** Hide the file input visually instead of with `display: none` (`index.html:100-108`), give it a visible focus style, and put a `for` on each of the 13
  unnamed labels. Dropping and clicking work as before.
- **R32 (B48).** A title with "3D print price calculator" and "Print Pricer", a one-sentence description, the canonical link `https://www.metacrystal.com/printpricer/`,
  and Open Graph title, description and URL. No FAQ markup and no invented ratings.
- **R33 (B49).** `parse3mf` returns `plates[]`. Add up the ticked plates, all ticked at first, merge rows by material and colour, and show a line such as "2 plates
  added: 1 · 51.6 g · 2h 56m, 2 · 39.5 g · 1h 34m". Never use the slicer's own total. The 500 h and 10 kg checks (`js/parser.js:159`) run per plate, and quantity then
  means sets. Also change `index.html:922`, `tests/parser.test.js:143` and the README row.
- **R34 (B50).** "On the scale" and "Empty spool" in the spool form fill Remaining. Each change adds a line to `refillHistory`, and so does each deduction. Keep the
  last 200 lines (the rules allow 1000). No built-in list of empty weights. "n refills" becomes "History" (`js/spools.js:411`), and the "Spool weight" label (`:369`)
  needs a clearer name.

What would bring back the weakened rows:
- **R35:** a current seller who asks, and a check of what an invoice must show in Nick's country.
- **R36:** a print seller who lost money on an old saved price.
- **R37:** someone who wants the deposit calculated, not only written in the terms.

Left out for lack of evidence: reserving grams for accepted quotes, a tax-on-shipping switch, job description text on the quote, design time at its own rate, finished
stock, profit by product, and "this load makes N pieces".

Already built from the last report: R1 B4, R2 B7, R3 B2 and B10, R4 B5, R5 B9 (half), R6 B8, R7 B11, R8 B12, R9 B15, R10 B14, R11 B13, R12 B24, R13 B18, R14 B21, R15
B22, R16 B19, R17 B20, R18 B33.

## Do not build

**Never (checked)**
- Printer control, monitoring or queues. It needs devices and a server, and farms are sent to Printago, 3DPrinterOS and AutoFarm3D
  ([23 people, 7 to 30 or more printers](https://forum.bambulab.com/t/10484)).
- A bundled filament database. The [open one](https://github.com/Donkie/SpoolmanDB) has 10,502 entries and no prices; the
  [other](https://github.com/OpenFilamentCollective/open-filament-database) is kept by SimplyPrint, a rival.
- A live Spoolman link. It has no login and needs CORS set by hand. The best case for it is [117 thumbs-up](https://github.com/OrcaSlicer/OrcaSlicer/issues/2955) in
  OrcaSlicer. The file route is R26.
- An empty-spool weight that fills itself in. 13 of 79 makers list weights 50 g or more apart (eSun 153 to 240 g; check.md D2).
- A wrong-material warning per printer. It needs a stored field for a check the slicer has already made (check.md D3).
- Price advice of the "sell it for $X" kind. 4 or 5 of 17 people compare prices by hand; nobody asks a tool ([thread](https://forum.bambulab.com/t/256018)).
- A marketplace link or order CSV that creates quotes or takes off stock. There is no order id or SKU here and saving a quote already deducts (`js/archive.js:556-594`),
  so grams could go twice. Etsy's file also runs [two weeks late](https://craftybase.com/blog/etsy-order-csv-delays) since 2025-07-14, says a vendor. No print seller
  found asking.
- CRM and MRP (check.md D7). A payment ledger and job stages too, on the notes' word: the check did not open those sources again. [FoxTrack](https://foxtrack.studio/) covers
  them.

**Not now (checked, so no R id)**
- Closest-colour match: needs a colour database first. The one request seen is a colour filter inside Spoolman (#739, +8, closed; check.md D2).
- Printed or QR spool labels: 9 of 57 low Spoolstock reviews complain about scanning, and [Bambuddy users](https://github.com/maziggy/bambuddy/issues/1497) want labels
  to load a printer. Back when a seller asks.
- A general wrong-material warning: in four Bambu threads (19 people at most, check.md D3) they want the slicer or printer to warn, and both now do in part.

**Not checked (on the notes' word; check.md D5 and D8 to D15)**
- Customer upload portal, instant quote and checkout, online approval, card deposits, automatic follow-up mail. All need a server or payments (`gap-custom-adjacent`
  F16).
- Resin mode, slicing in the browser, `.gx`, heatshrink and MeatPack decoders, nesting plates ([format list](https://github.com/Parallel-7/slicer-meta)).
- A phone or desktop app, full translation, an offline layer, a PDF library, timers, a guided tutorial. [One person](https://forum.bambulab.com/t/259805) wants offline.
- Subscription, caps, ads, affiliate links, paywall, forced account. See theme 1.
- Licence database, tracker or compliance checker, safety wizard. A [kept directory](https://sellthatprint.com/) exists;
  [Etsy's rule](https://web.archive.org/web/20261204165420/https://www.etsy.com/legal/creativity/) is worth knowing.
- Live exchange rates or fees, fee tables per category, VAT on fees, a tax engine. Rates move about once a year and the Custom row takes any
  ([Etsy](https://help.etsy.com/hc/en-us/articles/115015628847)).
- Showing failure, markup or a setup fee to the customer; minimums per plate, part or tier; an automatic failure rate; a quiet change of the failure formula (it moves
  the price by 0.25% at 5% failures and 1.4% at 12%). A surcharge per copy made one seller look dear
  ([2017](https://hubs.com/talk/t/pricing-of-orders-with-multiple-copies/9666)).
- A makerspace mode. 31 of 34 published price lists charge per gram and 4 charge for any time ([example](https://chpl.org/services/makerspace/3d-printers/)), and no
  such site was found picking an outside calculator.
- FAQ or app markup, invented ratings, counting on Show HN or Product Hunt. Google
  [ended FAQ results](https://developers.google.com/search/docs/appearance/structured-data/faqpage) on 2026-05-07, and an app result
  [needs a rating](https://developers.google.com/search/docs/appearance/structured-data/software-app).

## Pricing and positioning

What others charge (December 2026):

| How | Examples |
|---|---|
| Once | Etsy sheets $2 to $49 (median about $8), 3D Print Calc $19, PrintFarm Pricer $24, PrintMate $29.99, SpoolPilot $349 |
| Monthly | FoxTrack $12 and $39, [LayerMath](https://layermath.com/pricing) £9, [MakerQuote](https://makerquote.digico.com.mt/pricing) €7.99, [SimplyPrint](https://simplyprint.io/pricing) $5.99 to $299, [Stocksmith](https://stocksmith.io/pricing/) from $20, SpoolPilot $17.99 |

- **What people pay for.** People who stay with a paid trade app name years of records, saved time and documents that look professional (26 voices). Four began to pay
  at a cap or after learning the free version. No voice paid for a cost formula alone. `deep-pay-leave`
- **Why a subscription or a cap would hurt here.** Price is the top reason people leave neighbouring apps (theme 1), at least six rivals are free, and a spreadsheet
  does the sum. No maker of a standalone price calculator was found to publish usage or revenue (`makers` F2).
- **What a donation link brings.** Little. A free pixel-art site, much larger than this app, raised about $532 in a two-week appeal and about $1,500 in all, 10% of its
  goal ([2024-12](https://lospec.com/articles/lospec-fundraiser-results-and-future-development)). No figure for a print calculator was found.
- **What the page should say.** Lead with "3D print price calculator" in the title. Speak to people leaving a spreadsheet or a subscription tracker. Rivals all say
  free, no account and files stay here, so say it, but put group sharing by code and the customer link first.
- **Where people look.** Search first: 25 completions for "3d print cost calculator" against 2 for "gcode cost calculator"
  ([source](https://suggestqueries.google.com/complete/search)). Then [YouTube](https://www.youtube.com/results?search_query=how+to+price+3d+prints) (one video has 2
  million views), Bambu and Prusa threads, and Etsy templates.

For Nick, outside the repo, strongest evidence first:
1. Add `/printpricer/` to the parent site's [sitemap](https://metacrystal.com/sitemap.xml). It lists six pages and not this one. The home page has no link either; the
   [projects page](https://metacrystal.com/projects/) has.
2. Watch the queries in Google Search Console.
3. Answer pricing threads and say who made the tool. [3DWithUs](https://3dwithus.com/forum/topic/21-self-promo-external-links) and
   [Prusa](https://community.prusa3d.com/faq/) allow that. Expect little: in one thread such posts got at most
   [1 like and 3 link clicks](https://forum.bambulab.com/t/260689), in another [92 views and 6 likes](https://forum.bambulab.com/t/263921) (2026-12-06).
4. Listings are weak: [AlternativeTo](https://alternativeto.net/faq/) declines simple online tools, and
   [awesome-3d-printing](https://github.com/ad-si/awesome-3d-printing) wants four months plus 100 stars or press. A visit counter without cookies
   ([GoatCounter](https://www.goatcounter.com/)) is Nick's choice.

## Open questions

The six questions from `docs/research/brief.md`:
1. **What do small sellers still do by hand after the quote?** A list of orders with status, date and paid; the grams left; a floor for small orders. First make the
   quote right (R19 to R24), then R25 and R39. Medium.
2. **Who is worst served?** The maker of one-off custom orders, on two or three threads. Hobby sellers have many calculators and farms have free farm tools. That maker
   needs R22, R24, R27 and R39. Low to medium.
3. **Why do people leave, and what do they pay for?** They leave over price, ads, being locked out, or because a spreadsheet does it. They pay for records and
   documents. Medium for neighbouring apps; no first-person account for a print calculator (`dead` F15).
4. **What can a local-first app fix for stock and small-farm users?** A remaining weight they can trust, a history, and lists that move in and out: R25, R26, R34, R42.
   Medium to high.
5. **Do the last run's "do not build" calls hold?** Yes for an Etsy CSV. QR labels and a general material warning are "not now". Resin was not checked. Multi-plate 3MF
   changed to build (R33); `brief.md` lists it as declined, but `previous-report.md` has no line on it.
6. **What is the position, and is there revenue?** Free, no account and local-first is usual now; the whole set, group sharing and the customer link are rarer. Fairly
   sure. Revenue: a donation link at most. Not very sure.

### Decisions for Nick

1. **Two new optional stored fields: Nick approved both on 2026-12-23.** `settings.minimumOrder` (R22: the least you charge for the goods, before shipping and tax;
   blank is off) and `product.unitLaborMinutes` (R24: minutes of handwork on each piece; blank is 0). Each joins its `keys().hasOnly` list in `firestore.rules` with a
   `strOrNum` line. One rules-only change, deployed once by hand before any client writes them; old documents stay valid.
2. **Should a typed target price reach the quote?** Today $12 typed is still quoted as $7.23 (check.md A8). The field was built only to compare, so this is a choice,
   not a fault. R23 will show what the typed price earns either way.
3. **Check the rest?** About three more Opus workers would cover R38 to R45 and the unchecked "do not build" lines. Suggestion: only when one of them is next in line to
   be built.

## Gaps and limits

- **Would not open.** Reddit by every route, the largest hole: its pricing threads were seen only as quoted elsewhere. Etsy community replies (login), listings and
  legal pages (two read through the Wayback Machine). Capterra, Software Advice, all3dp and Yelp. SimplyPrint's suggestions board. App Store feeds after the first page.
  Several trade forums, Product Hunt and Indie Hackers.
- **Not tried or not found.** G2, Facebook groups, TikTok, templates for Trello, Airtable and Notion, and a direct word from a librarian or lab manager.
- **Not known.** Which slicers buyers of this app use, how many use a phone, how many price by markup or by margin, and what search traffic the live page gets. No test
  in Firefox or Safari was run.
- **Leans on very little.** R24 (two people), R23 (three), R33 (one real two-plate file), R29 (a file built from the published layout), R25 and R28 (nobody asks), R20
  and R30 to R32 (fault only).
- **Dates.** Fee rates were read in December 2026 and only US fees were checked. Failure rates that posters quote are guesses.
- **Links left out.** The five Hubs invoice threads and the four wrong-material threads have no full URL in the notes; check.md D7 and D3 describe them.
