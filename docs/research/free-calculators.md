# free-calculators
Model claude-sonnet-5-6. 2026-12-23. About 33 web pages, 18 GitHub issues and several App Store feeds opened; about 15 searches.

## Findings
- F1 pattern: Slicers cost filament only (OrcaSlicer also has a per-hour machine rate). Requests for electricity, hourly rate and labour run 2019-2026 and are mostly closed or left open. S1-S9
- F2 pattern: Time is the input users most miss in slicer costing: per hour, depreciation, setup per started print. S1, S2, S4, S6, S13
- F3 some: Orca closed its energy/depreciation request "not planned" (2026-10), "better left as a plugin"; its energy PR was closed unmerged. S2
- F4 pattern: Keeping filament prices in slicers is painful: preset must be copied before editing, no batch edit (25+ spools), no price per purchased spool. S5, S7
- F5 pattern: Re-keying slicer numbers into a sheet or calculator is the manual step for people quoting many parts; one user puts the saving at 5+ h a week. S6, S11, S14
- F6 pattern: After one part is costed, sellers still work out batches by hand: items per plate, setup per plate and per order, a part-filled last plate, a minimum order fee. S6, S12, S17
- F7 some: A per-design licence fee and design time spread over expected sales belong in unit cost. S12
- F8 pattern: A cost floor is not a price: sellers ask what the market pays, separate cost from profit, and lose small-item margin to marketplace fees. S11, S12, S13
- F9 pattern: Free calculators are a commodity (15+ found). Several match or exceed gcode upload, electricity, failure, fees and PDF quote with no account. S18-S26, S29
- F10 some: Competitors gate saved quotes, batch, multi-material, PDF, orders and inventory behind accounts or paid tiers. S21, S24, S27
- F11 some: Calculators disagree silently: failure on material+power only vs on everything, hidden 1.1x/1.3x multipliers, margin vs markup. S20, S21, S25
- F12 some: Binary .bgcode breaks cost tools: a Prusa MK4 owner fell back to text G-code and lost previews. This app has no .bgcode support (grep). S18, S30
- F13 pattern: Electricity is small; rough is enough (about ±20% accepted), and plug meters cannot help quote before printing. S3, S9, S31
- F14 some: Slicer totals can be wrong: Bambu "All Plates Stats" roughly doubled weight on multi-plate, multi-filament projects (reports dated Oct-Nov 2024). S32
- F15 single: Omni takes only length/density, price, time rate and markup: no power, failures, wear or fees. S19

## Candidates
- build: read .bgcode (print time and grams from its metadata) - F12. Not built.
- build: multi-plate 3MF: sum all or pick plates, show which was read - F6, F14. Partly: parser.js keeps only the heaviest plate, silently.
- build: items per plate, setup minutes per plate, finishing per item, part-filled last plate - F6. Partly: quantity and 1/5/10/25 breaks exist; labour is once per order.
- build (small): minimum order charge / per-order fee - F6. Partly: rush surcharge and once-per-order labour exist; no minimum.
- build (small): per-unit licence/royalty line and design minutes over N units - F7. Partly: BOM add-on and labour can stand in.
- change offer: show floors plainly (loses money / works for free / shop earns) - F8. Partly: break-even and profit per print hour exist.
- change offer: show the formula and what failure % applies to - F11. Partly: costed breakdown exists; README has the formula.
- change offer: do not lead with "free, no account"; lead with batch maths, records and inventory - F9, F10. Exists (features).
- consider: OrcaSlicer plugin that hands time and grams to the app, as distribution - F1, F3, F5. Not built; plugin API not checked.
- not do: smart-plug or per-phase electricity modelling - F13. Current watts x hours is enough.
- not do: rely on slicers adding costing to replace the app, or chase them on filament cost alone - F1, F3.

## Detail
### Slicers
- Orca: #571 asked for a SuperSlicer-style time cost (closed 2023-03; Orca has it). #3502 (2024-01, 25 comments) energy, depreciation, load/unload; PR #4392 (wattage, kWh, all-plates total) closed unmerged 2024-04; closed 2026-10-28. #17676 (open, 2026-11) rate and filament price only in Advanced mode. #1781 all-plates total.
- Bambu Studio: filament price only. #4272 power per kWh (open since 2024-06, 7 reactions); #3748 energy, labour, packaging; #9427 electricity; #12827 (open, 2026-10) per-spool price, hourly rate, multi-material, currency; #4754 cannot edit price on system preset; #11295 batch price edit (supporters into 2026-11); #13047 price in Filament Manager.
- PrusaSlicer: #3199 per hour/minute rate, 16 reactions, auto-closed 2026-09; #8531 wattage and kWh, 17 comments, closed; #12408 asks for the web calculator's electricity/upkeep/labour in the slicer; #14419 electricity; #6517, #2494 cost per object. Old issues being auto-closed ahead of 3.0.
- Cura: #9261 (open since 2021-02, 11 reactions) electricity; users print for others, invoice, retype into spreadsheets; third-party PowerCostPlugin posted 2023-10. #10283 base fee per order; #5647 cost per material; #8935 per object.
- Cura #9261 comment, 2021-07: retyping for many parts a day is "time-consuming" (S6).

### Calculator inputs
| Tool | Inputs beyond material+time | Gaps / errors |
|---|---|---|
| Prusa | gcode/bgcode, copies, 20% fails markup, W, kWh, prep/post labour, printer cost, payback, repair %, VAT, print/share | no marketplace fees, inventory; packaging only as "other" |
| Calc3DPrint | gcode+STL, power, failure, labour, depreciation, overhead, Etsy, shipping, presets, client PDF, offline, no account | closest twin to Print Pricer |
| printfarm.tools | channel (Square, cash, consignment, Etsy, Shopify), items per plate, split setup, finishing, price floors, per-printer-hour | failure on material+power only |
| 3dprintingcostcalculator.com | free; account saves quotes; paid batch, multi-material, PDF, orders, inventory | hidden material x1.1, machine x1.3 |
| 3dprintingcosts.com | STL/3MF/gcode, per-row waste, extra parts, VAT, PDF, share, embed, Excel, 5 languages | flat maintenance figure |
| print-calc.com | multi-filament, per-plate time/weight, purge %, monthly costs, payment fee, retail/wholesale, PDF, compare | ad funded |
| spoolquote, 3dprintcost.site | fees, qty; AMS waste, below-cost warnings, PDF, inventory, kanban, CRM | sheet $12; account |
| Omni | length/density, price/kg, hourly, markup | no power, failure, wear, fees |
- Also seen, not examined: buildcad.ai, resincalc, printcost.site, 3dprintpricingcalculator, uscalculators, creative3dp, printready3d, stlspecial, meshy. CNCKitchen spreadsheet (224 stars; 2017 issues: quote not live, currency stuck on euro).
- Google suggestions add: bambu, app free, google sheets, excel, and country names (UK, India, South Africa, Philippines): currency and spreadsheet demand.
- App Store: ratings are tiny (largest seen 52). 1-star 2026-05: could not delete a preset printer, few expense types, own Excel better. 1-star 2022-03: paid app lacking printers and PLA. 2026-11 GB review asks for PayPal invoices and praises quote/order/invoice calculation.
- One Product Hunt calculator launch drew no replies: distribution, not features, is the hard part (single, anecdote).

### Forum themes (Bambu, Prusa)
- 260689 (2026-10..12): built-in cost and price asked; wants time, cost apart from profit, data pulled without manual work; one reply says markets, not costs, set prices.
- 256018 (2026-07..12): small-batch seller, fixed setup time per order, minimum charge, 150 items at 24 a plate = 7 runs, last near empty; Etsy fees eat small items; licence fee per design. Three or more posters promote their own calculators.
- 36732: six home-grown methods; no benchmark for competitor pricing. 221025: Excel fed from printer SD over FTP plus smart plug. 106190: one user switched to Orca for the hourly price. 69530 (2024): per-part cost, logo PDF quotes, record of past pricing with print settings.
- Code check: calc.js applies failure % to the whole subtotal, labour included; shipping is outside the markup.

## Not reached
- Reddit: no threads surfaced by search; direct access blocked.
- https://all3dp.com/2/3d-printing-cost-calculator/ : 403, wanted the roundup list.
- Prusa forum threads "Cost Calculator isn't working on certain files" and "page fault": seen only in search results.
- https://makerworld.com/en/community/post/1834593 : 403, wanted comments.
- Prusa calculator blog reader comments (not rendered); YouTube comments (not tried).

## Sources
(all opened 2026-12-23)
- S1 https://github.com/OrcaSlicer/OrcaSlicer/issues/571 - time cost request - closed 2023-03
- S2 https://github.com/OrcaSlicer/OrcaSlicer/issues/3502 (PR /pull/4392) - cost features - 2024-01..2026-10
- S3 https://github.com/prusa3d/PrusaSlicer/issues/8531 - electricity - 2022
- S4 https://github.com/prusa3d/PrusaSlicer/issues/3199 (also /12408, /14419) - rate per time - 2019-2026
- S5 https://github.com/bambulab/BambuStudio/issues/4754 (also /11295, /13047) - price editing - 2024-2026
- S6 https://github.com/Ultimaker/Cura/issues/9261 (also /10283) - electricity, base fee - 2021-2023
- S7 https://github.com/bambulab/BambuStudio/issues/12827 - cost inputs - 2026-10
- S8 https://github.com/bambulab/BambuStudio/issues/3748 (also /4272, /9427) - 2024-2026
- S9 https://forum.bambulab.com/t/27716 - electricity in Studio - 2023-09..2025-03
- S11 https://forum.bambulab.com/t/feature-request-integrated-print-cost-selling-price-calculator/260689 - 2026-10..12
- S12 https://forum.bambulab.com/t/256018 - pricing a print job - 2026-07..12
- S13 https://forum.bambulab.com/t/106190 (also /36732) - 2023-2024
- S14 https://forum.bambulab.com/t/221025 - own Excel pipeline - 2026
- S15 https://github.com/OrcaSlicer/OrcaSlicer/issues/17676 - rate hidden in Advanced - 2026-11
- S17 https://www.printfarm.tools/tools/3d-print-cost-calculator - undated
- S18 https://blog.prusa3d.com/3d-printing-price-calculator_38905/ - undated
- S19 https://www.omnicalculator.com/other/3d-printing - undated
- S20 https://calc3dprint.com/ - undated
- S21 https://3dprintingcostcalculator.com - undated
- S22 https://3dprintingcosts.com - undated
- S23 https://print-calc.com/en - undated
- S24 https://3dprintcost.site - undated
- S25 uscalculators 3D print calculator (search result text) - undated
- S26 https://spoolquote.com - undated
- S27 Apple App Store listings and review feeds (ids 6757280580, 1518476783) - 2022-2026
- S29 https://github.com/CNCKitchen/3D-Printing-costs - 2017 issues
- S30 https://community.prusa3d.com/forum/english-forum-general-discussion-announcements-and-releases/prusa-3d-printing-price-calculator-does-not-calc-bgcode-files - 2024-04
- S31 https://blog.prusa3d.com/how-to-calculate-printing-costs_38650/ - undated
- S32 https://forum.bambulab.com/t/total-filament-not-calculating-correctly/106051 - 2024-10..11
