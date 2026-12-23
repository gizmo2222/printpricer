# Research brief: Print Pricer, full refresh, 2026-12-23

**Kind:** Software, apps and online services (read that section of `references/sources.md`). The thing
priced is a physical good (3D prints), so sellers' own voice lives in maker and marketplace-seller places.
**Product:** free static browser app, no account needed: drop a sliced `.gcode`/`.3mf`/`.stl` (or type
numbers) and get a costed quote: filament, electricity, machine wear, labour, packaging, shipping,
marketplace fees, VAT, margin. Data in `localStorage`; optional Firebase group sync via join code.
**Who:** hobbyists who sell prints (Etsy, eBay, markets, friends), side-hustle and small print farms
(1-20 printers), custom-order makers quoting customers. Buyer = user. Free; no revenue model today.
Found by word of mouth / search; no marketing yet. One maintainer (Nick).

## Already built (do not "discover" these)
G-code parse (Prusa, Orca, Bambu, Cura), sliced 3MF and `.gcode.3mf`, model-only 3MF and bare STL via a
geometry estimate, slicer cross-check warnings; multi-filament rows; printers with hourly rate and a
depreciation helper; electricity; failure %; labour; packaging; shipping; BOM add-ons; photos; marketplace
fee presets (Etsy, Etsy + offsite ads, eBay, Amazon, Shopify, custom); VAT % and currency symbol; quantity
pricing with 1/5/10/25 break table; rounding (.99 / whole); rush surcharge; monthly overhead per hour;
profit per print hour and break-even price; target price; spool inventory with run-out forecast, shortage
warning, location/vendor/purchase/dried dates, stock value, CSV spool import; maintenance reminders by
print hours; product catalog with spec sheets; archive of quotes with status (Draft..Paid), customer,
filters, CSV export, monthly dashboard; printed customer quote (number, validity, terms, customer);
shareable read-only quote link in the URL fragment; JSON backup/restore; group activity feed;
"files never uploaded" line. Planned: nothing (backlog empty).

## Last run (2026-11-08) said do not build
Live printer control / queues; customer upload portal with checkout; Etsy/Shopify order sync (OAuth);
AI price suggestions; live exchange rates; in-browser slicing; NFC tags; QR spool labels (revisit once
spools had locations - they now do); bundled filament DB; Spoolman connection; invoices/MRP; resin mode;
pricing API. Test whether each still holds.

## Questions to answer
1. After the costed quote, what do sellers still do by hand or in spreadsheets? What is the next gap?
2. Which segment (hobby seller, small farm, custom-order service) is worst served by free tools, and
   what does it need?
3. Why do people abandon pricing tools, and what makes some pay for one?
4. What do spool/inventory and small-farm users complain about that a local-first app could fix?
5. Do last run's "do not build" calls still hold (Etsy CSV order import, QR labels, material mismatch,
   resin, multi-plate 3MF)?
6. Positioning: is free + no account + local-first a real draw? Any distribution or revenue angle for Nick?

## Comparables (5 groups)
- Direct: MakerQuote/MakerOS, LayerMath, Spoolo, Profit Print, PrintPal (calc + Etsy), Calc3DPrint,
  Prusa price calculator, PolyQuote, Printforge CRM, any 2026 entrants.
- Adjacent: Stocksmith/Craftybase (maker COGS), Etsy fee/profit calculators, laser and CNC job costing,
  SimplyPrint, Bambu farm manager, Spoolman.
- Substitutes: spreadsheets (Etsy/Gumroad templates, Printables sheets), the slicer's own cost line,
  rules of thumb ($/g, 3-5x material), not pricing at all, service-bureau quotes as a benchmark.
- Classics: early Prusa/blog cost formulas, Thingiverse/Reddit spreadsheets, Shapeways pricing.
- Dead: Shapeways (2024 bankruptcy), OctoFarm, 3D Hubs marketplace, abandoned calculator sites/apps.

## Run choices (chained session, nothing asked)
Budget 45 workers, 40 planned: round one 17 Sonnet, round two 19 Sonnet (7 deeper, 12 gaps), round three only if the top ten moved,
check 3 Opus, writer 1 Opus. No Apify or paid tools. Notes in `docs/research/<angle>.md`.
Search the category and comparables; keep this project's unreleased details out of queries.
