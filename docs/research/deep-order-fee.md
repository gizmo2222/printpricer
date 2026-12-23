# Per-order and setup fees, and minimum prices (deep-order-fee)

claude-sonnet-5-6, 2026-12-23. About 24 pages and site searches and 14 forum threads opened; 22 web searches.
"(s)" = seen only in a search summary; the page was not opened or was refused.

## Findings

- F1 pattern: A flat per-order or setup fee is normal among makers and small bureaus: $5 to $20, mostly $10. S1 S2 S6 S8 S10 S11 S12
- F2 pattern: A minimum is a floor on the whole order, not a fee: $12, £6.90, $25, $30, £40 at shops; $150-200 (s) at industrial bureaus. S3 S4 S5 S6 S7 S19
- F3 pattern: Minimums are tested against goods only, before shipping (and before tax). S3 S4 S5 S6 (S19 (s))
- F4 pattern: The fee is charged once per order, or once per unique design. Per plate is rare; per part is used as a price floor, not a fee. S1 S3 S6 S10 S20
- F5 pattern: The fee pays for one-time work (file check, slicing, prep, packing, answering), so quantity buys it down. S1 S2 S13 S15 S16 S18
- F6 some: A shop usually has one of the two or both as separate numbers (fee plus minimum), not one blended figure. S6 S16 S17 S21
- F7 some: Shown extra charges draw complaints: a per-copy surcharge made a seller look "very expensive"; a reseller said a setup fee put an order in the red. S9 S14
- F8 some: Buyers work around per-part charges (join parts into one; send 15 files under one fee), so per order is harder to game and harder to abuse. S1 S22
- F9 single: A seller says customers never object to a flat per-model charge plus a plate fee; a seller's view, not a buyer's. S1
- F10 some: Where calculators have it, it is "Minimum Order Price/Charge" and the order total is the larger of price and floor. S17 S21 S5
- F11 single: Setup time is entered apart from per-unit finishing time (theo79 printmetric; 3DQuoteLab does the same with two fields). S21 S17
- F12 some: A floor does not protect against marketplace fees unless it is set above break-even; one vendor guide grosses the price up for percentage and flat fees. S23 (arithmetic below)
- F13 some (code): Print Pricer already charges labour minutes once per order, but it is hidden, failure and margin are added to it, and there is no floor and no per-unit labour. C1
- F14 single: No study, survey or A/B figure on order abandonment from setup fees was found. 
- F15 single: No Etsy seller was found charging a visible setup fee on a listing; the nearest is a $10-15 custom-order premium in the price (s). S24

## Candidates

- C-A Minimum order price (one Defaults field, blank = off). **missing** (brief.md; calc.js has no floor). F2 F3 F10. Strongest.
- C-B Per-order fee in money. **partly**: once-per-order "Labor minutes" already covers setup time (calc.js:125-126); no flat money field. F1 F5 F6
- C-C Per-unit finishing minutes beside the once-per-order minutes. **missing**. F11 F13
- C-D Say on the sheet when the floor applies, and compare it with break-even. **partly**: break-even exists (calc.js:64-70). F12
- C-E Fee per plate. **missing**; needs a plate count the app does not have. F4: do not build.

**Smallest version worth building (C-A).** One Defaults field "Minimum order price (before shipping and tax)". In computeCost, after margin and rush and before shipping: `goods = max(goods, minimum)`; the difference is a row "Minimum order adjustment" on the sheet. Customer quote unchanged: it is inside the "3D printed item" line (share.js:161). The price-break table picks it up by itself because quantityBreaks re-runs computeCost (calc.js:192-197).
**New stored field: yes.** `minimumOrder` on the settings doc must be added to the hasOnly list at firestore.rules:327-330 (plus a type check like the lines after it) and deployed before any client writes it. Archive `breakdown` and `settingsSnapshot` are free-form maps (firestore.rules:285-302), so stamping the adjustment there needs no rules change. Products need no change.

**Do not build.** Per-plate or per-printer-start fees (rare in the evidence, needs plate count); per-part minimum fees (gameable, F8); a separate "setup fee" line on the customer quote by default (F7; also needs a new share-link field); tiered or per-material minimums; a non-blank default.

## Detail

### (a) Published numbers

| # | Who | Number | Jobs | Date | Src |
|--|--|--|--|--|--|
| 1 | Hubs seller A | $10 startup per order | custom, any | 2016-06 | S1 |
| 2 | Hubs seller B | $1 minimum (platform rule), flat per model, extra per plate | small parts | 2016-06 | S1 |
| 3 | Hubs seller | $10 startup + $0.25/cm3 | 100 x 0.6 cm3 batch | 2015-09 | S2 |
| 4 | Pololu (laser) | $25 minimum first material, $15 each more; $50 per unique layout setup | custom cuts | undated, (c) 2026 | S3 |
| 5 | coreyxyprinting | $12 minimum before shipping | custom, batches $70-220+ | rates 2026-04 | S4 |
| 6 | 3dprint-uk | £40+VAT minimum; £500+VAT trade tariff | bureau | undated | S5 |
| 7 | TAKT 3D | $30 minimum and $5 setup per order | bureau | (c) 2026 | S6 |
| 8 | HarkTech | £6.90 minimum; £5.18 draft; TPU £13.80; PA-CF £51.75 | instant quote | undated, 2026 | S7 |
| 9 | RepRap forum seller | $10/h, 1 hour minimum, "NO setup fees" | custom | 2014-11 | S8 |
| 10 | Glowforge forum | $8 setup, or spread over pieces | laser batch | 2017-04 | S10 |
| 11 | Glowforge forum | $20 minimum; $20 or $40 setup; $45 CNC setup | custom laser | 2017-10 | S11 |
| 12 | Glowforge forum | $20 artwork setup, once for copies of one item | custom | 2017-12 | S10 |
| 13 | Glowforge forum | $10 setup; half hour minimum at $75/h | custom | 2019-03 | S12 |
| 14 | Local print shop (Snapmaker forum) | $10 setup + $3/h | custom FDM | 2022-03 | S13 |
| 15 | LightBurn forum | $10 only if artwork needs cleanup | custom | 2019-03 | S25 |
| 16 | Ponoko | "$0 setup fee", no minimum quantity | bureau | undated | S26 |
| 17 | RapidMade / GoEngineer | $150 / $200 minimum order | bureau | (s) | S19 |
| 18 | PCBWay / Materialise OnSite | $25 excl. shipping / €50 | bureau | (s) | S19 |
| 19 | BYU lab | $3 or $10 setup per tray | lab jobs | (s) | S20 |
| 20 | Sculpteo / DTI | €30 per object / DKK 2,500 per order | bureau | (s) | S19 |

No evidence found for fees on marketplace listings of catalogue items; fees and minimums appear on custom and quoted work.

### (b) How it combines

- Once per order: TAKT ($5 "per order"), 3dprint-uk ("apply to the entire order, not per part", S5). Pololu's minimum is per material. Per unique design: S3, S10. Per plate: BYU tray fee (s), seller B (S1).
- Margin: printmetric takes max(marked-up cost, minimum), so no margin is added on the floor (S21). Its setup labour sits inside production subtotal, so margin does apply to that. FlashForge adds the fixed fee to cost, then divides by (1 - fee% - margin) (S23).
- Tax and shipping: TAKT "$30, measured before shipping and tax"; 3dprint-uk quotes "+VAT" and leaves shipping out.
- Quantity: the fee divides across units ("automatically getting a price break", S2). A per-copy surcharge was dropped for looking expensive (S9). FlashForge: spread setup across the batch; use a minimum when review and setup "would otherwise consume the entire sale" (marketing, S23).
- Display: coreyxy shows its own "Minimum job adjustment" and "Setup" lines (S4). GoodPrints3D (guide, 2026-04-28) advises a visible fee for truly small runs, a minimum when work must spread over units (S27).
- After marketplace fees: today's app deducts fees from net and does not add them to price (calc.js:163-166), so a floor raises net but the flat 0.20 + 0.25 still comes out of it.

### (c) Buyer reaction

Negative, independent: S9 (seller watching price comparison), S14 (one reseller, 2024-11), S22 (buyer advised to merge parts to pay one setup, 2016-05). (s): a Stargazers Lounge poster found about £40 minimums not sensible for one part; a MoneySavingExpert poster that sites do not state the minimum clearly (both refused with 403, S28). Positive: S1 (seller B, seller A's wish for per-file fees is about workload, not buyers). Round one: custom-order-quoting F10. Tally: 3 opened, 2 search-only, 0 studies.

### (d) Calculators and bureaus

- 3DQuoteLab: "One-Time Setup / CAD Fee", "Setup Labor (per order)", "Minimum Order Charge"; no marketplace fees; defaults not stated (S17).
- printmetric (GitHub): "Minimum Order Price" (S21). coreyxy: "Minimum job adjustment" (S4). Plateprice's maker describes "a minimum so small parts still pay" (S16). printfarm.tools has "price floors, split setup" (round one).
- User reaction to the feature itself: none found. Asked for on Bambu 260689 (2026-10) (S16); a Prusa forum answer says tracking quoting time will "tell you whether a minimum charge makes sense" (S18). The Hubs staff promised per-part minimums after sellers asked (2014, S15).

### (e) Today's formula (printpricer/js)

- Quantity: `max(1, floor(q))`, calc.js:84. Filament, electricity, machine time, overhead x qty (calc.js:112-123); BOM x qty (:133).
- Labour: `(laborMinutes/60) * laborRate`, once per order, no x qty (calc.js:126). There is no separate setup-minutes field; the hint says labour includes "Setup + supports + post-processing + packaging time" (index.html:202), so per-part finishing is counted once even at qty 25.
- Packaging: x qty (calc.js:127). Shipping: once, added last, no failure or margin (:128, :148). This matches the comment at :80-82 and the hint at index.html:169.
- Failure on the whole subtotal incl. the once-only labour (:140); margin on that (:142); rush on top (:146); VAT on everything incl. shipping (:152-161).
- Rounding: rounds the per-unit gross up to whole or .99, then multiplies by qty (:157-158); so it also rounds the amortised labour and shipping share.
- Marketplace fees: computed once on the order gross and subtracted (:165-166).
- Defaults: every cost setting is '' and marketplace 'none' (state.js:33-68); labour, packaging, shipping '' and quantity 1 (state.js:160-172). No minimum or order fee anywhere in calc.js or state.js.

### (f) Recommended behaviour

1. **Minimum order price** (Defaults, blank = off). Per order, never per plate or part. Compared with the goods price after margin, rush and order fee; shipping and VAT excluded; rounding runs afterwards so it can only raise the result.
2. **Order fee** (optional second step, Defaults, blank = off): flat money once per order, added after margin and rush with no failure or margin on it (the maker types the price they mean), before the floor. Labour minutes stay for costed time; hint should say not to enter the same setup twice. Needs a second settings field, `orderFee`, and the same rules edit, so ship both rules keys together if both are wanted.
3. Sheet shows "Order fee" and "Minimum order adjustment" rows. Customer quote folds both into the item line.
4. Note under the price when the floor applies; keep the existing break-even figure next to it.

**Worked example** (computed by running calc.js in Node, then applying the fee and floor on top). Assumed: 12 g at $20/kg, 40 min per part, 120 W, $0.15/kWh, $0.50/h machine, 5 labour min at $20/h once, $0.25 packaging per part, 10% failure, 40% margin, no VAT, shipping or rounding. Order fee $2, minimum $8.

| | qty 1 | qty 25 |
|--|--|--|
| filament + power + machine | $0.58 | $14.63 |
| labour (once) + packaging | $1.67 + $0.25 | $1.67 + $6.25 |
| subtotal + failure | $2.75 | $24.80 |
| margin 40% = today's price | $3.85 ($3.85 each) | $34.73 ($1.39 each) |
| + order fee $2 | $5.85 | $36.73 |
| minimum adjustment | +$2.15 | none |
| new price | $8.00 ($8.00 each) | $36.73 ($1.47 each) |
| Etsy preset: profit today -> new | $0.28 -> $4.04 | $6.17 -> $7.98 |

At qty 5 and 10 the floor no longer applies ($11.00 and $17.43). With the floor alone and no fee, qty 1 is still $8.00 and qty 25 stays $34.73.

## Not reached

- https://www.slotforum.com/threads/are-there-alternative-3d-print-companies-hosting-shops.202331/ (redirects to a bot paywall host): buyers on minimums.
- https://www.tamiyaclub.com/forum/index.php?/topic/106712 (503): same.
- https://stargazerslounge.com/topic/395960-anyone-used-a-3d-print-service-for-small-one-off-parts/ and https://forums.moneysavingexpert.com/showthread.php?t=5962210 (403): buyer quotes.
- https://all3dp.com/2/best-cheap-3d-printing-services/ and https://i.materialise.com/3d-printing-materials/pricing (403), https://learn.sculpteo.com/en/how-are-prices-calculated-1 (403), https://www.dti.dk/42952 (404), https://pf.byu.edu/transportation-and-manufacturing-services/3d-printing (404): published numbers.
- Reddit: refused. DigiFabster's minimum-price rules against tax, shipping and discounts: not found.

## Sources

All opened 2026-12-23 unless marked (s). Date = published.

- S1 https://www.hubs.com/talk/t/issues-with-startup-fee-and-multiple-files-in-one-order-thoughts/5877 - 3 sellers on startup fees - 2016-06
- S2 https://www.hubs.com/talk/t/more-pricing-options/2790 - seller pricing - 2015-09
- S3 https://www.pololu.com/docs/0j24/2 - laser service prices - undated
- S4 https://coreyxyprinting.pages.dev/pricing.html - small shop calculator - 2026-04 rates
- S5 https://www.3dprint-uk.co.uk/pricing - UK bureau - undated
- S6 https://www.takt3d.com/faq - small bureau - undated
- S7 https://harktech.co.uk/printing - UK instant quote - undated
- S8 https://reprap.org/forum/read.php?94,428620 - seller offer - 2014-11
- S9 https://hubs.com/talk/t/pricing-of-orders-with-multiple-copies/9666 - sellers on per-copy charge - 2017-03
- S10 https://community.glowforge.com/t/6857 and https://community.glowforge.com/t/15514 - 2017-04, 2017-12
- S11 https://community.glowforge.com/t/13056 - 2017-10
- S12 https://community.glowforge.com/t/36638 - 2019-03
- S13 https://forum.snapmaker.com/t/25066 - 2022-03
- S14 https://forum.bambulab.com/t/110993 - 2024-11
- S15 https://hubs.com/talk/t/minimum-part-charge/304 - 2014-12
- S16 https://forum.bambulab.com/t/260689 - ask and tool maker's reply (disclosed) - 2026-10..12
- S17 https://3dquotelab.com/ - calculator (see https://forum.bambulab.com/t/264614, 2026-12) - undated
- S18 https://community.prusa3d.com (topic 73259) - quoting time overhead - 2026-12
- S19 (s) rapidmade.com, goengineer.com, pcbway.com, Materialise OnSite, Sculpteo, DTI - search summaries
- S20 (s) https://pml.byu.edu/3d-printing - tray fee - undated
- S21 https://raw.githubusercontent.com/theo79/printmetric/main/README.md - calculator - undated
- S22 https://forum.makerforums.info/t/61204 - merging parts to pay one setup - 2016-05
- S23 https://www.flashforge.com/blogs/news/how-to-price-3d-prints - vendor marketing - 2026-11
- S24 (s) community.etsy.com custom-order threads - undated
- S25 https://forum.lightburnsoftware.com/t/1710 - 2019-03
- S26 https://www.ponoko.com/3d-printing - bureau - undated
- S27 https://www.goodprints3d.com/blogs/3d/gp3d-asset-27-minimum-order-and-setup-recovery-decision-sheet-for-3d-print-jobs-that-look-fine-until-the-low-quantity-eats-the-margin - guide - 2026-04
- S28 (s) the two refused forum threads under Not reached
- C1 F:\dev\printpricer\printpricer\js\calc.js, state.js, share.js, index.html, firestore.rules (read)
