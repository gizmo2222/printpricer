# Customer voice: forums on how sellers price 3D prints (id: voice-reddit-pricing)

Model claude-sonnet-5-6, 2026-12-23. 43 forum threads read in part or full (622 posts, long posts cut short), 58 Hacker News
comments, about 30 pages and API queries besides. Searches: three rounds of Discourse `/search.json` on the Bambu, Prusa,
Creality and Snapmaker forums, HN Algolia, Stack Exchange titles, web search. **Reddit was not reached at all** (see Not
reached), so this is forum voice, not Reddit voice. Speakers are mostly hobbyists who sell now and then, a few small farms, and
tool makers promoting their own tools. Buyers of the kind who use this product, but skewed to people who like slicers and printers.

## Findings

- F1 (pattern) The slicer's filament cost is not a price. What people add: own time, machine wear, electricity, failures,
  purge and supports, fees. Threads touching each, of 43: labour 18, electricity 18, wear 16, failures/waste 16. S1-S8
- F2 (pattern) Own time is called the biggest and most often missed cost, and it is per order or per plate, not per print
  hour. A fixed fee per order plus a minimum price is the advised fix. S2, S4, S6
- F3 (pattern) People do not know what to put in the rate fields: hourly machine rates and printer lifetime guesses differ
  several-fold, and first-time sellers ask where to start. S1, S3, S9, S10
- F4 (pattern) Cost is only the floor; the market sets the price. Makers complain of $5 market items that take 5-6 h to
  print. S2, S11, S12
- F5 (pattern) A spreadsheet is the default tool and the thing new tools are compared with: it can be changed and keeps a
  history. Threads mentioning one: 13 of 43. S4, S5, S13, S14
- F6 (pattern) Supply of free calculators is very high: at least 9 separate maker posts, most from late 2026, several of
  them browser-based, no-upload, with marketplace fees. S1, S4, S16, S17, S18, S19, S20
- F7 (pattern) Filament stock is tracked badly: grams typed by hand, spool price paid vs replacement price, wish for
  automatic deduction from the printer. Threads: 13 of 43. S21, S22, S23
- F8 (some) Projects span several plates, and the last plate of a batch is often partial; setup time then matters. S2, S4, S5
- F9 (some) Custom-order work has a process gap beyond price: many quotes get no reply; people want inquiry rows with
  revision, quantity, due date and status, and a lead time taken from the print queue. S24, S2
- F10 (some) Deposits or part payment and a sample before a bulk run come up for larger jobs. S9, S2
- F11 (some) Licences for downloaded models are a selling worry and sometimes a per-print cost; threads are heated
  (licence words in 47 posts of 7 threads). S4, S25, S26
- F12 (single) Shared stock should show physical grams and grams already promised to open orders. S23
- F13 (some) Trust and no-upload matter to some: they will not put confidential files online. S14, S18
- F14 (single) A Prusa user found the official calculator cannot read .bgcode files. S27
- F15 (code check, not voice) This app keeps only the heaviest plate of a multi-plate sliced 3MF and says nothing
  (`printpricer/js/parser.js` lines 242-251). It reads no .bgcode (no match for "bgcode" under `js/`).

## Candidates

- C1 Price every plate of a sliced 3MF (sum, or pick plates), and say what was counted. partly (parses one plate). F15, F8
- C2 Per-order fixed fee (setup, messages, packing) kept apart from per-unit time, so quantity breaks spread it once; plus a
  minimum order price. partly (labour minutes, rounding and break table exist; no per-order fee or minimum found). F2, F8
- C3 Binary G-code (.bgcode) import, or at least a message saying how to export text G-code. not in project. F14, F15
- C4 Starting values with a range and a one-line reason for labour rate, lifetime hours, wear and failure %. partly
  (depreciation helper exists). F3
- C5 Deposit amount and balance due on the printed quote and in the archive. partly (free-text payment terms only). F10
- C6 Due date and lead time on a quote, from hours of accepted jobs not yet printed. partly (statuses exist; no due date). F9
- C7 "Promised" grams from accepted quotes shown beside spool stock. partly (shortage warning exists; no reservation). F12, F7
- C8 Revise a quote (copy with revision number) and see quotes with no reply. partly (archive, statuses). F9
- C9 Per-model licence fee and licence note. partly (BOM add-on can hold the fee). F11
- C10 Break-down as three readable lines, material / machine / labour, for showing a buyer. exists (costed quote). F4
- Not do: another spool-scanning or printer-sync inventory (F7 is crowded, needs hardware links; already on do-not-build
  list: Spoolman, NFC). Not do: AI or market price suggestion (no data source; F4).
- Positioning: do not compete on "free calculator" alone (F6); the archive, stock and group sync are what is rarer.

## Answers to the brief's questions (from this angle only)

- Q1 Still by hand: choosing a selling price above cost (F4), inquiry and quote tracking (F9), grams on the shelf (F7),
  per-plate and batch arithmetic (F8). Next gap: per-order fee plus minimum, and all plates counted.
- Q2 Worst served: the custom-order maker. Calculators stop at a price; the order flow lives in a spreadsheet (F9). The
  evidence is thin (2-3 threads). Hobby sellers are over-served with calculators (F6).
- Q3 Leaving or not adopting: spreadsheet is enough and editable (F5), upkeep of per-spool prices (F7), not knowing what to
  enter (F3), price of a paid app against a free sheet (S14). Paying: one user said they would buy a desktop app that makes
  invoices (S28, single). No real evidence on abandonment was found; do not rely on this angle for Q3.

## Detail

### Theme tally (keyword match over the 43 threads; a count of mentions, not of complaints)

| Theme | Threads | Posts |
|---|---|---|
| labour / own time | 18 | 38 |
| electricity | 18 | 61 |
| customer / client / quote | 18 | 39 |
| multi-plate / batch / bulk | 18 | 28 |
| marketplace fees / Etsy / eBay / Amazon | 17 | 52 |
| wear / depreciation / machine rate | 16 | 43 |
| failures / waste / purge | 16 | 30 |
| market price / competition | 15 | 27 |
| currency | 14 | 30 |
| spreadsheet / Excel | 13 | 33 |
| stock / inventory | 13 | 23 |
| price per spool or roll | 8 | 16 |
| privacy / offline / no account | 8 | 8 |
| licence / copyright | 7 | 47 |
| deposit / minimum / setup fee | 7 | 10 |
| lead time / queue / due date | 4 | 8 |

The corpus was found partly by searching these subjects, so the counts rank talk inside pricing and selling threads only.

### Short quotes (date is the post month; link is the source)

- S1 2026-11: "Of the three it sounds like the depreciation is the main number I’m missing"
- S2 2026-07: "A cost calculation gives you the floor; the market determines the selling price"
- S2 2026-09: "if the customer is not complaining you are not charging enough"
- S2 2026-12: "it’s mostly per order rather than per print hour" (own time)
- S4 2026-10: "A spreadsheet with those four cells next to the slicer numbers does the job"
- S9 2025-09: "I have never sold anything I printed, so I have no idea"
- S11 2023-11: "it just … doesnt compute for me" (cheap painted prints at markets)
- S14 2019-11: "why people would spend $12 for this instead of using a spread sheet"
- S14: "I don’t want to put confidential data (STL-data) online to calculate the costs"
- S22 2026-10: "reading remaining weight off the printer instead of typing grams in by hand"
- S23 2026-10: "the grams its items need come off the spool as “promised”"
- S24 2026-08: "a fair share of those quotes never get a reply at all"

### Notes by source

- S1 (39 posts): in-house costing; lifetime guesses from 2,000 h to 25,000 h; three lines easier to defend than one blended
  rate; one user charges a flat 1.22 EUR per print hour; benchmark against print services; a maker was asked to add currencies.
- S2 (18 posts): rules of thumb disputed (per minute, $20/h); minimum charge; marketplace fees make very cheap items lose money.
- S4 (17 posts): wish for supports, purge, electricity, wear, licence, failures, labour in the slicer; replies say use a
  spreadsheet; also wish for a print history that knows whether the print finished. Two makers advertise calculators.
- S24 (5 posts): quoting takes about 20 minutes each; asker wants to know how others manage inquiry to order.
- S3, S10: hobbyist cannot tell what labour or post-processing rate to enter; hourly-rate answers vary widely.
- S15 (19 posts): a user's own Excel sheet; others ask for the file; one asks whether slicer or real print time is used.
- S29 (33 posts) and S30 (37 posts): want power and money shown in the slicer; say estimates need not be exact; per-filament
  price and currency confuse.
- S31 (14 posts): most say they earn little; one reports 2-3 EUR per printer hour. The app already shows profit per print hour.
- HN (58 comments, mostly off topic): three relevant, on craft fairs full of near-identical prints (2026-01), everyone selling
  the same model (2023-05) and copied designs (2022-04).

## Not reached

- reddit.com (r/3Dprinting, r/BambuLab, r/prusa3d, r/3dprintingbusiness, r/EtsySellers, r/functionalprint): JSON search
  returns 403; web search refuses the domain. Public archives (Arctic Shift, PullPush) returned 500/503. No further
  workaround was tried. Wanted: the pricing threads that are the bulk of the customer voice.
- community.etsy.com: search returns 410 / not found; two threads tried
  (`/t5/The-Buzz/Need-help-with-pricing/td-p/89474970`, `/t5/Etsy-Success/Please-don-t-sell-yourself-short/m-p/49160877`)
  returned 404. Wanted: seller voice on fees and underpricing.
- community.ultimaker.com: 403 bot challenge. Wanted: pricing threads.
- forum.printables.com: not searched separately.

## Sources

All opened 2026-12-23. B = https://forum.bambulab.com/t, P = https://community.prusa3d.com/t,
C = https://forum.creality.com/t, S = https://forum.snapmaker.com/t. Date = thread start.

- S1 B/costing-printed-parts/263056 - costing thread - 2026-11-19
- S2 B/pricing-a-print-job-how-much-to-charge-for-a-print/256018 - pricing advice - 2026-07-02
- S3 P/labour-cost-query-in-prusa-3d-printing-price-calculator/41946 - rate question - 2021-10-23
- S4 B/260689 (feature request: integrated cost and selling price) - 2026-10-06
- S5 B/221025 (very simple cost assessment, Excel) - 2026-01-01
- S6 C/why-is-the-hourly-machine-cost-not-added-to-the-total-print-cost/51820 - 2026-06-08
- S7 P/general-operating-costs-and-metrics/51756 - 2023-04-01
- S8 https://forum.bambulab.com/t/3375 - slicer cost thread, cited also as S13 and S30 - 2023-01-14
- S9 B/how-much-do-you-charge-per-hour-of-printer-time/197260 - 2025-09-23
- S10 P/newbie-need-help-before-buying-cost-calculator/22472 - 2019-11-18
- S11 B/how-do-you-price-a-given-print/36732 - 2023-11-20
- S12 P/external-printing-services-extortionate-prices/42297 - 2021-11-11
- S13 B/slicer-shows-cost/3375 - public cost-tracking sheet among replies - 2023-01-14
- S14 P/print-cost-calculator/12364 - 57 posts, calculators vs Excel - 2018-07-30
- S15 B/221025 - same thread as S5, replies on actual vs sliced print time - 2026-01-01
- S16 P/free-browser-tool-for-pricing-prints-reads-prusaslicer-g-code-shows-profit-after-ebay-etsy-fees/76988 - 2026-12-17
- S17 S/43827 (Print Cost & Profit desktop app) - 2026-10-28
- S18 P/76508 (free zero-upload browser tools) - 2026-12-08
- S19 S/45117 (U1 print cost planner) - 2026-12-18
- S20 S/43994 (MakerStride Workshop) - 2026-11-02
- S21 B/api-driven-filament-cost/199781 - 2025-10-06
- S22 B/261418 (TinySpools app) - 2026-10-22
- S23 B/we-need-better-tools-for-managing-our-print-farm/10484 - 2023-04-20, "promised grams" post from 2026-10
- S24 P/how-long-does-it-take-you-to-quote-a-custom-print-job/73259 - 2026-08-26
- S25 B/what-are-the-ethics-of-selling-prints-from-makerworld/59563 - 66 posts - 2024-02-19
- S26 B/how-do-you-handle-people-selling-your-prints-online/94133 - 2024-08-19
- S27 P/prusa-3d-printing-price-calculator-does-not-calc-bgcode-files/59711 - 2024-04-05
- S28 P/29594 (mobile cost calculator app) - 2020-07-12
- S29 B/show-power-draw-and-possibility-to-add-power-costs/48585 - 2024-01-10
- S30 B/slicer-shows-cost/3375 - 2023-01-14
- S31 P/lets-talk-business/16461 - 2019-02-19
- S32 https://hn.algolia.com/api - comment search, items 46606794, 36132285, 30994438 - 2022-2026
