# Is the formula right? (gap-pricing-math)
Model: Sonnet 5.6. Date: 2026-12-23. Pages opened: about 25 (3 refused). Searches: about 15.
Code read: `printpricer/js/calc.js`, presets in `state.js`, form hints in `index.html`, README formula. `npm test` not run; repo unchanged.

## Findings
- F1 "Profit margin" is markup on cost: 30% keeps 23.1% of the price before fees, 50% keeps 33.3%. True 30% needs 42.9% markup, 50% needs 100%. pattern S1 S3 S16
- F2 Fees are subtracted from the price, never added into it. At $25 on Etsy, "30% margin" leaves $2.94 profit (11.8%); a true 30% after fees needs $32.53. Published methods gross up. pattern S2 S3 S8
- F3 No screen shows profit as a % of price, so F1 and F2 are visible only as a dollar figure. single (code) S1
- F4 Failure is added (cost × (1+f)); a failure rate f needs cost ÷ (1−f). Gap as % of cost: 5% 0.26, 10% 1.11, 20% 5.0, 30% 12.86. Sources split: divide (S2 S5 S6), add (S3, S4). pattern
- F5 The app applies failure to labour, packaging and BOM. Flashforge applies it to material, power and machine only; beancount to material and power. some S2 S3
- F6 Labour minutes count once per order even at quantity 5 (stated only in the Quantity hover hint and README). Sellers who describe it use per-order plus per-plate or per-part time. some S9 S8
- F7 Etsy charges the $0.20 listing fee again for each extra unit sold from a listing; the app charges it once per order (`calc.js:48`). single, official S10
- F8 eBay preset is stale: most categories are 13.6% and $0.40 per order over $10 (app 13.25% + $0.30, `state.js:17`). single, official S11
- F9 UK eBay business sellers pay £0.40 per order over £10 from 12 Feb 2026; one "eBay" preset cannot fit both countries. single S12
- F10 Etsy payment processing differs by country: US 3%+0.25, UK 4%+£0.20, DE 4%+€0.30, JP 6%+$0.30. The preset is US only and not labelled so. single, official S13
- F11 Etsy fee bases include shipping; payment processing also includes sales tax. The app takes all % on price+shipping+VAT: right for payment, about $0.11 high on the transaction fee for a US seller who enters 7% tax on $25 (US tax exclusion seen in a search summary only). single S10
- F12 Offsite Ads is 15%, or 12% above $10k a year, capped at $100. The preset has 15% only, no cap. single, official S14
- F13 VAT/tax always falls on shipping (`calc.js:160`). Right for UK delivery under one contract (S15) and EU (Art. 78, search summary); wrong for US states that exempt separately stated shipping (search summary). $6 at 7% = $0.42 overcharged to the buyer. some S15
- F14 Wear per hour as published: $0.03 to $1.20; most $0.04 to $0.50, lifetime assumed 2,000 to 10,000 h. No agreement. pattern S2 S4 S7 S8 S16
- F15 Wattage presets are near measurements where found: Ender 3 125 W measured (app 120/140); Prusa MK 80 W PLA, 120 W ABS (app MK4 80); X1C 60 to 135 W (app 150, high side). One value per printer. some S17 S18 S19 S20
- F16 Electricity is too small to matter: 40% error at 150 W and $0.17/kWh is about 1 cent an hour. single (arithmetic)
- F17 Rounding goes up per unit: with ".99", ten parts costing $2.00 (price $2.60 with 30%) become $9.90. single (run) S1
- F18 With matched inputs the core sums are right: 2 examples match exactly, the rest differ by stated method, not arithmetic. single (run)

## Candidates
- C1 Show "Profit $X = Y% of price" and rename "Profit margin" to "Markup on cost" (F1 F2 F3): **partly** ($ profit per hour and break-even exist; no %, no true-margin mode). Strongest.
- C2 Fix presets: Etsy listing per unit, eBay 13.6% and $0.40 over $10, name US rates (F7 F8 F10): **partly**.
- C3 Per-unit labour minutes beside per-order minutes (F6): **missing**.
- C4 "Tax applies to shipping" switch (F13): **missing**.
- C5 Failure as a true failure rate, or label it "allowance added" (F4 F5): **partly**.
- C6 Price from a target margin, fees included (F2): **missing** (the sell-price field only shows a difference).

**Smallest version of C1:** rename the Defaults label, breakdown line and help formula to "Markup (on cost)"; add one row under "Net to you" or Break-even: profit and `profit / price`. Keep the stored key `marginPct`, so no new field and no `firestore.rules` change. A later markup/margin mode switch would be a new settings field (rules change first). README formula block (lines 115-120) is also out of date.
- C2 needs no new field. C3 needs a new product/archive field, C4 a settings field: both need rules first.

**Do not build:** per-material or heating-curve wattage modelling or smart-plug import (F16); a jurisdiction tax engine (one switch covers the case); a silent change of the failure formula (it reprices every saved product and published sources disagree).

## Detail

### Published examples run through `computeCost`
Script: `F:\temp\claude\s\749263370947\scratchpad\gap-pricing-math\examples.mjs`. Entered as a user would: their % into "failure" and "margin".

| Example | Theirs | Ours | Why |
|---|---|---|---|
| Prusa tree frog (S16) | $1.27 | $1.58 | they put 30% on material only; the app on everything |
| Prusa carbon part (S16) | $76.05 | $79.20 | same: their margin 15.12, ours 18.28 |
| beancount, true cost (S2) | $15.32 | $15.84 | failure on labour too (added), theirs ÷0.95 on material+power |
| beancount, 30% margin, 10% fees (S2) | $24.31 | $20.59 | theirs true margin and fees grossed up; ours markup, fees taken off; profit $2.69 = 13% |
| Flashforge, cost (S3) | $14.98 | $16.08 | failure on labour, packaging, overhead |
| Flashforge, price (S3) | $25.47 | $20.91 | same, plus markup and no gross-up; profit $2.43 = 11.6% |
| one-in-eight, 12% (S5) | $30.92 | $30.48 | they divide by 0.88; adding 12% is less |
| one-in-eight, 13.64% (S5) | $30.92 | $30.92 | exact once the rate is converted |
| Polyform (S21) | £2.66 | £2.64 | their filament and power lines do not recompute from their own inputs |
| Stacksheriff, Etsy (S22) | $21.00 | $18.44 | theirs grosses up ~10% fees; 20% waste entered as grams; their wear line adds 0.10 more than its own inputs |
| firgelli 1 (S4) | $4.83 | $4.83 | match |
| firgelli 2 (S4) | $3.81 | $3.81 | match |

### (a) Failure
Price gap on a $25 sale (30% markup): 5% $0.06, 10% $0.25, 20% $1.04. The form's placeholder is 5 (`index.html:513` label "Failure rate markup"), where the gap is trivial. Labour in the base pushes the other way, so on labour-heavy jobs the app charges more than S2/S3, not less.

### (b) Margin and markup
`calc.js:142` `marginAmt = afterFailure * (marginPct / 100)`. Labels `calc.js:255`, `index.html:258`, `index.html:520`. The README says "added on top of subtotal plus failure", which is accurate. How often sellers confuse them: no survey with a number found (two searches). Forum quotes and vendor claims only. HN comment search found one general remark (S23).
Small-job case from the run: 30 g, 1 h, 5 min labour, 30% "margin", Etsy: price $3.23, fees $0.76, profit −$0.01.

### (c) Labour
`calc.js:126` once per order; `:127` packaging and `:136` BOM per unit. Hint on the labour box (`index.html:202`) names post-processing and packaging, both usually per part, and does not say "per order"; the Quantity hint (`index.html:169`) does. Run: 5 units, 5 min each at $20, Etsy, 30%: $7.48 entered once against $16.14 entered as 25 min. Forum example (S9): 150 whistles, 24 per plate, 3 min per plate.

### (d) Fee base
`calc.js:165` passes `gross` (price, shipping, VAT) to `computeFees`. Break-even (`calc.js:64-70`) handles VAT correctly. eBay base includes item, handling, shipping and sales tax (S11): app matches when tax is entered, misses it (about $0.24 at 13.6% on 7% of $25) when a US seller leaves tax blank because eBay collects it. Amazon excludes Amazon-calculated tax and has a $0.30 per-item minimum (search summary of S24; page opened returned no fee text): app applies 15% to tax too and has no minimum.
Shipping is not marked up (`calc.js` hint `index.html:216`): Etsy % fees on $6 shipping are $0.57, which the price does not recover, though the profit line does count it.

### (e) Tax on shipping
See F13. UK VAT notice 700 section 8.3 opened. EU and US points are search summaries.

### (f) Wear per hour
beancount $0.11 depreciation + $0.04 wear (printer $600); $0.09 ($300), $0.16 ($1,200). Prusa 2020 printer fee $0.10 to $0.36. Forum: A1 about $0.03 to $0.10, H2C $1.20, A1 $0.30, a $2,000 machine over 4,000 h $0.50. one-in-eight $0.50. Flashforge $0.30. Stacksheriff $0.20. firgelli $1.00 in the calculator while its text says $0.10. The app's helper (`printers.js:283`) is price ÷ lifetime + repairs ÷ yearly hours: the accepted form. No default lifetime.

### (g) Rounding
`calc.js:96-102`, `:157-158`. Up only, per unit, gross. Sound for single items; surprising for cheap parts in quantity (F17). Depreciation helper rounds to whole cents per hour, so a $0.033/h result shows $0.03.

### (h) Electricity
`state.js:79-113` presets; `calc.js:118` one wattage for every material. Official Prusa figure 80 W PLA / 120 W ABS (S17). Ender 3 kill-a-watt 125 W (S18). Bambu forum: X1C 103-135 W, another 60 W PLA / 80 W ABS (S19); smart socket 70 W cool plate, 120 W textured (S20); X1C bed hold 80 W, idle 8-11 W (S25). MK3S+ preset 120 is above the MK-series PLA figure. K1 Max 200: no measurement found.

### Three lists
**Errors (the app is wrong)**
1. Etsy listing fee once per order, not per unit (F7). $0.80 on five $5 items.
2. eBay preset out of date (F8). $0.19 on $25.
3. Smaller: no Offsite Ads 12% tier or $100 cap (F12); tax in the Etsy transaction base for US sellers (F11, unverified); no Amazon $0.30 minimum (unverified).

**Misleading labels (right arithmetic, will be misread)**
1. "Profit margin" is markup, before fees (F1 F2).
2. "Failure rate markup": a seller types their failure rate; the maths adds it (F4).
3. "Labor minutes": per order, though the hint lists per-part work (F6).
4. "Etsy" and "eBay" preset names with US-only numbers (F9 F10).

**Matters of choice**
Shipping not marked up; failure on labour and packaging; tax on shipping (choice by country, so a fixed rule is wrong for some); round-up per unit; one wattage per printer; lifetime hours left to the user.

### Which costs most on a typical $25 sale
The "Profit margin" label with fees not grossed up. A seller expecting 30% of $25 ($7.50) on Etsy gets $2.94. Of the gap to the $32.53 they would need, $2.47 comes from markup against margin and about $5 from fees. Everything else on a single item is under $1.05. Exception: a multi-part order with per-part finishing entered once can lose more (F6, $8.67 on a five-part run), but only for that job shape.

## Not reached
- https://wiki.bambulab.com (power consumption): 402. Official per-material Bambu figures.
- https://all3dp.com/1/how-to-price-your-3d-prints : 403.
- https://www.etsy.com/legal/fees : 403. Help-centre pages used instead.
- https://sellercentral.amazon.com/help/hub/reference/external/G200336920 : opened, no fee text.
- Reddit: not attempted. Prusa calculator script: not read for its failure formula. K1 Max and MINI+ measurements: none found.

## Sources
All opened 2026-12-23.
- S1 repo: printpricer/js/calc.js, state.js, index.html, README.md, run under Node
- S2 https://beancount.io/blog/2026/09/08 - pricing guide - 2026-09
- S3 https://www.flashforge.com/blogs/news/how-to-price-3d-prints - vendor blog - undated
- S4 https://www.firgelliauto.com/blogs/engineering-calculators/3d-print-cost-calculator-material-and-time - vendor calculator with examples - undated
- S5 https://dev.to/o_oliver_3b38e6829628a1e9/how-to-price-a-3d-print-when-one-in-eight-fails-15cj - maker post - undated
- S6 round one notes: craft-pricing-method.md F5 F8
- S7 https://forum.bambulab.com/t/costing-printed-parts/263056 - forum, ~6 people - 2026-11
- S8 https://forum.bambulab.com/t/256018 - forum - 2026
- S9 same thread as S8, the per-plate labour example
- S10 https://help.etsy.com/hc/en-us/articles/360035902374 - official Fee Basics
- S11 https://www.ebay.com/help/selling/fees-credits-invoices/selling-fees?id=4822 - official
- S12 https://www.ebay.co.uk/sellercentre/news/2026-january/rate-card-change - official
- S13 https://help.etsy.com/hc/en-us/articles/115015628847 - official payment processing rates
- S14 https://help.etsy.com/hc/en-us/articles/360000338367 - official Offsite Ads
- S15 https://www.gov.uk/guidance/vat-guide-notice-700 section 8.3 - official
- S16 https://blog.prusa3d.com/how-to-calculate-printing-costs_38650 - maker blog - 2020
- S17 https://help.prusa3d.com/article/faq-frequently-asked-questions_1932 - official FAQ
- S18 https://3dsolved.com/?p=1662 - Ender 3 meter test - about 2021
- S19 https://forum.bambulab.com/t/power-consumption-data/4180 - forum - 2023 on
- S20 same thread, page 2 - 2023-2024
- S21 https://dev.to/polyformprints/how-much-should-i-charge-for-3d-prints-a-complete-pricing-breakdown-for-etsy-sellers-2kpl - maker post - undated
- S22 https://stacksheriff.com/3d-printing/price-3d-prints/?format=md - guide - 2026
- S23 https://news.ycombinator.com/item?id=30900804 - one comment - 2022-04
- S24 https://sellercentral.amazon.com/gp/help/external/200336920 - search summary only
- S25 same thread as S19, page 3 - 2024
