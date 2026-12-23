# small-farm-ops
Model: Claude Sonnet 5.6. Date: 2026-12-23. About 33 pages opened with content, about 27 searches, plus GitHub issue lists by `gh`.
Reddit could not be read (search tool refuses reddit.com), so r/3Dprintingbusiness and r/printfarm are NOT in these counts.
Pages were read through a summarising fetch tool: re-check any quote before publishing it.

## Findings
F1 After pricing, the recurring job is an order list: what was sold, colour, due date, stage, paid or not. People build sheets and tools for it. pattern S8 S12 S13 S14 S15 S16 S19
F2 Running out of a colour mid-order. The ask is shelf grams minus grams claimed by open orders, with low-stock minimums, warned when the order is saved. pattern S2 S9
F3 Spool stock and reorder is kept in home-made sheets or cards (usage by month, kanban, Excel macros with reorder flags). pattern S8 S18 S20 S2
F4 Print records for cost of goods and bookkeeping: owners want a log they can export, and the printer maker's apps give little. pattern (6 posters in one thread, plus 2 elsewhere) S3 S4 S11
F5 Failed and rejected prints: want grams lost and reason logged, and usable count against printed count. Even a 50-60 printer farm says it tracks this badly. pattern S2 S8 S14 S26
F6 Multi-plate quantity progress ("47 of 130, which plate is short") is tracked by hand. some S13 S26
F7 Finished-goods stock: farms print to a shelf, pre-box, and reorder at a minimum, so "what to print" comes from stock. pattern S8 S20 S13
F8 Packing and pick lists are a by-hand step: printed cards with checkboxes, slips, third-party shipping tools. some S13 S20
F9 Profit per printer-hour, by product, is what a larger owner uses to drop products (target $2 an hour). Sellers rarely mention per-product profit over time. single S8
F10 Time TRACKING (timers) drew no requests. What makers want is labour priced apart from machine hours, and setup time per order. pattern S10 S6
F11 Order import: retyping is named mostly by vendors. User-built tools pull own-web-shop orders or take them by hand. Etsy gives a free monthly CSV of order items with SKU. some (user voice weak) S13 S23 S25
F12 Queue and dispatch is the loudest farm request (10+ posters since 2023) and is now served by free vendor and self-hosted tools. pattern S1 S5 S26
F13 Order tracking sits behind paid tiers: one tool's free plan caps at 1 printer, 10 orders and 3 quotes a month, then $12 and $39 a month. single S12
F14 Hand-entered inventory drifts; scanning still needs the person to remember. Fewer manual steps matter more than more fields. some (one is a vendor) S2
F15 Those who quit name per-order labour that never drops, not missing software. some S7 S28
F16 Cloud farm tools' public reviews barely mention orders: 0 of 21 shown on Trustpilot (queue 2, filament 2); 0 of 9 on the US App Store. single each S29 S30
F17 Many hobby builds of this exact tool exist (local, no account), nearly all with 0 to 20 stars: a crowded, weakly adopted space. pattern S13 S14 S15 S16

## Candidates
C1 Order stage and due date on archive entries: due date, "printing/packed/shipped", paid flag, sort by due. partly (status Draft..Paid, customer, filters exist) F1
C2 Reserve filament for accepted-not-printed quotes: shelf minus committed, warn on save, per-material minimum. partly (run-out forecast and shortage warning exist; check whether open orders count) F2 F3
C3 "Printed / failed" log from an order or catalog item: deducts grams, records reason, shows real failure % to feed back into pricing. partly (failure % is a typed number) F5 F4
C4 CSV export of that print log (date, item, grams, hours, result, cost) for bookkeeping. partly (archive CSV exists) F4
C5 Quantity made vs ordered on an order line (good count, remaining). not present F6
C6 Printable pick/packing list from open orders (items, colour, qty, checkbox). partly (printed quote exists) F8
C7 Profit by catalog product over a date range, with profit per print hour. partly (profit per hour per quote, monthly dashboard) F9
C8 Finished-stock count with minimum per catalog product, giving a "print next" list. not present F7
C9 Etsy order-items CSV import (file drop, match SKU to catalog, make archive entries). Revisit last run's "no order sync": OAuth sync stays out, a CSV file does not need it. Verify demand first. F11
C10 Positioning: "orders and stock with no monthly cap, no account". change to the offer F13 F17
C11 Do not build printer control or queues; last run's call holds. F12
C12 Do not build time clocks or timers. F10
C13 Do not build invoices, pick scanners or CRM depth; keep each new step one click from an existing quote. F14 F15 F17

## Detail

### Theme counts (independent people or projects; vendors marked)
| Theme | Count | Who |
|---|---|---|
| Order list / board | 7+ | FarmPrint, 3DMRP, print-farm-os, print-farm-tracker, FoxTrack (vendor), Etsy CSV/tab users, Prusa-blog farm |
| Filament vs orders / running out | 4 | forum owner of eight printers, two tool vendors in same thread, Bambuddy issue 1307 |
| Spool stock sheet / reorder cue | 4 | Prusa-blog farm, Excel builder, farm-tour kanban, forum DWdesigns |
| Export print history | 8 posters | 6 in S3, 1 in S4, 1 in S11 |
| Failed / reject logging | 4+ | Bambuddy 1898, two vendors in S2, Prusa-blog farm (admits gap), 3DMRP and print-farm-os |
| Queue / dispatch | 10+ posters | S1 pages 1-3 |
| Order import / retyping | 1 user-built + vendors | FarmPrint own-shop pull; SimplyPrint, Ask The Nozzle (vendors) |
| Labour vs machine time | 4 posters | S6, S10 |

### Notes by source
- S1/S2 (Bambu forum, 2023-2026): early posts are all queue and fleet control. The 2026 posts turn to shelf filament, cost per finished part, failures and open orders. The owner's words: "how do you know what filament you actually have on the shelf" (July 2026). Two of the three answers come from people who sell inventory tools; weigh them as vendor voice.
- S3: export wanted for record keeping, Airtable health logs, tracking filament for COGS (April 2026), filament diagnosis. S4 (May 2026): a shop moving from six-printer API job records (user, duration, material, result, time) finds no equivalent. A newer Farm Manager topic "Yay! Print history in V3.2.0" (Nov 2026) exists (S5); contents not read, so F4 may be partly fixed for Bambu.
- S8 (farm of about 50-60 printers, larger than our segment): Excel for printer purchase dates, filament by month and season; a weekly stock report sets what to print; $2 per printer-hour and 30% margin floor; success rate only estimated at 90-95%.
- S20 (farm tour, date unknown, transcript-based summary): Shopify, printed slips and labels, popular items pre-boxed, kanban cards with QR for reorder.
- S7 (April 2026, US): about 50 orders, $3,666 revenue against $3,352 expenses, orders by text message; stopped over per-order design labour and about $25 an hour.
- S26: issue 1898 (July 2026) says scrap has to be tracked "separately on paper"; 1897 wants per-file counts for 13 plates x 10 sets. Both closed; this shows demand, and that Bambuddy users (Bambu owners who self-host) may already have it.
- S12: built by a two-person print shop that outgrew spreadsheets; Etsy/Shopify/WooCommerce sync is beta and only on the $39 plan.
- S23: the help page lists order-items, orders, payments and deposits CSVs by month or year, including SKU if added. A search summary said some exports lag two weeks (vendor blog, not opened, unverified).

### Answers to the brief
- Q2: the small farm / side business (2-10 printers, orders arriving) is worst served for free: printer control is free (S5, S26), but orders plus stock plus failures is paid (S12) or a hobby build (S13-S16). Hobby sellers ask mostly for pricing (S10).
- Q4: complaints a local-first app can address: unexportable history (F4), stock not tied to orders (F2), failures unrecorded (F5), monthly caps (F13). It cannot fix automatic deduction from AMS slots, which needs printer access.
- Q5: queue/control "do not build" holds. Order sync by OAuth holds; CSV import is untested and cheap. Spool QR labels: Bambuddy 1267 (+9) and Spoolman have them, asked in the context of AMS assignment, which we cannot do.

## Not reached
- reddit.com (r/3Dprintingbusiness, r/printfarm): refused by the search tool. Wanted theme counts from sellers; this is the biggest gap.
- https://community.etsy.com/t5/All-Things-Finance/Ship-By-Date-report-of-all-orders/td-p/140562106 - login wall; wanted replies.
- https://community.etsy.com/t5/All-About-Shipping/IDEA-Give-us-the-option-for-printing-a-packing-pull-list-when-we/td-p/142198545 - login wall.
- https://www.capterra.com/p/144117/Craftybase/reviews/ and https://www.softwareadvice.com/retail/craftybase-profile/ - 403; wanted maker-inventory complaints.
- https://www.etsy.com/listing/1507905531/... - 403; wanted spreadsheet buyer reviews.
- https://3ddb.gumroad.com/l/fullsuite - empty page.
- Seen as search summaries only, not opened, not used as evidence: Etsy Community packing-slip threads; Etsy spreadsheet-bundle listings (print log, material and client trackers); a Prusa forum filament record thread.
- YouTube comments and most descriptions: not returned by fetch (S31 gave one line only). No AutoFarm3D or Printago user reviews found beyond one 5-star Shopify review.
- Trustpilot SimplyPrint: 21 of 64 reviews visible.

## Sources
(all opened 2026-12-23)
S1 https://forum.bambulab.com/t/we-need-better-tools-for-managing-our-print-farm/10484 - owner thread, pages 1-2 - 2023-2025
S2 https://forum.bambulab.com/t/we-need-better-tools-for-managing-our-print-farm/10484?page=3 - same thread, stock and cost posts - Jul-Oct 2026
S3 https://forum.bambulab.com/t/ability-to-read-log-of-completed-prints/74874 - feature request - 2024-2026
S4 https://forum.bambulab.com/t/is-there-any-logging-of-print-data-available-from-the-farm-manager/252115 - 2026-05
S5 https://forum.bambulab.com/c/bambu-lab-software/bambu-farm-manager/174 - topic list - 2025-2026
S6 https://forum.bambulab.com/t/feature-request-integrated-print-cost-selling-price-calculator/260689 - 2026-10 to 12
S7 https://www.wespiser.com/posts/2026-04-12-3D-Printing-Biz.html - owner postmortem - 2026-04-12
S8 https://blog.prusa3d.com/interview-with-zac-hartley_118000/ - farm owner interview (vendor blog) - date not captured
S9 https://github.com/maziggy/bambuddy/issues/1307 - forecast from queue (title only) - 2026-05-12
S10 https://forum.bambulab.com/t/pricing-a-print-job-how-much-to-charge-for-a-print/256018 - 2026-07 to 12
S11 https://community.prusa3d.com/forum/prusa-connect-prusalink/the-moment-automatic-filament-tracking-and-cost-logging-for-prusalink-printers/ - user-built logger - 2026
S12 https://foxtrack.studio/ - vendor page: origin, pricing - undated
S13 https://github.com/blackburndesigned/farmprint-app - farm owner's own tool, 0 stars - created 2026-11-19
S14 https://github.com/MKloberg/3dmrp - self-hosted, 20 stars - created 2026-05-10
S15 https://github.com/projectbin07-stack/print-farm-os - local-first, 0 stars, simulator-tested - undated
S16 https://github.com/crokatron/print-farm-tracker - request tracker, 0 stars - undated
S18 https://forum.bambulab.com/t/when-excel-meets-filaments/252365 - user-built Excel - 2026-05
S19 https://forum.bambulab.com/t/mod3d-3d-prints-facturator-software-for-stock-and-sales-management/260440 - launch post - 2026
S20 https://pickscribe.com/v/DBqaPpsIBPc - farm tour video summary - undated
S23 https://help.etsy.com/hc/en-us/articles/360000343328 - CSV download help - undated
S25 https://askthenozzle.com/blog/3d-print-farm-order-management-from-web-order-to-shipped-box-without-the-spreadsheets/ - vendor, no author - undated
S26 https://github.com/maziggy/bambuddy/issues/1898 and /1897 - 2026-07-05
S28 https://hn.algolia.com/api/v1/search?query=3d%20printing%20side%20business%20etsy&tags=comment - comment 41017778 - 2024-07
S29 https://www.trustpilot.com/review/simplyprint.io - 2026
S30 https://itunes.apple.com/us/rss/customerreviews/page=1/id=1519749400/sortby=mostrecent/json - 2021-2026
S31 https://www.youtube.com/watch?v=QY7rh27h1OU - garage farm day video, description only
