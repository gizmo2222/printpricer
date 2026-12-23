# r3-multi-item-quotes: several different items on one quote

Model: Sonnet 5.6 (claude-sonnet-5-6). 2026-12-23. About 16 pages opened, about 25 web searches, a GitHub
issue sweep (147 calculator repos, 67 issues), 94 App Store reviews (12 calculator apps).

## Findings

- F1 (pattern) People do meet mixed or multi-part work: 7 independent people found. 4 are app or calculator
  users, 1 a forum feature request, 1 a print maker, 1 a buyer. S1 S2 S3 S4 S5 S6 S7
- F2 (single each) Situations: project of different pieces with one total (1); budget with many pieces (1);
  project with a material per imported file (1); per-file breakdown of a project (1); multi-item and batch
  quote (1); buyer wanting one quote for several files (1); maker sent about 15 small files (1). S1-S7
- F3 (pattern) None was a wedding or business order with several designs, and no source gave the share of
  orders that mix items. 4 of the 7 date from 2016-2024, 3 from 2025-2026. S1-S7
- F4 (some) Where it hurts most is small mixed orders against a setup fee: the 2016 maker declined an order of
  about 15 files, and replies went to per-file fees. A per-order fee or minimum is a separate feature. S7
- F5 (pattern) Rivals with several items on one quote: 3D Print Calc, printpaca, SlicerCost, MiniWebtool,
  BenchTare (prior notes), 3DCalc+. S8 S9 S10 S11
- F6 (single) 3DCalc+ added it in 2026 (v2.2, "several pieces in one budget"), after a 2025-12 review asked for
  projects. Later fixes: clear per piece, shipping once, material totals lost. S1 S9
- F7 (some) Models seen: a parts table (grams, time, qty per row; labour once per job: MiniWebtool), or
  "add to total" accumulating pieces with name and qty (3DCalc+). Not a cart or stored order. S8 S9
- F8 (single) 3DCoster does not do it: a quote points to one print job, despite a field named
  lineItemsSnapshot. S12
- F9 (single) No user complaint about how any rival handles fees or rounding across lines was found, other
  than 3DCalc+'s own fixes. S1 S9
- F10 (some) Without it people keep their own sum: a spreadsheet of files with time and weight (1, about
  reuse rather than quoting); a tool that kept only the last piece's grams was reported as a bug (1). S2 S13
- F11 (some) Neighbour trade, signs: a 2024 quoting thread splits between lump sum and line items (several
  posters each way; some warn customers then delete lines). No share of multi-item orders there. S14
- F12 (some) This app: one file per drop (main.js:108,119), one goods line "3D printed item" (share.js:161),
  labour and shipping counted once per order (calc.js:125), no order or quote-group record.

## Candidates

- Print or copy several archive entries as one quote (one line per entry, one total, shipping once). F1 F5 F7.
  Missing. Build this one if anything. M. No new stored field.
- Sum several dropped files into one job. F1 F2. Missing. S to M. No new field. Do only together with
  multi-plate summing (gap-near-twins F4), not as the answer to mixed orders.
- Stored quote lines (project with parts, edited and re-opened). F5 F6. Missing. L. Do not build now.
- Minimum order price or per-order fee. F4. Missing (rivals: gap-near-twins F7). Separate question.
- Not to do: a cart, an order record holding several jobs, a buyer-facing multi-file upload.

**Verdict: build only the archive-entry quote sheet (option 2), at low priority. Do not build stored lines.**
Confidence: low to medium that sellers will use it (7 voices, no frequency figure); fairly high that it needs
no stored field or rules change (read from code, not prototyped). Not building at all is defensible too.

## Detail

### Smallest version (option 2)
Tick two or more entries in the Archive, then "Quote selected" (print popup only at first).
- One line per entry: name, quantity, goods = breakdown.total - breakdown.shipping (same split as
  quotePayload, share.js:66). breakdown.shipping is stored (archive.js:515).
- Shipping once: take the largest of the selected entries' shipping (my choice; no source gives a rule).
- VAT: recompute on summed goods plus that shipping. Refuse mixed vatPct or currency symbol.
- Terms, validity, business block: from the newest entry. Refuse two different customer names.
- Marketplace fees are not part of the price (calc.js:159-165, taken from net), so nothing to recombine.
- Caveats: per-unit rounding was worked out with each entry's own shipping, so dropping shipping can leave
  lines not round. The dashboard still sums each entry including its own shipping. Nothing records that the
  entries were quoted together, and status stays per entry. Quantity break tables are left out.
- Leave the share link out at first: decodeQuote accepts a fixed v:1 shape and 16,384 characters
  (share.js:12, 102-150), so lines need a payload change.

### Options compared
| | 1: sum dropped files | 2: quote from saved entries | 3: stored lines |
|---|---|---|---|
| Buyer sees lines | no | yes | yes |
| Per-part quantity | no (one quantity multiplies all) | yes | yes |
| Per-part filament, spool deduction | rows merged, kept | per entry | yes |
| Saved as one quote with a status | yes, as one entry | no | yes |
| Situations of F2 it serves | 15 small files, project total | project total, breakdown, many pieces, one quote for all | all |
| New stored field | no (filament rows capped at 64 by rules) | no | yes, see below |
| Size | S to M | M | L |

Option 2 is tedious for the 15-file case: 15 stamps first. Option 1 handles it but loses part names.

Option 3 and rules: a new top-level archive field fails keys().hasOnly (firestore.rules:286-308). Extra keys
inside the `addons` or `breakdown` maps are not checked, so lines stamped at creation could avoid a rules
change; members can later change only `status`. The cost is editing, price breaks, CSV, share payload,
spool deduction and dashboard, not the rule.

### (a) Voices
1. 3DCalc+ Spain, 2025-12-15, 5 stars: "crear proyectos con diferentes piezas impresas". S1
2. 3DCalc+ Spain, 2026-10-26, 4 stars: "Al crear un presupuesto con muchas piezas" (total grams lost). S1
3. 3D Print Cost Calculator Pro, UK, 2024-01-12: "allowed to select for each file the material". S2
4. GitHub, 2022-04-19: "Is there a way to see the per file breakdown of a project?" S3
5. Bambu forum, 2026-10-06: asks for multi-item and batch pricing plus customer quotes; 1 of about 17
   posters raised it. S4
6. Hubs, 2016-12, buyer: could not get files "quoted togheter" (their spelling). S5 S6
7. Hubs, 2016-06, maker with a $10 startup fee, about 15 small files: "lumping all these files in one
   order". S7
Not counted: requests for multiple filaments (different need); about 3 reviews asking parts per plate;
threads about many copies of one part (Hubs 7325, 9666; Bambu 256018); Bambu 69530 (per-part quoting).
Two Bambu pricing threads read in full (18 and 16 posts) raised no mixed-item question.

### (b) Rivals
- 3DCalc+: add pieces to a budget, each with name and quantity, editable, client view with breakdown;
  "add to total" keeps printer, prices, profit, VAT and shipping; shipping once; minimum order and rounding
  in settings (v2.8). Source is the maker's version notes. S9
- MiniWebtool: parts table; material, power, wear and failure per part; labour minutes once; markup, fee,
  tax, rounding for the whole; no minimum or shipping seen. S8
- SlicerCost: maker's post, parts added to a quote list, FDM and resin; no replies. S10
- 3D Print Calc, printpaca, BenchTare: from gap-near-twins, not re-opened. S11
- 3DCoster: one job per quote. S12
- Printago (products of several parts) and SimplyPrint (one SKU to several models): search summaries only,
  no multi-item quote tool seen. FoxTrack, MakerQ: nothing found. Layers.app: not searched.

### (d) Neighbours
Sign shop thread, 2024-08, 20 posts: itemising is common enough to argue about; customers "may start removing
line by line items". It is about parts of one sign job, not several products. No engraving, embroidery or
sewing source with a frequency was found. S14

## Not reached
- https://community.etsy.com/t5/Etsy-Success/How-to-list-a-custom-order-of-several-items/td-p/26073800 and
  .../How-to-make-out-a-custom-order-of-multiple-items/td-p/15869517: 404 to WebFetch. The search summary
  says sellers use one custom listing at a bundle price; not verified, not counted.
- Reddit (refused): the likeliest place for order-mix posts and wedding orders.
- Etsy or seller data on items per order: none found. Prusa forum search: not run after its redirect.

## Sources
- S1 https://apps.apple.com/es/app/3dcalc/id6752701677 (reviews via iTunes feed) - App Store reviews -
  2025-12-15, 2026-10-26 - 2026-12-23
- S2 https://apps.apple.com/gb/app/id1518476783 (iTunes feed) - App Store review - 2024-01-12 - 2026-12-23
- S3 https://github.com/AndreasReitberger/3D-Print-Cost-Calculator/issues/2 - issue - 2022-04-19 - 2026-12-23
- S4 https://forum.bambulab.com/t/feature-request-integrated-print-cost-selling-price-calculator/260689 - feature request - 2026-10-06 - 2026-12-23
- S5 https://hubs.com/talk/t/multiple-upload/8477 - buyer thread - 2016-12 - 2026-12-23
- S6 https://hubs.com/talk/t/pricing-of-orders-with-multiple-copies/9666 - context - 2017-03 - 2026-12-23
- S7 https://www.hubs.com/talk/t/issues-with-startup-fee-and-multiple-files-in-one-order-thoughts/5877 -
  maker thread - 2016-06 - 2026-12-23
- S8 https://miniwebtool.com/3d-print-cost-calculator/ - rival page - undated - 2026-12-23
- S9 https://apps.apple.com/es/app/3dcalc/id6752701677 - listing and version history - 2026 - 2026-12-23
- S10 https://3dwithus.com/forum/topic/1879-slicercost-free-browser-local-3mf-gcode-3d-print-cost-calculator-client-quote-pdf-walkthrough-examples - maker's own post (SlicerCost) - undated - 2026-12-23
- S11 F:\dev\printpricer\docs\research\gap-near-twins.md F6 - earlier round - 2026-12-23
- S12 https://github.com/Waarangel/3dcoster (src/types.ts) - source code - 2026 - 2026-12-23
- S13 https://github.com/AndreasReitberger/3D-Print-Cost-Calculator-App/issues/6 - issue - 2023-05-18 -
  2026-12-23
- S14 https://signs101.com/threads/estimates-invoices.177705 - sign shop thread - 2024-08 - 2026-12-23
