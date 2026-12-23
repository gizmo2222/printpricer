# non-buyers-substitutes
Sonnet 5.6, 2026-12-23. About 45 pages fetched (16 forum/HN threads with pricing content counted), 19 web searches.
Reddit was not reachable, so this is mostly Bambu, Prusa, maker forums and HN. Post text and quotes were
extracted by the fetch tool's summarizer; re-check a quote on the page before publishing it.

## Findings
Counts are "threads where it appears" out of 16 (T1-T16, see Detail), not a survey of sellers.

- F1 (pattern) People price with a hand formula, material + machine hours + labour + extras + margin, naming no tool: 10/16. S1 S2 S4 S6 S9 S10
- F2 (pattern) Online calculators are suggested or used in 9/16. Many are free and new, several posted by their own authors; none dominates (Prusa's is named most). S2 S3 S4 S6 S11
- F3 (pattern) Spreadsheets (own Excel, CNC Kitchen sheet) in 8/16, still current in 2026: "spreadsheets are perfect, as you can just do any math there". S1 S3 S6 S7 S8 S12
- F4 (pattern) The slicer is the data source and often the calculator: cost/time line used or cited as input 6/16. Complaint: it shows filament only, not machine time or selling price; OrcaSlicer's time price is the workaround. S6 S8 S13 S14
- F5 (pattern) Copying numbers from the slicer screen by hand annoys people: asks for automatic pull, OCR or AI reading of screenshots (several posts, one thread, plus an AI-assistant answer elsewhere). S6 S3
- F6 (pattern) Flat multipliers of material: x2 (friends), x3, "x2 then x2", 3-5x +15%, 10x + $3/h. 6/16. The multiplier varies 5-fold, so it is not one rule. S1 S4 S7 S12 S15
- F7 (pattern) Per-hour machine rate (about $0.50-2/h hobby; "$10-50/h" also quoted) and per-gram / per-ml rates ($1/ml resin). Hour rate 6/16, per gram or ml 4/16. S1 S4 S5 S10 S17
- F8 (pattern) Friends get a separate, much lower price: filament only, x2 material, flat ~$10, or "name your price". 4/16. S4 S5 S7 S10
- F9 (pattern) "Cost is only the floor; the market or value sets the price" recurs as an objection to calculators: 5/16. "Costs don't set prices. Markets set prices." S2 S6 S1
- F10 (some) Market benchmark: look at Etsy listings, market stalls or a print service's instant quote, then compare: 5/16. Copying Etsy prices is said outright in only 1 thread I read. S9 S11 S18
- F11 (pattern) Minimum charge or fixed per-order/setup fee: "A fixed fee per order plus a minimum price covers that": 4/16, including resin. S2 S6 S9 S17
- F12 (pattern) Own time is the part people leave out or cannot value; underpricing design time is the common regret. S4 S5 S15
- F13 (some) Before choosing, people ask how to price (not which tool): per hour, per print time, "is selling 3d prints worth it / profitable / legal", "pricing calculator free", "spreadsheet". Search suggestions plus thread openers. S19 S2 S3
- F14 (some) Worth-it doubts: low $/hour, saturation and price competition, tax at tiny volume. S15 S20 S3
- F15 (single) Objection to paying for a pricing tool: none found stated by a user. What I see instead: free calculators everywhere, top App Store hits all free with 0-52 ratings (spreadsheets at $5-9 seen in search results only, not opened). Treat willingness to pay as unproven and probably low. S22
- F16 (some) Selling price vs. margin confusion: "Adding 30% to cost is not a 30% margin." S6, and a markup/margin split in S3

## Candidates
- Add a minimum price and a fixed per-order (setup/handling) fee. Not in brief.md; grep of the app found neither. F11 F8
- "Friend" or second price preset next to the retail price (at-cost / mates rate). partly: target price and margin exist; no saved tiers. F8
- Show a "quick rules" comparison line: your price as x material, $/g and $/print hour, so formula-and-rule users can sanity-check. partly: profit per print hour exists. F6 F7
- Let the user enter a market/competitor price and see the margin left over break-even. exists (target price, break-even); surface it under that wording. F9 F10
- Position as "no retyping: drop the sliced file". exists (parsing); say it first in any listing or forum post, since retyping is the stated pain. F4 F5
- Position against the spreadsheet with free, no account, files never uploaded. exists; a CSV/formula export for spreadsheet people is partly there (archive CSV). F3 F15
- Say markup vs margin plainly next to the field. partly (check the wording). F16
- Search-friendly help page answering "how much to charge per hour" / "is it worth selling 3D prints". Not in brief.md. Distribution angle for Nick. F13 F14
- Do not charge for the calculator core: free substitutes are plentiful. Exists as free; any revenue needs something beyond calculation. F2 F15
- Do not build an AI price suggestion for this group: the objection is that the market decides, and no demand seen for it here. Holds last run's call. F9

## Detail
Threads: T1 S1 (2023-24), T2 S2 (2026-07..12), T3 S3 (2026-04), T4 S4 (2025-09..2026-12), T5 S18 (2026-11/12, workplace costing, not sellers),
T6 S6 (2026-10..12), T7 S7 (2026-01..05), T8 S8 (2024), T9 S14 (2026), T10 S5 (2018), T11 S9 (2022), T12 S12 (2021),
T13 S13 (2018-19), T14 S10 (2020), T15 S17 (2017), T16 S15 (HN, 2026-04).

| Substitute | Threads | n/16 |
|---|---|---|
| Hand formula, no tool | T1 T2 T3 T4 T5 T9 T10 T11 T14 T16 | 10 |
| Web calculator | T1 T2 T3 T4 T5 T6 T9 T11 T12 | 9 |
| Spreadsheet | T1 T3 T5 T6 T7 T8 T13 T14 | 8 |
| Slicer cost/time as tool or input | T1 T6 T8 T9 T12 T13 | 6 |
| Material multiplier | T1 T4 T7 T10 T12 T16 | 6 |
| Per machine-hour rate | T2 T4 T5 T10 T14 T16 | 6 |
| Market / service-quote comparison | T1 T5 T6 T10 T11 | 5 |
| Market or value decides (gut) | T1 T2 T6 T10 T14 | 5 |
| Per gram / per ml | T4 T10 T14 T15 | 4 |
| Friend / filament-only price | T4 T7 T10 T14 | 4 |
| Minimum or per-order fee | T2 T6 T11 T15 | 4 |
| AI chat / screenshot reading | T3 T6 | 2 |
The tally is by hand from the extracted posts; treat it as plus or minus one.

Speakers: mostly hobbyists and occasional sellers (often Bambu owners, mixed US/EU). Calculator authors are
over-represented in 2026 threads (S2, S6, S18 each contain self-promotion), so F2 overstates user uptake.

Short quotes:
- "Multiple the raw cost of your materials x 3" (S1, 2023)
- "i only count the filament used" (S4, 2026-12)
- "My extremely simplified version for friends is material cost x 2." (S7, 2026-05)
- "close to 3-5x the cost of the material used plus 15%" (S12, 2021)
- "if the customer is not complaining you are not charging enough." (S2, 2026-09)
- "Costs don't set prices. Markets set prices." (S6, 2026-12)
- "A spreadsheet with those four cells next to the slicer numbers does the job." (S6)
- "the total print cost only includes the filament cost" (S14, 2026-06)
- "I would shop around etsy and find people" (S9, 2022)
- "I'm horrible at negotiating." (S5, 2018)

Q2: the worst-served case in these threads is the one-off custom order: design time, setup on partial plates,
minimum fee, deposit and prototype terms (S4, S6). Payment terms come up (50/50, all up front) in S4.
Q3: no abandonment accounts for pricing tools found. Friction named: retyping (S6), Windows-only and
less flexible than a spreadsheet (S13, 2018), slicer not covering full cost (S8, S13).
Q6: free + no account is now the norm among web calculators (search result lists, vendor claims), so it is table stakes, not a differentiator.
A privacy objection to online calculators was seen only in a search summary (not verified, below).

## Not reached
- reddit.com (search tool refuses the domain): r/3Dprinting, r/3Dprintingbusiness, r/EtsySellers pricing and worth-it threads. The biggest gap.
- https://community.ultimaker.com/topic/1020-how-much-do-you-charge-for-your-3d-prints (403): hobby multipliers.
- https://api.stackexchange.com (fetch blocked): 3dprinting.stackexchange pricing questions and view counts.
- App Store review feeds for ids 6502561182, 6743996044: returned no entries.
- Lead to verify: a Prusa forum print-cost-calculator post preferring a spreadsheet over online tools for confidential STL data (seen in a search summary only; pages 2 and 3 opened did not show it).
- Etsy spreadsheet listings (e.g. etsy.com/listing/4589227759): not opened, no sales or review counts.

## Sources
All opened 2026-12-23.
S1 https://forum.bambulab.com/t/how-do-you-price-a-given-print/36732 - forum thread - 2023-11..2024-05
S2 https://forum.bambulab.com/t/pricing-a-print-job-how-much-to-charge-for-a-print/256018 - forum thread - 2026-07..12
S3 https://forum.bambulab.com/t/big-news-a-little-question/246829 - forum thread, both pages - 2026-04
S4 https://forum.bambulab.com/t/how-much-do-you-charge-per-hour-of-printer-time/197260 - forum thread - 2025-09..2026-12
S5 https://forum.makerforums.info/t/how-much-would-you-charge-someone-to-print-something-for-them/23238 - forum thread - 2018-01
S6 https://forum.bambulab.com/t/feature-request-integrated-print-cost-selling-price-calculator/260689 - feature request - 2026-10..12
S7 https://forum.bambulab.com/t/proposal-for-a-very-simple-cost-assessment-of-3d-printing/221025 - thread - 2026-01..05
S8 https://forum.bambulab.com/t/cost-calculation-filament-time-energy-consumption/106190 - thread - 2024-10..11
S9 https://community.prusa3d.com/forum/english-forum-general-discussion-announcements-and-releases/why-are-3d-printing-services-so-outrageously-expensive - thread - 2022-04
S10 https://intofpv.com/t-3d-printing-costs - thread - 2020-03
S11 https://forum.bambulab.com/search.json?q=price%20calculator%20spreadsheet - topic list - 2024..2026
S12 https://community.prusa3d.com/forum/english-forum-general-discussion-announcements-and-releases/external-printing-services-extortionate-prices - thread - 2021-11
S13 https://community.prusa3d.com/forum/general-software-discussion/print-cost-calculator/ - thread - 2018
S14 https://forum.creality.com/t/why-is-the-hourly-machine-cost-not-added-to-the-total-print-cost/51820 - thread - 2026-06..12
S15 https://news.ycombinator.com/item?id=47779049 - "I built a 3D printing business and ran it for 8 months" (via HN API) - 2026-04
S17 https://forum.formlabs.com/t/pricing-your-prints-for-others/12063 - resin pricing thread - 2017-02
S18 https://forum.bambulab.com/t/costing-printed-parts/263056 - thread, both pages - 2026-11..12
S19 https://suggestqueries.google.com/complete/search?client=firefox&q=is+selling+3d+prints (also "3d print pricing ", "how much to charge for 3d print") - suggestions
S20 https://forum.bambulab.com/t/makerworld-as-a-income/28804 - thread (thin) - 2023..2025
S22 https://itunes.apple.com/search?term=3d+print+cost+calculator&entity=software - app list, prices and rating counts
