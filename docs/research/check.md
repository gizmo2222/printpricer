# Check: the claims under the ranked list and the never-build list

2026-12-23, against this repo at commit `5e68f0a`. Four Opus checkers tried to knock down the claims the report rests on:
they opened the cited pages again, counted independent people instead of pages, and read or ran the app's own code (parts A to D).
Three of the four hit the 80-call budget guard before the end of their list. The session then settled what the repo's code and the
running app could settle by themselves (part E). What neither reached is marked "not checked" and must not be built from.

**Ids.** A1-A8, B1-B9, C1-C9 and D1-D15 in this file are claim ids. They are **not** backlog ids: `docs/BACKLOG.md` has its own
B1-B34. The R ids are the rows of `docs/research.md`.

**Verdicts.** *Confirmed*: build it, in the form written here, which is often smaller than the notes asked for. *Weakened*: true, but
the case is too thin to build on now. *Never*: tested and still wrong for this product. *Not now*: no case today, a named event would
reopen it. *Not checked*: no verdict; the notes say so and nobody tested it.

## Verdict table

| Claim | R | What | Verdict | Value | Size | New stored field | What decided it |
|---|---|---|---|---|---|---|---|
| B2 | R19 | Bambu Studio's `:` weight lines, and rows left over from the last file | confirmed | 3 | S | none | 7 of 7 real raw headers give hours and no grams; the old rows and price stay (reproduced) |
| A8 | R20 | Two faults on printed sheets and quotes | confirmed | 3 | S | none | $31.77 on screen prints as $10.18; a quote for 5 shows one piece's time and grams as the total; part E adds products saved with a quantity |
| A2 | R21 | Fee presets: right rates, listing fee per item, a date line | confirmed | 3 | S | none | eBay low by $0.19 at $25 and $0.98 at $250; Etsy fee on 10 keychains $2.92 against $4.72 |
| A1 | R22 | Minimum order price, on the sheet and the quote only | confirmed | 3 | S | `settings.minimumOrder`, rules first | 7 people use or want one, 1 more asked the slicer for it |
| A3 + A4 | R23 | Honest margin, and what a typed price earns (one row) | confirmed | 3 | S | none | A 30% "margin" is 23.1% of the price; the target row shows "+$0.27" on an Etsy sale that loses $0.15 |
| A7 | R24 | Finishing minutes per piece; shipping stays once per order | confirmed | 3 | M | `product.unitLaborMinutes`, rules first | 25 pieces offered for $32.72 where cost alone is $66.09; few people, reproduced fault |
| C2 | R25 | Grams back when an entry is deleted; drafts are not revenue | confirmed | 3 | M | none | Both reproduced; nobody asks for it |
| D2a | R26 | Read real Spoolman and SpoolManager exports | confirmed | 2 | S | none | Wrong grams, price and no brand, or no import at all; the README says both work |
| C4 | R27 | Customer copy without printer, grams and hours | confirmed | 2 | S | none (kept on the device) | Two people in one 2024 thread; reproduced |
| C9 | R28 | Notes stay off the catalog; the parts hint names a licence fee | confirmed | 2 | S | none | Private notes print on the catalog (reproduced) |
| B3 | R29 | Read `.bgcode`, time and weight only | confirmed | 2 | S | none | Default export of current Prusa printers, refused with no advice; 1 owner and 4 tool makers on record |
| B4 | R30 | A decimal comma typed into a number field | fault confirmed by the session | 2 | S | none | `12,5` becomes `125` with no warning (part E) |
| B6 | R31 | File drop by keyboard; names on 13 form fields | fault confirmed by the session | 2 | S | none | Reproduced in the running app (part E) |
| B7 | R32 | Page title, description, canonical and share tags | fault confirmed by the session | 2 | S | none | Live page has none of them (part E) |
| B1 | R33 | Count every sliced plate of a 3MF | confirmed | 2 | M | none | A real two-plate file shows 51.56 of 91.06 g with no message; no seller complaint found |
| C1 | R34 | Weigh a spool to correct what is left, and log it | confirmed | 2 | M | none | About 15 people on two forums do the subtraction by hand; none says they sell prints |
| D7 | R35 | Print an accepted or paid entry as an invoice or receipt | weakened | 2 | S-M | none | Real but old demand (2016-2017); what each country requires was not checked |
| A5 | R36 | Saved products follow today's filament price | weakened | 1 | S | none | Worth $0.52 on a 100 g print; no print seller asked |
| A6 | R37 | Deposit and balance on the quote | weakened | 1 | S | only as a default | Four people take money up front; none wants it calculated; terms already print as text |
| B5 | R38 | Backup reminder and `navigator.storage.persist()` | not checked (app side read) | 2 | S | none (kept on the device) | Safari's rule and first-person losses rest on the notes |
| C3 | R39 | One list of open jobs, oldest first; a due date | not checked | 2 | S | none for the list | One page opened again; the list carries the value |
| C6 | R40 | Several items on one quote | not checked (sums run, part E) | 1 | M | none | The notes have 7 people and no figure for how often |
| C5 | R41 | A "Failed print" button that takes off the grams | not checked | 1 | S | none if it only deducts | No source opened again |
| C8 | R42 | Totals by material and colour; spool CSV out; quote number in the list | not checked | 1 | S | none | Totals have people behind them; the rest does not yet |
| C7 | R43 | Estimate against actual hours and grams | not checked | 1 | M | not settled | One poster finds typing them in tedious |
| B8 | R44 | A worked example or a "Try an example" button | not checked | 1 | S | none | The notes cite no measured result |
| B9 | R45 | Lines of other slicers (Cura Griffin, Simplify3D, ideaMaker) | not checked | 1 | S | none | Two real Cura S5 files gave no time and no filament; who holds such files is unknown |
| D1 | - | Printer control, monitoring, queues | never | - | L | - | Farm demand, served elsewhere; needs devices and a server |
| D2 | - | Bundled filament database, live Spoolman link, self-filling tare | never | - | L | - | No prices in the data; tares disagree; Spoolman has no login |
| D2 | - | Closest-colour match | not now | 1 | M | - | Needs a colour database first |
| D3 | - | Printed or QR spool labels | not now | 1 | S-M | none | Wanted by scan-first spool apps; no seller found asking |
| D3 | - | "Wrong material on this printer" warning | not now; per printer never | 1 | S | none (per printer: yes) | Slicer and printer already warn in part |
| D4 | - | Price advice ("sell it for $X") | never | - | L | - | People compare by hand; needs a server |
| D6 | - | Marketplace link, order CSV that creates quotes or takes off stock | never | - | L | product field | No order id or SKU in the app; could deduct twice |
| D7 | - | CRM, MRP, ledger, stages | never | - | L | yes | On the notes' word, sources not opened again |
| D5, D8-D15 | - | Customer portal and checkout; resin and other processes; phone app, translation, offline layer; subscription, ads, caps; licence tracker; live rates and tax engine; itemised failure and margin; makerspace mode; promotion tricks | not checked | - | - | - | The budget guard stopped the run; "never" stands on the notes alone (what is left: end of part D) |

The values and sizes of the rows marked "not checked" are the session's estimate from the notes, not a checker's.

## The two rows that need a new stored field

Nick's rule: a change to the data model needs a short design and an approval first. This is the design, and Nick approved it on 2026-12-23.
Both fields are optional, so old documents stay valid. Both go into one rules-only change that is deployed once by hand before any
client writes them, as backlog row B1 did.

- `settings.minimumOrder` (R22): a number as typed, blank = off, the minimum for the goods before shipping and tax. In
  `firestore.rules` it joins the `keys().hasOnly` list of `validSettings` and gets a `strOrNum` line.
- `product.unitLaborMinutes` (R24): a number as typed, blank = 0, minutes of handwork on each piece; `laborMinutes` stays the minutes
  for the whole order. It joins the list of `validProduct` and gets a `strOrNum` line. In the archive it sits inside `addons`, which
  the rules do not look into, so the archive needs no change.

## Part A - price and money

### A1 Minimum order price - confirmed (sheet and quote only) | value 3 | size S | stored field: yes (settings.minimumOrder)
- Held up: re-opened [a one-person Bambu X1 seller](https://coreyxyprinting.pages.dev/pricing.html) ($12 before shipping, 2026), [a UK shop](https://harktech.co.uk/printing) (£6.90 per order, £4.60 per print), [a San Diego print farm](https://www.takt3d.com/faq) ($30 "before shipping and tax", plus $5 setup), [a RepRap seller](https://reprap.org/forum/read.php?94,428620) (one-hour minimum, 2014), [three Hubs sellers](https://hubs.com/talk/t/minimum-part-charge/304) (2014), [a Bambu Studio request](https://forum.bambulab.com/t/260689) that lists "a minimum order charge". Near twins ship it: [printmetric](https://raw.githubusercontent.com/theo79/printmetric/main/README.md) (max of marked-up cost and the minimum), [3DQuoteLab](https://3dquotelab.com/) ("Minimum Order Charge").
- Broke or shrank: the [Italian "15 euro minimum"](https://www.stampa3d-forum.it/forums/topic/10520-costo-orario-stampata/) is a guess by someone who has never sold, so it is out. The two Bambu posts that mention a minimum in December are one tool maker. Makerspaces and the laser shop are not our customers.
- Setup fee or minimum? Asked for about equally often ($10 Snapmaker shop, $15 "average work" on Bambu, $10 and $1 on Hubs, $5 TAKT). The app already has the setup fee: labour minutes and packaging count once per order. Build the minimum only.
- Independent people: 7 who use or want one (4 sellers with a price list or offer, 3 Hubs sellers), 1 who asked the slicer for it.
- Here now: missing, js/calc.js:143-148. The cheapest job in my run (30 g, 1 h, 5 min) quotes at $3.23 of goods and nothing on the sheet can lift it: a typed target price does not reach the quote (see A8).
- Build this: Defaults field "Minimum order, before shipping and tax" (blank = off). In `computeCost` take a `minimumOrder` input: `minAmt = goods > 0 ? max(0, minimum - goods) : 0`, goods = after failure + margin + rush; add it before shipping. Only `sheetInputs()` passes it, so sheet, stamp and the 1/5/10/25 table get it and product cards, catalog value and spec sheets do not; the hint says so. Row "Minimum order" under Rush, hidden at 0; stamp in `breakdown.minimum`, CSV column at the end. Rules: add `minimumOrder` to the settings list and a `strOrNum` line, deployed first.
- Tried on a scratch copy: $12 minimum gives 1 = $12.00, 5 = $12.00, 10 = $12.79, 25 = $28.72 of goods; tax, rush and .99 rounding still add up; an empty sheet stays $0 and can not be stamped.
- Would break: nobody until it is filled in. Then a seller who prices $3 marketplace listings on the same sheet sees $12 there, while the saved product card says $3.

### A2 Fee presets that are right and dated - confirmed (US rates, per-item listing fee, date line) | value 3 | size S | stored field: no
- Held up: official pages re-opened today. [eBay US](https://www.ebay.com/help/selling/fees-credits-invoices/selling-fees?id=4822): 13.6% up to $7,500, $0.40 per order over $10, $0.30 at $10 or less. [Etsy fees](https://help.etsy.com/hc/en-us/articles/115014483627): $0.20 listing, 6.5%, "$0.20 each for the extra quantity you sell". [Etsy payments](https://help.etsy.com/hc/en-us/articles/115015628847): US 3% + $0.25. [Offsite ads](https://help.etsy.com/hc/en-us/articles/360000338367): 15%, or 12% once a shop has made $10,000 in any 365 days; only orders from an ad click within 30 days; cap $100. [Shopify Basic](https://www.shopify.com/pricing) 2.9% + $0.30 and [Amazon](https://sell.amazon.com/pricing) 15% are right.
- Run on the app: eBay is short $0.19 at $25, $0.33 at $65, $0.98 at $250. Etsy, 10 keychains at $2.60: app fee $2.92, real $4.72, so the profit shown is $3.08 instead of $1.28. The custom field is labelled "Listing fee (per item)" (index.html:634) but charges it once for 10 pieces: the app contradicts its own label.
- What each preset must hold: Etsy 0.20 x quantity + 6.5% + 3% + 0.25. Etsy + offsite ads: the same + 15%. eBay 13.6% + 0.40, or + 0.30 when the order is $10.00 or less. Amazon 15% (minimum $0.30; +$0.99 per item on the Individual plan, say it in the label). Shopify 2.9% + 0.30 ("Basic plan").
- Broke or shrank: the $100 ads cap only bites above $667, leave it out. Country rows are right (UK 6.98/4/0.20, DE 6.5/4/0.30, FR 7.64/4/0.30, ES 7.38, IT 7.30, CA 7.0/3/0.25, TR 8.17/6.5/14, all re-opened) but the custom row already takes them: an offer, not this item. Not covered by any preset: eBay and Etsy payments also charge on the buyer's sales tax (about $0.27 more on eBay at $25 and 8%).
- Independent people: official pages settle it; it touches every eBay seller and every Etsy seller with quantity over 1.
- Here now: wrong, js/state.js:13-21, js/calc.js:48; no date or country anywhere.
- Build this: `computeFees(price, qty = 1)` with `listingFee * qty` (pass `qty` at calc.js:165); eBay preset 13.6 with `paymentFlat` 0.40 and `lowFlat` 0.30 up to 10; `breakEvenPrice(cost, qty)` solves with the low flat first, then again with 0.40 when the answer is above 10. Option texts "Etsy US", "eBay US (no store)"; one line under the select: "US rates, checked December 2026." Hint on Etsy: a listing sold as a set counts as one.
- Would break: archived entries keep their stamped fees. eBay and multi-piece Etsy sheets and cards show a little less net from the day it ships: say so in the release note.

### A3 Honest margin - confirmed | value 2 | size S | stored field: no
- Held up: 30 in "Profit margin" gives 23.1% of the price, 11.8% after Etsy fees at $25, 8.6% after eBay (run). Current 3D-print guides and tools call the share of the price "margin" and the percent on cost "markup": [Flashforge](https://www.flashforge.com/blogs/news/how-to-price-3d-prints), [3DQuoteLab](https://3dquotelab.com/), [printmetric](https://raw.githubusercontent.com/theo79/printmetric/main/README.md), a poster in [this Bambu thread](https://forum.bambulab.com/t/256018). [A Shopify seller](https://community.shopify.com/t/389525) set 50% and was surprised by 33.33% (2025).
- Broke or shrank: not everybody in the trade: [Prusa's own article](https://blog.prusa3d.com/how-to-calculate-printing-costs_38650/) calls 30% of the material cost a "margin". No complaint found on a 3D-print tool, so value 2, not 3.
- Independent people: 1 re-opened seller caught by it, 2 more in the notes (app reviews 2016 and 2018, not re-opened).
- Here now: `c.profit` is worked out (calc.js:172) but shown only per hour; label at calc.js:255, index.html:258, :520.
- Build this: label "Markup on cost (30%)" on the sheet, Defaults, spec sheet (products.js:491) and help (index.html:732, :909, :936); first row of `#bd-profit`: "Profit $2.94 (11.8% of the price)", profit / total before tax. Defaults hint: "30% on cost is 23% of the price, before fees." Archive dashboard tile "Margin" (archive.js:201) becomes "Markup". Key `marginPct`, `breakdown.margin` and the CSV column `margin` stay.
- Would break: no number changes. Tests that match "Profit margin" need the new text; people who know the old label find the same number in the same place.

### A4 What a price earns - confirmed, built as one row with A3 | value 3 | size S | stored field: no
- Held up: run on the app's code (cost $6.48 with $4 shipping, app price $7.23, Etsy preset). A target of $7.50 shows "Target $7.50 · +$0.27", and that sale loses $0.15 after fees. The plus is true against the app's own price, but that price itself loses $0.39 on Etsy, so the row reads as good news on a losing sale. The field's hint sends people there for "a marketplace price point" (index.html:141-143).
  [Overclockers, 2022](https://forums.overclockers.co.uk/threads/etsy.18954640/): a 3D-print seller at £45 plus £5 postage kept £32.50, "I wasn't aware of the fee structure". [Bambu forum, 17 Dec 2026](https://forum.bambulab.com/t/264614): a client offers $8 a part for 50, the poster asks if that covers costs.
- Broke or shrank: two sources in the notes are not about print sales: [Shopify 189253](https://community.shopify.com/t/189253) is a dropshipper's report app, [Bambu 151230](https://forum.bambulab.com/t/151230) is about membership tiers. Not enough for a price-first mode; one line is.
- Independent people: 2 print sellers, plus the reproduced run. Touches anyone who types a target price with a marketplace preset on.
- Here now: partly. calc.js:285-302 shows only the gap; profit and profit per hour exist for the app's own price alone (calc.js:172-174). At quantity 5 the target is compared with the whole order ($12 against $11.48) and nothing says so.
- Build this: replace the gap text with "At $12.00: profit $3.93 (32.7% of the price), $3.93 per print hour, fees $1.59". Above quantity 1 say "for the order of 5". A loss gets a minus and the error colour. One helper for this row and A3: profit = price - VAT - computeFees(price) - cost.
- Would break: nothing stored; tests that read the target row's text.

### A5 Saved products and moving costs - weakened | value 1 | size S | stored field: no
- Held up: the half-frozen state is real. A product saved at $7.23 shows $8.06 after labour goes from $20 to $25 an hour and margin from 30 to 40, with filament still at the saved $20/kg. Loaded back with its spool now at $16/kg, the row is linked to that spool and still says $20: $10.18 instead of $9.66.
- Broke or shrank: that is $0.52 on a 100 g print after a 20% price drop. No print seller asked. The one person I could re-open is [a retired laser hobbyist, Dec 2026](https://forum.lightburnsoftware.com/t/194488): "I can tweak it if prices change." The CakeCost reviews did not load: not re-opened.
- Independent people: 1, not a print seller.
- Here now: partly, products.js:217-222 (load keeps the saved $/kg), :298-311 (save), :365-377 (saved $/kg with today's settings).
- Build this, only if Nick wants it: when a loaded row is linked to a spool with another $/kg, show "inventory: $16.00/kg" and a "Use" button. No card line and no automatic re-pricing, which would move catalog prices unseen.
- Would break: spools are matched by name, first match wins (products.js:182-188), so two spools with one name can offer the wrong price.

### A6 Deposit - weakened | value 1 | size S | stored field: yes as a default (settings.depositPct), none if typed per estimate
- Held up: people do take money up front. [bitbuilt seller, 2026](https://bitbuilt.net/forums/threads/3d-printing-service-commissions-cases-multicolor-prints-custom-graphics-etc.7332/): "at least half of the base costs". [Bambu 197260](https://forum.bambulab.com/t/197260): three posters (all of it, a deposit for the filament, half on prototype and half on delivery; Sept 2025 to Dec 2026). [signs101, 2012](https://www.signs101.com/threads/lots-of-fishin-but-no-bites.95041/): two sign shops, 50%.
- Broke or shrank: they state a rule in words; nobody asks a tool for the amount. 3DQuoteLab and printmetric have no such field, and the notes count it on 2 of 14 order sheets.
- Independent people: 4 print people who take money up front, 0 who want it worked out.
- Here now: partly, as free text. Payment terms with the example "50% deposit, balance before shipping" (index.html:697) print on the quote (share.js:75, :183).
- Build this, if ever: a percent beside the payment terms that adds "Deposit due $X, balance $Y" to the quote.
- Would break: the share link drops fields it does not know (share.js:115-143), so link, quote and archive change together.

### A7 Labour is counted once per order - confirmed for labour, shipping stays once | value 3 | size M | stored field: yes (product.unitLaborMinutes, rules first)
- Held up: a one-piece sheet with 5 minutes of labour and $4 shipping prints "25: $1.31 each, $32.72" on the customer's quote. If the minutes are per piece, the seller's cost alone is $66.09 and the app's own price would be $84.72. The notes' $7.48 or $16.14 for 5 units reproduces.
  Two near twins split it: printmetric (setup minutes once, unit minutes times quantity) and 3DQuoteLab (labour per order, post-processing per unit). [3DCoster issue, 2 Oct 2026, open](https://github.com/Waarangel/3dcoster/issues?q=is%3Aissue): wear counted once per job, not per copy. [Bambu 256018, 21 Dec 2026](https://forum.bambulab.com/t/256018): handling time per plate kept separate.
- Broke or shrank: shipping once per order is right. A hint alone is not enough, because the price table prints on every stamped quote (archive.js:527, share.js:177-182). Demand from people is thin, and in [Hubs 9666, 2017](https://hubs.com/talk/t/pricing-of-orders-with-multiple-copies/9666) one of five removed a per-copy surcharge because it looked expensive.
- Independent people: 2 at most (the issue's reporter, and a Bambu poster who makes a tool), plus the reproduced fault. Touches anyone who does handwork on each piece and quotes more than one.
- Here now: missing, calc.js:126; the hint at index.html:200-202 does not say "per order". Lines that mention `laborMinutes`: archive.js:321,337,398,494; calc.js:106,126,206; main.js:453; products.js:237,240,298,369,434,471,473,654,797; state.js:163.
- Build this: a second input "Finishing minutes per piece" beside "Labor minutes" (relabelled "whole order"); labour = (order minutes + piece minutes x quantity) / 60 x rate, so the price table comes right by itself. Stamp it in the archive's `addons`, restore it on load, show both on the spec sheet. First step without a field: the hint "counted once per order, whatever the quantity".
- Would break: a blank field leaves today's prices as they are (prototype run). A product carrying the new field is refused until `firestore.rules` is deployed.

### A8 Own look - confirmed: two faults on printed sheets | value 3 | size S | stored field: no
- Held up, all reproduced in the tests' fake page:
  1. "Print this estimate" drops quantity and rush. A sheet showing $31.77 (5 pieces, rush) prints "Estimated price $10.18" (products.js:416-441).
  2. A quote for 5 pieces says "Print time: 1h 0m · Total filament: 30.0 g". Those are one piece's figures (share.js:195); the order is 5 h and 150 g.
  3. A typed "Target sell price" never reaches the quote: $12 typed, $7.23 quoted. The field is a comparison by design, so this is a question for Nick, not a bug: should a seller be able to quote the price they chose?
  4. A custom "Listing fee (per item)" is counted once per order (in A2).
- Published examples typed into the app, pages re-opened through a page reader:
  [Flashforge](https://www.flashforge.com/blogs/news/how-to-price-3d-prints): job cost $14.98, app $16.08. The page puts its 10% failure allowance on printing only, the app also on labour and packaging. Price at 30%: page $21.40 (share of price), app $20.91 (markup on cost, see A3).
  [dev.to](https://dev.to/o_oliver_3b38e6829628a1e9/how-to-price-a-3d-print-when-one-in-eight-fails-15cj): cost $24.74, price $30.92; app $24.38 and $30.48. The page divides by 0.88, the app multiplies by 1.12. If the percent means "share of prints that fail", dividing is right and the app is 1.4% low at 12%, 0.25% low at 5%.
  [Stacksheriff](https://stacksheriff.com/3d-printing/price-3d-prints/): floor cost $14.29, app $14.18. The gap is the page's own sum: it adds $0.70 for two items it gives as $0.50 and $0.10.
- Sales of $25 plus $5 shipping, before sales tax: Etsy US app $3.30, official $3.30. eBay US app $4.28, official $4.48, the stale rate in A2.
- Broke or shrank: no slip found in the app's own arithmetic; the example gaps are definitions. Left open here and settled in part E: what the spec sheet of a saved product with quantity above 1 shows (products.js:446-694).
- Independent people: none needed. Touches anyone who prints an estimate with rush or several pieces, or quotes several pieces.
- Build this: pass quantity and rush into the `printEstimate` snapshot and print both with the order total; on the quote multiply time and grams by the quantity, or label them "per piece".
- Would break: nothing stored. tests/products.render.test.js:567-600 cover neither quantity nor rush, so add both cases.

## Part B - files, input, page

### B1 Read every sliced plate - confirmed | value 2 | size M | stored field: no
- Held up: I ran a [real two-plate Bambu file](https://github.com/gilsheps/Printlog/tree/main/test/unit/fixtures/slice/p1s-studio1-2plates) through `parse3mf`: the app returns 51.56 g and 2h 56m; the file holds 91.06 g and 4h 29m. No message. Bambu Studio's own source shows why "sum" is safe: a saved project carries no slice data, and only "Export all plate sliced file" writes several sliced plates (`MainFrame.cpp:3304`, `Plater.cpp:25198`), so the seller asked for all of them. Rivals that add plates up: [print-price-bench](https://github.com/JarvisAKF/print-price-bench) and [printcalc](https://github.com/Gunderson3d/printcalc) READMEs, [harktech help](https://harktech.co.uk/help/sliced-3mf-instant-quote) (May 2026); [layerworth](https://layerworth.com/calculator) sells it as a paid feature.
- Broke or shrank: nobody was found complaining that a price tool read one plate (two web searches, four issue searches). Only 1 of 17 real files had two plates. The nearest report is [one user of a print-farm tool](https://github.com/HughKantsime/runsodin/issues/24) ("expose only plate1"). BambuStudio #12827 asks for cost figures, not a plate total. 3dprintcalc.no and .app do not say they add plates.
- Which way fails safer: today's reading undercharges in silence (43% of the filament missing here). A sum shown on the sheet overcharges a one-plate buyer by 77%, and the seller sees both plates named. So sum, do not ask.
- Independent people: about 10 who split one order over plates ([t/239021](https://forum.bambulab.com/t/239021), [t/28091](https://forum.bambulab.com/t/28091), [t/254626](https://forum.bambulab.com/t/254626)), makers more than sellers; 1 in t/239021 keeps "8 or 9 thickness variants" as plates, which is what the ticks are for.
- Here now: missing. `parser.js:231-252` collects every plate and keeps the heaviest; `main.js:86` shows no plate count; the help says so at `index.html:922`.
- Build this: `parse3mf` returns `plates[]`; the sheet gets the sum of the ticked plates (all ticked at first), rows merged by material and colour. A line under the drop zone stays until the next file: "2 plates added: 1 · 51.6 g · 2h 56m, 2 · 39.5 g · 1h 34m", one tick per plate. Ticks are not saved. Quantity then means sets.
- Would break: the test at `tests/parser.test.js:143` and the help line. Run the 500 h and 10 kg checks (`parser.js:159`) per plate, not on the sum. Saved entries do not change.

### B2 Bambu's colon-style weight lines - confirmed, and it hides a worse fault | value 3 | size S | stored field: no
- Held up: I ran 7 real raw Bambu Studio headers (02.08.02.61, 02.09.01.70) through `parseGcode`: all give hours and no filament. The line is `; total filament weight [g] : 16.27,12.07`. Studio's source writes only that form, for every printer (`GCodeProcessor.cpp:744`). OrcaSlicer, Creality, Elegoo, Anycubic and QIDI write the "=" form today; one [QIDI Studio 1.10 header](https://github.com/Arksine/moonraker/issues/955) from 2025 has the colon form.
- Worse than the notes say: a file that gives time but no weight keeps the previous file's filament rows. I dropped a Prusa file (17.94 g), then a real Bambu one (28.34 g): the sheet showed the new time with the old weight and price, and the toast said "Loaded · 1h 39m". Cause: `main.js:81` (time: `main.js:76`). Any file that reads half does this.
- List order: confirmed. `; filament: 1,2` holds 1-based slots, the weights hold used slots only, both in slot order (`GCode.cpp:2678`). A one-colour print from slot 4 has `; filament: 4` and one weight. `[cm^3]` is really mm3 ([#8524](https://github.com/bambulab/BambuStudio/issues/8524)): do not read it.
- Who has these files: in Bambu Studio "Export G-code file" is the normal button when the printer is not a Bambu one (`MainFrame.cpp:2460`); for a Bambu printer it is a menu choice, and the usual export is `.gcode.3mf`, which works. [t/61668](https://forum.bambulab.com/t/61668): 10 people exporting plain G-code (2024 to 2026).
- Independent people: 8 who hit colon-style headers in some tool, among them [an X1C and H2C owner](https://github.com/xiao-villamor/PrintStash/issues/281), [an AMS user](https://github.com/xiao-villamor/PrintStash/issues/445) whose slot 3 was read as slot 1, and [one who got 18.40 of 36.73 g](https://github.com/maziggy/bambuddy/issues/3764). Mostly tool authors and self-hosters, not sellers. The fault itself is reproduced.
- Here now: missing, `parser.js:117-118` (needs "="), and nothing tells the user.
- Build this: (1) after the "=" patterns, read `;\s*total filament weight \[g\]\s*:\s*([\d.,]+)`: one row per number, material `filament_type[slot-1]`; blank names when the counts differ; 0.00 counts as no weight. Widen the head window for the config block: the type line sat at 7 to 12 KB of the 16 KB read, and grows with each filament. (2) `slicerFigures` must add the length list, or the g-per-metre check misfires. (3) In `handleFile` a file without weight clears the rows and says "No filament weight in this file. Type the grams."; the same for time. Tests: real one- and two-filament headers, and a Prusa file followed by a weightless one.
- Would break: nothing stored. Someone who typed grams first and then drops a weightless file loses them, so clear rows only when they came from a file.

### B3 Read .bgcode (time and weight only) - confirmed in a small form | value 2 | size S | stored field: no
- Held up: PrusaSlicer 2.9.8 (stable, December 2026) still turns binary G-code on for MINI, MK4, XL, CORE One and CORE One L ([its profile file](https://github.com/prusa3d/PrusaSlicer/blob/version_2.9.8/resources/profiles/PrusaResearch.ini), `binary_gcode = 1`), so its default export is a file this app refuses. I dropped one: the toast says only "Use a .gcode, .3mf or .stl file".
- [Prusa forum, 2024](https://community.prusa3d.com/t/prusa-3d-printing-price-calculator-does-not-calc-bgcode-files): one MK4 owner says Prusa's calculator "no longer does the price math". Since fixed: [Prusa's calculator](https://blog.prusa3d.com/3d-printing-price-calculator_38905/) now lists ".gcode, .bgcode", so a free rival reads what we refuse.
- Broke or shrank: only one person on record wants this in a price tool. Reading the G-code itself is cut; the numbers sit in the metadata blocks. PrusaSlicer 3.0 (beta, 16 December 2026) picks the format by file extension, and [testers say it falls back to .gcode](https://github.com/prusa3d/PrusaSlicer/issues/16285), so the need may shrink.
- Way round today: Preferences > Other > untick "Use binary G-code when the printer supports it", or File > Convert > "Convert binary G-code to ASCII". The app mentions neither.
- Independent people: 5. The forum owner, plus 4 who raised it in their own or their team's tools ([an uploader for XL owners](https://github.com/HoffmanEngineering/3d-print-log-ui/issues/13), [an estimates tool](https://github.com/pattiko-um/awx-facts-scraper/issues/4), an MK4S spool tracker, a hackspace). Tool makers, not sellers.
- Here now: missing, `main.js:61-68` and the accept list at `index.html:107`.
- Build this: the reader, not a longer refusal; it is about 25 lines and makes the message needless. [Layout](https://github.com/prusa3d/libbgcode/blob/main/doc/specifications.md), little-endian: "GCDE", u32 version, u16 checksum type; then blocks of u16 type, u16 compression, u32 size, u32 compressed size (only when compressed), 2 parameter bytes (6 for a thumbnail, type 5), data, 4-byte CRC when the checksum type is 1. Take types 3 and 4, stop at type 1, turn `key=value` into `; key = value` and pass that to `parseGcode`. Check every size against the file length. For a damaged file, show the way round above.
- Tested: my reader gave the right time and both filaments on a file I built from the specification, not on a real .bgcode (no binary downloads allowed). Try one real file before release.
- Would break: nothing stored. Update the help (`index.html:918`) and README table.

### B4 to B9 - not reached by this checker (B4, B6 and B7 were settled later, see part E; B5, B8 and B9 have no verdict)
- B4 decimal comma: nothing run by me; the notes' Chrome test stands alone. To settle: the rule for `1,000`, what leaving `type="number"` breaks, whether a warning on a typed comma is enough.
- B5 backup reminder: app side read. Backup buttons at `index.html:700-716`, `storage.js:169-240`; the download (`main.js:220-223`) stores no date; no reminder, no `navigator.storage`; a search found no text saying a browser can delete the data. WebKit, MDN and web.dev pages not re-opened. To settle: does `persist()` lift Safari's 7-day limit?
- B6 keyboard and screen reader faults: not reproduced by me.
- B7 title and tags: live page not fetched; www or bare host not settled.
- B8 worked example: the two NN/g articles not re-opened; the notes cite no measured result.
- B9 other slicers: I ran two real Cura files from an UltiMaker S5 ("Griffin" header): no time, no filament. A [rival calculator's change](https://github.com/AndreasReitberger/3dPrintCostCalculatorSharp/issues/315) of 9 December 2026 reads Griffin, Simplify3D, ideaMaker and .bgcode (merge not checked). Who holds such files today: not checked.

## Part C - orders, stock, the customer copy

Code read at 5e68f0a; runs are scratch Node scripts on the app's own modules. "Rules" = `firestore.rules`. Only top-level
keys of a doc are checked there, so a key inside `addons`, `filaments[]` or `refillHistory[]` needs no rules deploy.

### C2 Grams come back on delete, and drafts stop counting as revenue - confirmed | value 3 | size M | stored field: no
- Held up (run): a 100 g x 2 draft takes a 500 g spool to 300 g. Delete the entry: still 300 g. Load it to fix a typo and stamp
  again: 100 g, two entries, revenue counted twice. The dashboard gives an untouched draft full revenue, net and hours.
- Worse than the notes say: Print and Share link exist only on archive rows (`archive.js:288-289`), so a seller has to stamp, and so
  deduct, before a customer can see any quote. No status means "lost", so a dead quote stays in revenue until it is deleted.
- Broke or shrank: "stock follows the status". Stamping is documented as the deduction (`index.html:290`, `:331`, README 137), and people
  who never set a status would see stock stop moving. Members may write only `status` (rules 316-319), so they could not mark an entry as deducted.
- Independent people: 0 ask for it (two searches, 14 order tools: SimplyPrint and SpoolDeck deduct on completion). It is a fault, and
  touches everyone who links a spool and quotes more than they print. One seller (Prusa forum, 2026-08): a fair share of quotes get no reply.
- Here now: deducts at `archive.js:558-579`, undo lasts 8 s (`:582-601`), delete returns nothing (`:376-382`), no status test in `:109-149`.
- Build this: (1) after Delete, if the entry took grams from a spool that still exists, show the undo-style toast "Deleted. 200 g was
  taken from PLA black" with a "Put it back" button (`toastWithUndo` in `ui.js:97` needs a label argument). Ask, never do it silently: a
  printed job really used it. Record grams really taken in `filaments[i].taken` at the stamp, because a short spool is floored at 0; old
  entries use grams x quantity, capped at `spoolGrams`. Not for "Clear archive". (2) Dashboard and the block total: once any entry in
  the 12 months is accepted, printed or paid, count only those and add one line "n quotes not won yet, $X". With no statuses, keep today's sums.
- Would break: revenue drops on the day of the update for anyone who marked only some jobs as won; the extra line has to explain it.
  The run-out forecast (`spools.js:309`) and printer service hours (`printers.js:66`) also count drafts; leave them, or fix them in the same pass.

### C1 Weigh a spool to correct what is left, and log every change - confirmed | value 2 | size M | stored field: no
- Held up: re-opened [Bambu 123429](https://forum.bambulab.com/t/calculating-the-remains-on-a-spool/123429) (three weigh and subtract; "accurate to
  about 5g"), [134917](https://forum.bambulab.com/t/why-dont-you-put-the-weight-of-the-spool-on-each-roll/134917) (six weigh or keep empty weights),
  [255043](https://forum.bambulab.com/t/tare-function-for-filament-manager-needed/255043), [135671](https://forum.bambulab.com/t/feature-request-add-empty-spool-weight/135671),
  [100152](https://forum.bambulab.com/t/manually-enter-non-bambu-filament-remaining-weight/100152) (ask for a field for it),
  [Prusa](https://community.prusa3d.com/forum/english-forum-general-discussion-announcements-and-releases/automatic-filament-weight-record-keeping) (two weigh, one writes the
  weight down). SimplyPrint, Spoolman #571 (5 reactions, shipped) and SpoolManager #202 (5, shipped) all have it.
- Independent people: about 15 on two forums, 2023 to 2026-11. None says they sell prints, so this is hobby voice: value 2, not 3.
- Broke or shrank: a log of deductions rests on one asker plus 7 reactions (Spoolman #751); keep it, because C2 and C5 write to the same log.
  No built-in table of empty weights: they differ by spool type inside one brand (SpoolmanDB), so remember it per spool.
- Here now: partly. "Remaining" can be typed (`spools.js:376`), so people do the subtraction themselves. A correction down is not logged, a
  correction up over 1 g is logged as a refill (`:488-495`), and stamps log nothing (`archive.js:558-579`). No word "weigh" or "tare" in the app.
- Build this: in the spool edit form add "On the scale" and "Empty spool". They fill Remaining, and saving adds `{op:'weigh', grams: change,
  afterGrams, tare, note:'scale 612 g, empty 190 g'}` to `refillHistory`. Prefill Empty from the last weigh line; refuse a reading below it; warn above
  the full weight. A stamp adds `{op:'print', grams: -200, note: job name}` per spool and Undo removes it. Keep the last 200 lines (rules allow 1000).
- Would break: the "n refills" button and "Refill history" title become "History" (`:411`, `:414`). Rename the "Spool weight" label (`:369`), which
  means filament when full: someone holding a scale will type the wrong number there.

### C4 A customer copy without printer, grams and print time - confirmed (smaller) | value 2 | size S | stored field: no
- Held up (run): the printed quote and the share link both carry printer, grams and hours (`share.js:61-65`, shown at `:188-195`). The printed
  catalog shows them too (`products.js:721-724`), and its button calls it "a customer-facing list" (`index.html:381`).
- Held up (people): [Bambu 76091](https://forum.bambulab.com/t/76091), 2024-05. An Etsy custom-order seller wants time and cost off the picture
  that goes to clients: "some clients will argue for x to be cheaper". A second poster, who quotes jobs but says it is no business, "was sick
  of explaining". A [vendor guide](https://tools.creative3dp.com/blog/how-to-quote-3d-print-jobs/) agrees: "Don't itemize your math in the quote."
- Broke or shrank: both people are in one thread, about slicer screenshots, and name time and cost, not grams or printer. The other way, one
  poster ([Bambu 69530](https://forum.bambulab.com/t/in-slicer-part-quotation/69530), 2024-04) wants print time and settings on a PDF, partly for
  their own records. Sign shops split between lump sum and lines ([signs101](https://signs101.com/threads/estimates-invoices.177705)).
- Cut: a text that says what the job is. The job name is already the heading (`share.js:187`), and I found no print seller asking for scope
  text on a quote. The pages behind `gap-custom-adjacent` F5 and F14 were not re-opened.
- Independent people: 2 for hiding, 1 for showing. That four rival tools leave these out is from the notes, not re-opened.
- Here now: missing, no switch anywhere.
- Build this: a box in Settings by Payment terms (`index.html:696`), "Show printer, grams and print time to customers", off by default, kept in
  localStorage on this device (a new `settings` key needs a rules deploy). When off, leave the values out of `quotePayload`, because a link can
  be decoded; keep material and colour names. The "Print time" line (`share.js:195`) needs a guard: without data it prints "0h 0m" (run).
  Use the same box for the catalog.
- Would break: a seller who shows these on purpose loses them until the box is ticked. Links already sent keep what they carry.

### C9 Notes stay off the printed catalog, and the parts hint names a licence fee - confirmed | value 2 | size S | stored field: no
- Held up (run): a note typed in Notes and saved with a product prints under the product name in the catalog (`products.js:720`), on a page with
  the shop name. The code means that page for customers (comment `:708`, hint `index.html:381`). The Notes hint (`:138`) does not warn.
- Not a leak: the quote and the share link leave the note out (run). The spec sheet prints it (`products.js:648`), but that is the workshop
  sheet and shows cost and margin as well.
- People: nobody complained. It can touch anyone who saves a product with a private note and hands the catalog over.
- Licence fee: three posters count it as a cost: [Bambu 256018](https://forum.bambulab.com/t/pricing-a-print-job-how-much-to-charge-for-a-print/256018)
  posts 3 and 15, [260689](https://forum.bambulab.com/t/feature-request-integrated-print-cost-selling-price-calculator/260689) post 2. None says they sell.
  [Printie](https://printie.com/blog/2025-12-04-commercial-license-101-3d-print-sellers): $40 a month over about 80 pieces is $0.50 each.
- Broke or shrank: no licence field; a parts line does it today (`calc.js:133`). The licence note in Notes is cut: nobody asked for it.
- Build this: drop notes from `printProductCatalog`, keep them on the spec sheet, and say so in the Notes hint. In the parts block
  (`index.html:229-231`) add "licence fee" to the examples and "monthly fee / pieces you expect to sell" to the hint. Text only.
- Would break: a seller who uses Notes as the catalog's description loses that text on paper. If that weighs more, warn in the hint instead.

### Not settled: C3, C5, C6, C7, C8 (stopped by the budget guard at 80 tool calls) - the sums for C6 are in part E
No verdict on these. The leans are for whoever finishes the check; do not build from them.
- **C3 due date, open jobs.** Re-opened: [Prusa 73259](https://community.prusa3d.com/t/73259) (a 2026-08 seller asks how others run quotes and orders),
  [Hubs 3625](https://hubs.com/talk/t/better-order-management/3625) (2015: one seller wants deadlines on a sortable list, one wants the accepted date),
  Bambu 260689 (none of 12 posters mentions a due date). Partly here: one status at a time (`archive.js:34`) and oldest first, but the bar is
  hidden below 10 entries (`:17`, `:231-251`). Lean: the list carries the value and needs no field ("Open" = Accepted + Printed, count and
  total). A date could sit in `addons.dueDate` without a rules deploy, but nothing updates an entry in place and members may write only `status`.
  Left: bambuddy #3847 and #3655, the order repos.
- **C5 failed print.** No source re-opened. From the code: a row action can ask for grams, take them off the spool and add an `op:'fail'` line to
  `refillHistory`; members may write spools. A `fails` count in `addons` works only for the owner or a local user. Left: all sources.
- **C6 several items on one quote.** The sums were NOT run. From the code: `goods` (`share.js:66`) holds rounding done with that entry's own
  shipping, so a combined total will not come out round. Only Bambu 260689 re-opened. Lean: low priority. Left: the run, the other six people.
- **C7 estimate against actual.** No source of its own re-opened. In Bambu 260689 one poster wants time and grams logged automatically and finds
  typing them over tedious, which speaks against a form. Lean: drop unless a voice turns up. Left: benchtare, Bambu 259805.
- **C8 small list jobs.** Re-opened: Spoolman #688 (6 reactions, totals per filament for reordering), #1320 (2026-11, three supporters, thresholds
  per filament: "A low spool does not always mean I need to reorder"), #207 (owns 5-10 of a kind, does not enter them), #705 (asks for import).
  Lean: totals by material and colour have people behind them; a threshold per spool does not. No real person confirmed yet for export,
  duplicate, quote number or age. A colour name or threshold on a spool is a new top-level key, so rules first. Left: Spoolman #566, #212, #572,
  filaman #275, bambuddy #3284 and #1497, signs101 95041.

### Wrong or loose in the notes
- Notes print in the catalog at `products.js:720`, not `:721`. `summarizeArchive` is `archive.js:109-149`.
- "A new field on an archive entry needs a rules change" is true only for top-level keys, not for keys inside `addons` or `filaments[]`.
- `direct-seller-a` F9 (hide totals) is marked single; the thread has two such people. Spoolman #705 asks for CSV import, not export.
- `gap-licences` F11: the PrintFarm Pricer field exists; its hint text and its place after the failure load were not visible on the page.

## Part D - the never-build list

Checked 2026-12-23 at HEAD 5e68f0a. "Never" = wrong for this product. "Not now" = a named event would reopen it.
"Wrong" = something in the cluster should be built. People are counted, not pages. Vendor pages count as weak.

### D1 Printer side - never
- **Carries it.** https://forum.bambulab.com/t/10484 (23 people, 2023 to 2026) is the demand for queues, from people running about 7 to 30+ printers, and
  they are sent to Printago, 3DPrinterOS and AutoFarm3D. OctoFarm has looked for a maintainer since 2023-04. Scanning is a support burden: barcode and NFC
  failures drive most of the 1 and 2 star Spoolstock reviews I read. Smart plugs: a 40% power error at 150 W and $0.17/kWh is 1 cent an hour (my arithmetic).
- **Best case against.** Live filament deduction is widely wanted (Spoolman #217 Bambu link +21, BambuStudio #2386 +71), but from the slicer or printer vendor.
- **Would change it.** Nothing short of a server and device connections. Not re-opened: the SimplyPrint farm survey, the BarcodeDetector page, smart-plug threads.

### D2 Filament data - never (bundle, live link, self-filling tare), and wrong on one part: the file route is broken
- **Carries it.** Costing needs a price, and neither open database has one: SpoolmanDB (10,502 entries, 92 makers) has no price
  key, and a variant record in the Open Filament Database holds sizes, barcodes and shop links only. That second one is now kept by SimplyPrint, a
  rival vendor. Two of 39 Spoolstock reviewers left 1 star because the built-in list lacks most of their filaments.
  Tare: 13 of 79 makers list values 50 g or more apart (eSun 153 to 240 g), so an automatic tare is a guess shown as a fact.
  Live Spoolman link: Spoolman has no login, the user must open CORS by hand, and Chrome 142 adds a permission prompt.
- **Best case against.** The wish for a link is real: Orca #2955 has 117 thumbs-up, and two OctoPrint plugins (cost, job history) were
  asked three times to read a spool list (+6, +2, +8). Those sit beside the printer, where the grams are used up. I found nobody asking a stand-alone calculator.
- **What is wrong.** README.md:181-188 and `spools.js:93-105` say Spoolman and SpoolManager exports are understood. Both fail. See D2a.
- **Would change it.** A price field in either database, or three or more users asking for one of these by name.
- Closest-colour matching: not now. It needs a colour database first, and the one request seen is a colour filter inside Spoolman (#739, +8, closed).

### D2a Read real Spoolman and SpoolManager exports - confirmed (value 2, size S, no stored field)
- **Reproduced in the app.** Header row built from Spoolman 0.27.1's own export code: a 1000 g spool with 700 g used comes in as 1000 g left
  (should be 300); a 250 g spool priced 10 comes in at 10/kg (should be 40/kg); a price set on the spool itself becomes 25/kg
  without a word; the brand is lost. SpoolManager's real header row (`Spool Name`, `Color Code [hex]`, `Used weight [g]`) stops with "No name
  column found". The test at `tests/spools.import.test.js:44-55` pins a header row that neither tool writes. Header rows were taken from
  each tool's export code, not from a running copy. Spoolman's export is an API address; I found no button for it in its screens.
- **Who it touches.** Anyone who moves a spool list in once. People do ask to move lists (Spoolman #566, #212, #705: +4, +4, +6; one has 100+
  spools in SpoolManager and dreads retyping them). No count exists of how many of them would come here.
- **Smallest version.** `spools.js:96-160`: drop a trailing `[...]` in `headerKey`; add `spool name`, `color code`, `filament vendor name`. When
  a used-weight column is there and no remaining column, remaining = full - used. Full = `initial_weight`, else `filament.weight`, else
  `Total weight [g]`; never `spool_weight` / `Spool weight [g]`, which are the empty spool. For these two header rows only, price is per
  spool (`price`, else `filament.price`, else `Cost`), so divide by full x 1000. Swap the invented test header for the two real ones; fix the README.
- **Must not change.** Hand-made files with plain `price`, `weight` or `net weight` import exactly as today.

### D3 Printed or QR spool labels - not now (value 1, size S to M, no stored field)
- **Carries it.** Spools have locations now, so the old "revisit then" condition is met, but the demand that turned up belongs to scan-first
  spool managers: 3 to 4 of 39 Spoolstock reviews praise printed QR labels; Bambuddy #1267 (+9) wants a label to load a spool into the AMS;
  Spoolman #68, #80 and #685 (+7, +5, +8) are closed. Two searches found no seller asking a pricing tool for labels. Here a scanned code
  opens an empty app unless the phone is signed in to the same group, because the data sits in the desktop's browser.
- **Best case against.** A text-only label (name, material, colour, brand, location) is a cheap print popup like the three sheets that exist.
- **Would change it.** Weigh-the-spool ships and gets used on phones, or two users ask.

### D3 "Wrong material on this printer" warning - not now; per printer never (value 1)
- **Carries it.** Missing in the code: the file's type goes into the row's name (`parser.js:114-131`) and is overwritten when a spool is picked
  (`filaments.js:192-212`). But the four Bambu threads (19 people at most) all want the slicer or the printer to warn, and both now
  do in part: Prusa printers show a wrong-filament screen, Bambu Studio warns on "Print Plate". Here the harm is a wrong cost per
  kg, not a ruined print, and the picker already shows each spool's material. Per printer it needs a new stored printer field for a check
  the slicer has made already.
- **Best case against.** A soft line in the picker ("file says PETG, this spool is PLA") needs no field and would catch a wrong deduction.
- **Would change it.** A report of a quote or a deduction that went wrong because of the material.

### D4 Price advice - never
- **Carries it.** In https://forum.bambulab.com/t/256018 (17 people) four or five say to compare your cost with the market by hand; nobody asks a tool to
  fetch prices. In /t/260689 (12 people, 23 likes) the wish is cost plus a suggested price in the slicer, not AI. Reading competitors'
  listings and a pricing API both need a server, and the app has none.
- **Best case against.** The comparison itself is common, so a field to note a market price by hand is a separate, fair question.
- **Would change it.** Nothing likely. It would need a paid model and a server, and the app has neither.

### D6 Marketplace link, order CSV* - never as an import that creates quotes or takes off stock
- **Carries it.** The app has no SKU, listing or order number anywhere (grep of `printpricer/js`), and stamping a quote already deducts grams
  (`archive.js:556-594`), so an import could only match by title and could deduct twice. Craftybase (a vendor)
  says Etsy's Orders file has left out the last two weeks since 2025-07-14, for good; Etsy's help page lists the files and mentions no delay. One search
  found no hobby seller asking on a forum.
  The one 3D-print importer found (TheKingCS/MIA) is a 0-star tool written for one shop; it queues prints and does not price.
- **Best case against.** The notes name vendors that build it (FoxTrack, SpoolPilot) and say hand copying gets abandoned; not re-opened. Nor did I
  re-check the older calls that OAuth sync needs a server-side secret and that tax reports differ per country.
- **Would change it.** A stored SKU on products that sellers use, plus three sellers who ask. Then read order ITEMS, show a list, write nothing by itself.

### D7 Back office - never for CRM and MRP; for invoices* "never" is too strong: not now
- **Counter-evidence the notes missed.** The old 3D Hubs operator forum (one-person print shops). In five threads I opened (hubs.com/talk/t/ 5454, 7699, 9767, 9808,
  11830; 2016-2017) at least six different sellers ask how to give an invoice; several say a customer asked for one. One: customers are "perfectly happy
  with non-VAT invoices". About seven more show in that forum's search list (2014-2019, not opened). Newer: one Prusa forum user (2023, two posts), one PrintMate
  reviewer (2026-11). Part of the Hubs talk is about a badge on that platform, and nearly all of it is old.
- **What still carries "not now".** PayPal invoices and templates are free, and countries set their own rules. Full invoicing (credit notes, reminders, part
  payments) stays never.
- **In the code (read, not run).** The sheet always says "Quote" with a valid-until date, even for a paid entry (`share.js:187`; `quotePayload` carries no status).
  Its number is the last six digits of the save time (`share.js:60`), so it can repeat.
- **Smallest version, weakened (value 2, size S to M, no stored field).** Let an accepted or paid entry print as "Invoice" or "Receipt": other heading, no
  valid-until line, a number that cannot repeat. First check what a non-VAT invoice must carry in the US, UK and Germany, and find newer voices.
- **The rest.** Win rate: there is no "declined" status (`archive.js:21`), so it cannot be computed. Consignment: one search found no 3D-print thread, and the Custom fee
  preset already takes a 40% cut. Stages, payment ledger, reservations, promised dates: the notes say never; I did not re-open their sources.

### Not checked: the budget guard stopped this run at 80 tool calls
The notes' "never" stands on these, untested. Do not read it as confirmed.
- **D8 resin mode*** and the decoders: open the repos Gunderson3d/printcalc, RPHobbyist/PolymagicPrice, jkga/3dpcalc and the bgcode spec; look for resin sellers asking.
- **D9 full translation***: one German Spoolstock reviewer (2026-04) wants full German. Open Bitrute/print-calculator issue 4; for offline, forum.bambulab.com/t/259805.
- **D5** customer side: plateprice.app, forum.prusa3d.com/t/73259, forum.bambulab.com/t/197260 and /t/76091.
- **D10** business model, **D11** licences, **D12** rates, **D13** wording and formula, **D14** makerspaces, **D15** promotion: start from deep-pay-leave, gap-licences,
  gap-fee-presets, deep-order-fee with deep-job-log, gap-makerspaces, gap-distribution. For D13, one seller in /t/256018 always charges a minimum.

### Facts in the notes that are wrong or loose
- README.md and the code say Spoolman and SpoolManager exports are understood. They are not (D2a). `filament.name` is Spoolman's naming, not SpoolManager's.
- GitHub counts mix thumbs-up with all reactions: Spoolman #217 is 21 of 31, Orca #2955 is 117 (notes 141), BambuStudio #2386 is 71 (notes 94), #1186 is 0 of 29.
- Spoolman #572 is about a "Total Available" figure, not CSV in and out.
- https://forum.bambulab.com/t/260440 is a maker's Kickstarter advert, not a customer asking for invoices.
- OctoPrint-CostEstimation #2 and PrintJobHistory #75 ask for the SpoolManager plugin (2020, closed); only CostEstimation #24 (+2) is about Spoolman.
- The Open Filament Database is now maintained by SimplyPrint, a rival vendor.
- Unresolved between two notes: whether FoxTrack's Etsy import is free (makers F7) or on Pro (gap-order-tools).

## Part E - checks by the session itself

Run on 2026-12-23 with the app served from `5e68f0a` on this computer, in Chrome 156 with an English interface, and with Node on the
app's own modules. These replace "NOT CHECKED" for B4, B6 and B7 in part B, and add the sums for C6 in part C, and settle what A8 left open. They show that the
fault is there. They do **not** show that customers complain about it: the web pages cited in the notes were not opened again.

### A8, the open point: a product saved with quantity above 1 - fault confirmed, part of B36 | stored field: no
- The app's own spec sheet, printed for one product saved at quantity 1 and at quantity 5 (tests' fake page). At 5 it says "Estimated
  price $25.06" and never that this is the price of five pieces.
- One piece's figures stand beside the order's: print time 1h 0m beside $5.00 of machine time (at $1 an hour); a filament row of 30.0 g
  and $0.60 above "Filament total $3.00"; packaging $1.00 in one table and $5.00 in the next.
- Read in the code, not run: the product card shows the price of all pieces beside one piece's grams and hours (`products.js:80-85`,
  `:141-148`), and the catalogue and the CSV put one piece's hours beside the grams and filament cost of all (`:717-725`, `:787-802`).
  None of them names the quantity.
- Build this: name the quantity wherever a price or a total stands, and multiply the per-piece figures or label them, as on the quote.

### B4 A decimal comma in a number field - fault confirmed | value 2 | size S | stored field: no
- Typed into "Filament 1 grams": `12,5` becomes `125`. Hours: `1,5` becomes `15`. $/kg: `1,000` becomes `1000`. `0,125` becomes `0125`,
  `12,50` becomes `1250`, `7.25` is right. The field stays valid, no warning shows, and the filament cost read $2.50 at $20/kg where
  12.5 g is $0.25.
- How it happens: the page gets `keydown`, `keypress` and `beforeinput` with the comma, then Chrome drops the character without an
  `input` event and the next digit joins on.
- Who it touches, from `gap-input-platform` F1-F6, that worker's own test, not repeated: 38 of 38 number fields in an English-interface
  Chrome. A German or French browser reads `1,5` right but turns `1.234,5` into `1.2345`. The page's `lang` makes no difference.
- Build this, the small safe version: listen for `beforeinput` with `data === ','` on number fields and show a hint beside the field,
  "Use a point for decimals". Do not turn `1,000` into 1: a US user types it for a thousand. Moving about 40 fields to
  `type="text" inputmode="decimal"` with one own parser is the full fix, size M, and not needed first.
- Here now: missing. 23 number fields in `index.html`, 17 in `js/*.js`; `num()` is in `js/utils.js:3-6`.

### B6 Choosing a file by keyboard, and fields without a name - fault confirmed | value 2 | size S | stored field: no
- The drop zone cannot take focus: its label has `tabIndex` -1 and no role, and the file input is `display: none`
  (`css/styles.css:637`, markup `index.html:100-108`). A keyboard user cannot load a file at all.
- 13 fields have no accessible name: `sf-name`, `sf-material`, `sf-color`, `sf-cost`, `sf-spool-grams`, `sf-remaining`, `sf-notes` in the
  spool form (`js/spools.js:344-405`) and `pf-name`, `pf-preset`, `pf-watts`, `pf-rate`, `pf-gph`, `pf-swap` in the printer form
  (`js/printers.js:309` and on). Their labels have no `for` and do not wrap the field. The sheet and Defaults are fine.
- Build this: hide the file input visually instead of with `display: none`, so it takes focus, and give the drop zone a visible focus
  style; add a `for` to each of the 13 labels. Must not change: dropping a file and clicking the zone work as before.
- In the notes only, not repeated (`gap-input-platform` F15 F16): opening a form leaves focus on "+ New" and Escape does not close it;
  deleting an archive entry drops focus to the page body; the total is not announced; keys 1-6 switch tabs with no off switch.

### B7 Page title and tags - confirmed missing | value 2 | size S | stored field: no
- The live page has the title "Print Pricer · DWG-001", no meta description, no canonical link and no Open Graph tags. The live
  `index.html` is the same as the repo's.
- `https://metacrystal.com/printpricer/` and `https://www.metacrystal.com/printpricer/` both answer 200 with the same bytes and no
  redirect. The parent site's `robots.txt` and `sitemap.xml` use `https://www.metacrystal.com/`, so the canonical address is
  `https://www.metacrystal.com/printpricer/`.
- Build this: a title that names the thing ("3D print price calculator" with "Print Pricer"), a one-sentence description, the canonical
  link, and Open Graph title, description and URL. The wording rests on `gap-distribution` F1 F2 F4, not opened again: the pages that
  show up name "3D print cost calculator" or "price calculator" in the title.
- Outside the repo, for Nick: the parent site's sitemap lists six pages and not `/printpricer/`, and its home page has no link to it.

### C6 Several items on one quote - the sums only, no verdict on demand
- Three stamped jobs with $5 shipping each, through the app's own `computeCost` and `quotePayload`. With rounding off, the goods lines
  are $7.34 + $6.08 + $11.39 and one shipping makes $29.82, but the printed lines add up to $29.81. With .99 rounding the total is $31.97,
  no longer a .99 price. With .99 and 8% tax it is $33.17.
- One by one the customer would pay $39.82, $41.97 and $43.97, so shipping charged once saves them about $10.
- If it is ever built: round each goods line to the cent first, then add one shipping and one tax, and round the total last. It can be
  made from archive entries with no new stored field.

## Corrections to the notes that no part above lists
- `deep-order-fee` F1 cites a page for a setup fee that has only a one-hour minimum.
- `gap-non-english` F1: the Italian 15 euro minimum is a guess by someone who never sold.
- Bambu 151230 and Shopify 189253 are not about selling prints. Bambu 197260 has three people on payment up front, not one.
- `deep-batch-plates` F8 cites BambuStudio #12827 for a plate total; it asks for cost figures. F6 leans on t/229351, which is about upload errors.
- 3dprintcalc.no and 3dprintcalc.app do not say that they add plates together. Prusa's own calculator now lists `.bgcode`.
- Raw `.gcode` is Bambu Studio's normal export for printers of other makers, so R19 is not a corner case.
- "6 of 34" makerspace lists with a minimum (`gap-makerspaces` F3) may be 5.
