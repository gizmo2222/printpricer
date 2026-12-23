# Competitor research: tools comparable to Print Pricer

Date: 2026-11-08. Phase 8 (Research) of the repo overhaul.

## Summary

Print Pricer already beats most free calculators on breadth. It parses G-code and sliced 3MF, falls back to a
geometry estimate, models marketplace fees, keeps a spool inventory with run-out forecasts, and syncs a group for
free. Paid seller tools (MakerQuote, LayerMath, Profit Print, Spoolo) lead in three places: the final price
(VAT, currency, quantity pricing, rounding), quote handling (numbering, validity, status, customers, invoices),
and business views (dashboards, maintenance reminders). Farm managers and instant-quote platforms solve different
problems (live printer control, customer upload portals) that need a server, so they are out of scope. The best
next builds are small, local changes to `calc.js`, `archive.js`, `filaments.js` and `storage.js`: VAT and a
currency symbol, quantity pricing, a full JSON backup, a fuller customer quote, and a spool-shortage check.

## Method

- Six researchers each covered one market segment: web calculators, slicers, seller tools, farm management,
  instant-quote platforms, and filament inventory.
- They logged 67 tool entries. Six tools appear in two segments (Calc3DPrint, PolyQuote, MakerQuote,
  SimplyPrint, the Gumroad/Etsy spreadsheets, Bambu Studio), so about 61 distinct tools.
- Prices were read from vendor pages, app store listings or, where marked, third-party pages on 2026-11-08.
  Prices change. Where a vendor page was not read, the table says so.
- Several pages returned 403 or could not be fetched (Simplify3D forum, Capterra, Timbrica, a Cura plugin thread).
  Claims from those rest on search snippets and are marked as such.
- A feature counts as "already in Print Pricer" if `README.md` or the current code has it. The app already has
  per-field `data-hint` tooltips, a customer-facing printable quote that hides margin, and marketplace fees applied
  to the total including shipping, so those are not recommended again.

---

## 1. Landscape

### 1.1 Web calculators

| Tool | What it is | Price | Source |
|---|---|---|---|
| Prusa price calculator | Vendor calculator. G-code upload, filament, power, labour, machine payback and repairs, VAT, share link | Free | [1][2][3] |
| PrintPal cost calculator | Form on an AI image-to-3D site. Wear from printer lifespan hours, failure rate | Platform: Free, Pro $10/mo, Studio $25/mo, teams from $4/seat/mo | [4][5] |
| Omni Calculator | Material, labour, markup. Weight from length, diameter and density. Shows its formula | Free (per roundups) | [6][2][3] |
| Calc3DPrint | Solo-maker tool. Local G-code parse, monthly overhead per hour, presets, client and internal PDF quotes, Etsy estimate | Free | [7][8][56] |
| 3D-Print-Cost-Calculator (3DPCC) | MIT, no build step, localStorage. Regional power presets, consumable alerts, charts, JSON import/export | Free (MIT) | [9] |
| 3dpcalc | MIT. Price per gram and per hour, power rate from a bill, SLA support, PDF export | Free (MIT) | [10] |
| hiptool | G-code drop, wear, failure allowance, suggested price. States the file is never uploaded | Free | [11] |
| Timbrica | Cost from STL/OBJ volume (page not fetched; search results only) | Not published | [12] |
| MakerShop | STL plus infill and layer height. Bed adhesion and setup fee lines (own site not fetched) | Free (per roundup) | [2][3] |
| 3D Print HQ | Beginner calculator with hover help, Excel export (own site not fetched) | Free; about $6 spreadsheet (roundup) | [2][3] |
| 3D Printer Cost Calculator (iOS) | Freemium app. Batch costing, rounding rules, inventory in premium | $4.99/quarter, $9.99/year, $29.99 lifetime | [13] |
| 3D Print Cost Calculator (Chrome) | Offline extension, 18 currencies, length or weight input | Not published; 32 users | [14] |
| PolyQuote | Pricing REST API and Google Sheets formula, GBP/USD/EUR, five marketplace fee models | Free 200 calls/mo; from GBP 8/mo for 5,000 calls | [16][45][55][63] |
| Gumroad/Etsy spreadsheets | Google Sheets and Excel templates | $0+ to $9.99 (snippets, unconfirmed) | [17][18][58][59][60] |
| Bambu Studio / MakerWorld add-ons | Slicer cost field plus community desktop app and MakerWorld extension | Free | [19][20][21] |

Most free calculators are single-job forms with no saved data. The better ones parse G-code locally
(Calc3DPrint, hiptool) or show their formula (Omni). 3DPCC is the closest in build style: plain browser app, no
build step, localStorage. None of them parse 3MF, keep a spool inventory with forecasts, or sync a group.

### 1.2 Slicers

| Tool | What it is | Price | Source |
|---|---|---|---|
| PrusaSlicer | Cost per kg and density per filament. Reports total cost and weight; exposes them as placeholders; wipe tower cost split out | Price page not read | [22][23][24] |
| OrcaSlicer | Price per kg, and per one thread a price-per-time field. Footer writes filament cost, weight and time | Price page not read | [20][25][26][27] |
| Bambu Studio | Filament cost only; electricity fields requested since 2023. 3MF stores used_g and used_m per filament | Price page not read | [28][20][29][30] |
| UltiMaker Cura | Spool cost and spool weight give cost per metre. Header has `;TIME:` and metres only | Price page not read | [31][32][33][34][35] |
| Simplify3D | Commercial slicer. Build stats include material cost (forum pages 403, snippets only) | Price page not read | [36][37][38] |
| ideaMaker | Post-slice summary with time, filament and estimated price | Price page not read | [39][40] |
| Creality Print | Weight, length and cost; one user reports the estimate is unreliable | Price page not read | [27] |
| SuperSlicer | PrusaSlicer fork; cost fields assumed, not verified | Price page not read | [23] |

Every slicer costs filament only. None include electricity, labour, packaging, fees or margin, and users keep
asking for electricity fields [28][20]. Their value to Print Pricer is the data they already write into the file:
total cost, weight and time lines that a parser can read and cross-check.

### 1.3 Seller tools

| Tool | What it is | Price | Source |
|---|---|---|---|
| MakerQuote | Web SaaS. Cost calculator, AI price hints, quotes from catalogue, shareable links, quote to invoice, clients, maintenance logs, inventory, dashboard, 18+ currencies | Free (1 printer, 5 quotes); PRO EUR 7.99/mo | [42][43][61] |
| LayerMath | Calculator plus Pro. Failure rate, overhead, VAT, Etsy/eBay/Amazon fees, G-code import, batch, break-even, Etsy order sync | Free (includes batch pricing and G-code import); Pro GBP 9/mo, 30-day trial (saved quotes, sync, Etsy sync, inventory) | [44][62][45] |
| Stocksmith (was Craftybase) | Maker inventory and cost of goods. Multi-level recipes, order sync, QuickBooks. Nothing 3D-specific | Pro from $20/mo to Growth $291/mo annual or $349/mo monthly | [46][47][64] |
| Profit Print (iOS) | Filament or resin, fees, tax, discounts. Quote status Draft to Paid, invoices, profit goal tracker | Pro $4.99/year or $19.99 lifetime | [48][49] |
| Spoolo (iOS) | Spool inventory with 2,000+ colour catalog, NFC tags, calculator with five marketplaces, profit per hour | $1.99/mo or $9.99/year; free tier 1 spool | [50] |
| Printforge CRM | Shop CRM. STL/G-code costing, branded quotes and invoices, customer timeline, kanban, Shopify/Stripe/Xero | From A$9 (Capterra); tiers unverified | [51][52][53] |
| 3D Print Quote Calculator (Shopify) | Customer uploads STL/OBJ/3MF and checks out. Launched May 2026 | Free (50 quotes/mo); $2.99, $12.99, $29/mo | [54] |
| PrintPal Etsy Profit Calculator | Etsy fee model with shipping fee, monthly profit and effective hourly rate | Free | [57] |
| Calc3DPrint, PolyQuote, spreadsheets | See 1.1 | See 1.1 | [7][16][58] |

The direct competitors are cheap (EUR 7.99, GBP 9, a few dollars a year) and cap their free tiers hard: 5 quotes
on MakerQuote [43], 1 spool on Spoolo [50], saved data behind Pro on LayerMath [44]. Review counts are tiny:
Profit Print has 2 ratings averaging 2.0 [48], Spoolo one rating of 1.0 [50], Printforge no Product Hunt
reviews [52].

### 1.4 Farm management

| Tool | What it is | Price | Source |
|---|---|---|---|
| SimplyPrint | Cloud farm manager: queue, AutoPrint, filament manager, API, AI detection. Shop integration not yet released | Free (2 printers); Basic $5.99/mo; Pro $9.99/mo; Print Farm $39.99/mo; Enterprise $299/mo | [65][66][67][68] |
| Printago | Order-to-print: imports Shopify, Etsy, eBay and other orders, matches SKUs, routes jobs. Maintenance tracker, REST API, MCP server | Per production slot; first slot free; amounts not published | [69][70][71][66][67] |
| 3DPrinterOS | Cloud print management for schools and enterprise; job approval, user balances | Premium $19/mo (2 printers); others by quote | [72][73][74] |
| AutoFarm3D (3DQue) | Per-printer SaaS with auto-ejection, AI detection, filament drawdown, maintenance | Lite about $9.99-12.99/mo; full $29.99-39.99/printer/mo (third-party) | [75][76][77] |
| Bambu Farm Manager | Free Windows fleet tool for Bambu: queue, batch actions, 30-day utilisation charts | Free | [78] |
| FDM Monster | AGPL farm server for OctoPrint, Moonraker, Prusa-Link, Bambu | Free | [79][80][81][82] |
| OctoFarm | AGPL manager for many OctoPrint instances, filament tracking | Free | [83] |
| Repetier-Server | Self-hosted server with queue; perpetual licences | Free (2 printers); Lite EUR 29.99; Pro EUR 59.99 one-time (could not verify; [84] returned 404 on re-check) | [84][85] |
| Obico | AI failure detection, hosted or self-hosted | $6.99/mo annual or $8.99/mo monthly; +$2/printer | [86][87] |
| FilaOps | Self-hosted ERP: quotes, sales orders, MRP, BOM cost rollup, margin-based price suggestions | Free to self-host (BSL 1.1); PRO not priced | [88][68] |
| 3DPBOSS | Shop software: FDM and SLA calculators, leads, orders, invoicing | $49-$139 one-time (third-party) | [89][68] |

These tools control printers and route jobs. Almost none publish a cost or margin model. What transfers to Print
Pricer is the bookkeeping around the machines: hours-based maintenance reminders, utilisation charts, and
per-user cost attribution.

### 1.5 Instant-quote platforms

| Tool | What it is | Price | Source |
|---|---|---|---|
| DigiFabster | Storefront and widget for shops. Quotes on support, infill, volume, quantity discounts, lead time | Growth + Marketing $990/mo annual; others not shown; 0.99-4.99% processing | [90][91][92][93] |
| AMFG | Quoting plus MES. Geometric estimating, DfM checks, PDF quotes, Stripe, order tracking | Not published; onboarding fee | [94] |
| 3YOURMIND | Enterprise scriptable pricing engine | Not published; Capterra shows EUR 10,000 start (unverified) | [95][96][97] |
| Authentise | AM MES with RFQ Responder billed by quote volume | Flows from $2,500/mo; RFQ Responder from $1,180, plus setup | [98][99] |
| Castor (Siemens) | AM suitability and cost against conventional manufacturing | Not published | [100][101][102] |
| Craftcloud | Price comparison across bureaus, location-aware | Free for customers | [103][104][105] |
| Treatstock | Marketplace; total = model + manufacturing + shipping + service fee | Not published | [106][107] |
| Xometry | Geometry-based instant quote with lead-time pricing | Free to quote | [108][109][110] |
| Hubs (Protolabs Network) | Instant quote, DfM feedback, 30-day price lock, quote versions | Free to quote | [111][112][113] |
| JLC3DP | Instant quote including shipping; publishes a generic cost formula | Parts from $0.30 | [114][115][116] |
| Shapeways | Bureau pricing on material volume, machine volume and bounding box (dated sources) | Not published | [117][118][119] |
| PCBWay | Online quote with quantity tiers (thresholds not public) | Not published | [120][121] |
| MakerQuote / MakerOS | See 1.3; MakerOS is an older embeddable quoting back end | See 1.3 | [42][122] |

These serve shops that take uploads from strangers and charge on volume and lead time. The engines and portals
need servers and payment handling. Two ideas carry over cheaply: quantity-break tables and a rush surcharge.
Price validity dates (Hubs [111]) also fit.

### 1.6 Filament inventory

| Tool | What it is | Price | Source |
|---|---|---|---|
| Spoolman | Self-hosted spool server. Auto usage via Moonraker/OctoPrint, community filament DB, QR labels, REST API | Free (MIT) | [123][124][125][126][127] |
| SimplyPrint Filament Manager | Cloud spool manager. AMS RFID sync, G-code usage deduction, NFC/QR, dried tracking, locations | Free (50 spools); $5.99/mo or $57.50/year | [128][129][130][131][132][133] |
| OctoPrint SpoolManager | Plugin. Spool records, multi-tool, QR scan, CSV import/export, MQTT events | Free (AGPLv3) | [134][135][136][137] |
| OctoPrint Filament Manager / Spoolman plugin | Older plugin (abandoned) and a Spoolman bridge that warns before printing if the spool is short or the material differs | Not published | [138][139][135] |
| Bambu AMS (RFID) | Printer-side remaining-length estimate for official spools | Bundled with hardware | [140][141][142][143][144] |
| OpenSpool | Open NFC tag format (type, colour, brand, temps) and ESP32 reader | Not published | [145][131][146][147] |
| Filamio | Cloud inventory with stock value, location and QR labels (snippets only) | Free version; paid tiers not seen | [148][149] |
| Filament Tracker, FilaMan, FilaTrack | Phone and web trackers; FilaTrack imports from PrusaSlicer | Tracker $2.99/mo or $7.99/year; others not published | [150][151][152] |

The strong tools deduct usage automatically from the printer, which a static page cannot do. The rest is data
entry polish: locations, dried dates, labels, import paths and stock value. Weighing is the reliable fix for
drift; AMS estimates are reported as rough or stuck [140][141].

---

## 2. What competitors do better

### Cost model

- **VAT or sales tax on the final price.** Prusa [1], LayerMath [44], MakerQuote [42], Profit Print [48] and
  PolyQuote [55] have it. Print Pricer's formula has no tax line.
- **Currency.** Prusa supports about 158 currencies [1], MakerQuote 18+ [43], the Chrome extension 18 [14],
  PolyQuote live FX [55]. Print Pricer prints a hard-coded `$` in `printQuote`.
- **Quantity and batch pricing.** LayerMath [44], Profit Print [48], Spoolo [50] and the iOS calculator [13] price
  batches. DigiFabster [91], PCBWay [120] and Hubs [111] show quantity-break prices. Print Pricer prices one unit.
- **Machine depreciation as its own input.** Prusa uses printer cost, return period and repairs [1]; PrintPal uses
  lifespan hours [4]; 3DPCC [9] and Calc3DPrint [7] list depreciation. Print Pricer folds this into a hand-set
  hourly rate per printer.
- **Monthly overhead spread over print hours.** Calc3DPrint [7]; overhead also appears in LayerMath [44] and
  MakerQuote [42].
- **Profit per hour and break-even.** Spoolo [50], PrintPal's Etsy tool [57] and LayerMath [44].
- **Rounding and rush pricing.** Rounding rules in the iOS calculator [13]; lead-time pricing in DigiFabster [91],
  Xometry [110] and Hubs [111].
- **Etsy edge cases.** PrintPal models the same Etsy listing, transaction and payment figures as Print Pricer and
  flags the 15% offsite ads fee as a separate case [57].
- **Electricity help.** Regional rate presets (3DPCC [9]), rate from a bill (3dpcalc [10]), heat-up phase
  (LayerMath [44]).
- **Finishing and support as named lines.** DigiFabster [91] and Craftcloud [104] price support and finishing;
  PrusaSlicer splits out wipe tower cost [22].
- **Resin.** 3dpcalc [10], Profit Print [48] and 3DPBOSS [68] handle SLA.

### Input and parsing

- **Length plus density input.** Omni [6] and the Chrome extension [14]. Cura works from spool cost and spool
  weight to give cost per metre [31].
- **Estimate from STL or OBJ.** Timbrica [12], MakerShop [2] and the Shopify quote apps [15][54]. Print Pricer's
  geometry estimate only reads 3MF.
- **Slicer cost lines.** PrusaSlicer writes total cost and weight [22][24], an Orca fork writes them in the G-code
  footer [26], Bambu stores used_g per filament [29][30]. Users report wrong slicer figures [23][27], so a
  cross-check has value. Cura headers can be mangled by other tools [41][34].

### Quoting and customer output

- **Quote numbering, validity and terms.** Calc3DPrint adds customer details, a validity period, payment
  instructions and terms [7]. Hubs locks prices for 30 days [111]. MakerQuote auto-numbers invoices [42].
- **Shareable quote link.** MakerQuote [42], Prusa [1] and Omni [6].
- **Quote status pipeline.** Profit Print runs Draft, Sent, Accepted, Printed, Paid [48]. Printforge has a kanban
  [51][52]; AMFG tracks orders with custom statuses [94].
- **Customer records.** MakerQuote [42] and Printforge [51][53]. Print Pricer has a free-text notes field.
- **Quote to invoice.** MakerQuote [42], Profit Print [48], Printforge [51].
- **Quote versions side by side.** Hubs [112].
- **DfM and printability warnings.** Hubs [113] and AMFG [94].
- **Customer upload portals.** DigiFabster [90][91], AMFG [94], the Shopify apps [15][54], Printago (coming
  soon) [70].

### Inventory

- **Automatic usage from the printer.** Spoolman [123], SimplyPrint AMS sync [130], SpoolManager [134].
- **Filament database.** Spoolman's community DB [123]; Spoolo's 2,000+ colour catalog [50].
- **Labels and tags.** QR labels in Spoolman [123], SimplyPrint [128] and Filamio [148]. NFC in SimplyPrint [131],
  OpenSpool [145] and Spoolo [50]; Bambu tags are signed and cannot be written by users [144].
- **Pre-print shortage check.** The OctoPrint Spoolman plugin warns if the spool lacks material or the type does
  not match the G-code [138].
- **Spool metadata.** Location, tags and dried marks in SimplyPrint [128]; purchase info and first/last use in
  SpoolManager [134].
- **Import and export.** SpoolManager CSV [134], SimplyPrint's import from SpoolManager [133], 3DPCC JSON [9].
- **Stock value.** Filamio [148] and Spoolo [50].
- **Weight correction.** SimplyPrint has weight adjustment [128]; AMS drift threads show why it matters [140][142].

### Farm and operations

- **Maintenance by hours.** Printago [70], AutoFarm3D [75], MakerQuote [42], 3DPCC consumable alerts [9].
- **Utilisation charts and dashboards.** Bambu Farm Manager [78], MakerQuote [42], LayerMath [44], Profit Print's
  monthly goal [48].
- **Job queue.** SimplyPrint [65], Repetier-Server [84], Bambu Farm Manager [78], 3DPrinterOS [72].
- **Per-user cost attribution.** 3DPrinterOS user balances [72]; Printago per-user billing [70].
- **Order import with SKU matching.** Printago [70][71], AutoFarm3D [75], FilaOps [88]; LayerMath syncs Etsy
  orders [44].
- **Catalog-wide repricing to a margin.** FilaOps [88].

### Integrations

- **API and spreadsheets.** PolyQuote [16][55], Spoolman REST [123], SimplyPrint API [65], Printago REST and MCP
  [70].
- **Accounting.** Stocksmith to QuickBooks [46]; Printforge to Xero and Stripe [51].
- **Home and printer software.** Spoolman to Klipper UIs and Home Assistant [123][124].

---

## 3. Where Print Pricer is ahead or different

- **Parsing.** It reads G-code from Prusa, Orca, Bambu and Cura, sliced 3MF, `.gcode.3mf`, and model-only 3MF via
  a geometry estimate. Calc3DPrint and hiptool parse G-code only [7][11]; MakerQuote mentions no parsing [42];
  LayerMath lists G-code import [44].
- **Marketplace fees for free.** Etsy, eBay, Amazon, Shopify and custom presets. LayerMath covers three
  marketplaces [44]; PolyQuote's five sit behind an API key [16].
- **Spool run-out forecast.** A 30-day burn rate from the archive. None of MakerQuote [42], LayerMath [44] or
  Spoolo [50] mention one.
- **Group sync with no tier limits.** LayerMath puts sync behind Pro [44]; Spoolman has no authentication [124];
  SimplyPrint caps free spools at 50 [129]; MakerQuote's free tier keeps 5 quotes [43].
- **Product catalog with BOM, photos and printable spec sheets**, plus a customer quote that hides margin.
- **Static and local-first.** No account needed; files parse in the browser.
- **Different by design.** No printer control, no customer portal, no invoices, FDM only, one currency. It also
  has no independent reviews, like most tools here.

---

## 4. Ranked features worth building

Ranked by value to a small 3D-print seller, divided by effort, weighted by fit with the constraints: plain ES
modules, no build step, static hosting, localStorage plus optional Firestore group sync, no server, one
maintainer.

Two constraints apply to many rows:

- **Rules.** Every Firestore schema in `firestore.rules` uses `keys().hasOnly([...])` (`validSpool`,
  `validPrinter`, `validProduct`, `validArchive`, `validSettings`). A new stored field needs a rules change, a
  rules test, and the deploy order in `docs/RULES-REVIEW.md` (app first, then rules).
- **New files.** A new JS file must be added to the hand-kept list in `deploy.yml`. Prefer existing modules.

| Rank | Feature | Seen in | Value | Effort | Fit notes |
|---|---|---|---|---|---|
| 1 | VAT/sales tax % and a currency symbol setting | Prusa [1], LayerMath [44], MakerQuote [42][43], Profit Print [48] | High | S | `state.js`, `calc.js`, `utils.fmt`, `printQuote`. Rules: `validSettings` |
| 2 | Quantity pricing: per-unit price for N units with setup and labour spread, and a 1/5/10/25 break table on the quote | LayerMath [44], Profit Print [48], Spoolo [50], DigiFabster [91], Hubs [111], PCBWay [120] | High | M | `calc.js`, `archive.js`. Rules: `validArchive`, `validProduct` |
| 3 | Full JSON backup and restore of all collections, plus CSV spool import | 3DPCC [9], SpoolManager [134], SimplyPrint [133], Spoolman [123] | High | S | `storage.js`, Defaults pane. No rules change; restore in a group goes through `seedGroupCollection` |
| 4 | Quote number, validity date, payment terms and customer block on the printed quote | Calc3DPrint [7], Hubs [111], MakerQuote [42] | High | S | `archive.js` `printQuote`, Business block in Defaults. Rules: `validSettings` for terms |
| 5 | Spool shortage and material-mismatch warning on filament rows | OctoPrint Spoolman plugin [138] | Medium-high | S | `filaments.js`; data already there. No rules change |
| 6 | Quote status (Draft, Sent, Accepted, Printed, Paid) and a customer field on archive entries, with a filter | Profit Print [48], MakerQuote [42], Printforge [51][52] | High | M | `archive.js`. Rules: `validArchive`; archive update is owner-only today, so members could not change status without a rules change |
| 7 | Profit per print hour and break-even price on the breakdown | Spoolo [50], PrintPal Etsy [57], LayerMath [44] | Medium | S | `calc.js`, two `bd-*` cells. No rules change |
| 8 | Depreciation helper on the printer form: price, lifetime hours, yearly repairs to hourly rate | Prusa [1], PrintPal [4], 3DPCC [9] | Medium | S | `printers.js` form fills `hourlyRate`; store nothing new to avoid a rules change |
| 9 | Monthly fixed costs to an hourly overhead line | Calc3DPrint [7], LayerMath [44] | Medium | S | `calc.js`, Defaults. Rules: `validSettings` |
| 10 | Price rounding (for example to .99 or whole units) and a rush surcharge % | iOS calculator [13], DigiFabster [91], Xometry [110], Hubs [111] | Medium | S | `calc.js` after margin. Rules: `validSettings` |
| 11 | Etsy offsite ads 15% toggle | PrintPal Etsy [57] | Medium for Etsy sellers | S | `state.js` `MARKETPLACE_PRESETS`, `computeFees`. Rules: `validSettings` |
| 12 | "Files are read on this device and never uploaded" line on the dropzone | hiptool [11], Calc3DPrint [7] | Low-medium | S | `index.html` only. Trust signal next to cloud sync |
| 13 | Archive dashboard: monthly revenue, net, margin, hours and kWh per printer | MakerQuote [42], LayerMath [44], Profit Print [48], Bambu Farm Manager [78] | Medium | M | Inside `archive.js` or a new module (needs `deploy.yml` entry). Inline SVG bars, no chart library |
| 14 | Maintenance reminders by print hours per printer | Printago [70], AutoFarm3D [75], MakerQuote [42], 3DPCC [9] | Medium | M | `printers.js`; hours summed from archive by `printerId`. Rules: `validPrinter` |
| 15 | Spool location, dried date, purchase date and vendor; stock value total | SimplyPrint [128], SpoolManager [134], Filamio [148], Spoolo [50] | Medium | S-M | `spools.js`. Rules: `validSpool` |
| 16 | Geometry estimate from bare STL | Timbrica [12], MakerShop [2], Shopify apps [15][54] | Medium | M | `parser.js` reuses `meshVolumeMm3`; binary and ASCII STL reader. No rules change |
| 17 | Shareable read-only quote link, encoded in the URL fragment | MakerQuote [42], Prusa [1], Omni [6] | Medium | M | New hash route in `main.js`. Fragment is not sent to the server. Customer name in a link is a privacy trade-off; leave it out by default |
| 18 | Cross-check against the slicer's own cost and weight lines; warn on implausible header values | PrusaSlicer [22][24], Orca fork [26], Bambu 3MF [29][30], Cura [34][41] | Low-medium | M | `parser.js` returns slicer figures; `main.js` `handleFile` toasts a mismatch. No rules change |

### How the top five would work here

**1. VAT and currency.** Add `vatPct` and `currencySymbol` to `defaultSettings` in `state.js` and two inputs in
the Defaults business block. In `calc.js` `recalc`, add VAT after margin and shipping as its own `bd-vat` row and
show both net and gross. Marketplace fees should keep using the gross price the buyer pays. Give `utils.fmt` an
optional symbol and replace the literal `$` in `printQuote`, `printSpecSheet`, `printProductCatalog` and the CSV
headers. Add both keys to `validSettings` in `firestore.rules` with a rules test, and ship app first, rules second.

**2. Quantity pricing.** Add a quantity input to the Estimate sheet (an `addons` field). In `recalc`, scale
filament, electricity and machine time by N. Count labour minutes, packaging and BOM setup items once, or per
unit, as a per-line choice. Show the per-unit price beside the total. `printQuote` gets an optional break table
(1, 5, 10, 25) built by calling the same cost function with each N, so the maths lives in one place. Store
`quantity` in archive entries and products; that touches `validArchive` and `validProduct`.

**3. JSON backup and restore.** In `storage.js`, add `exportAll()` that writes settings, spools, printers,
products and archive into one JSON file through `utils.downloadFile`, and `importAll(file)` that validates shapes,
shows counts, and replaces or merges after a confirm. In a group, restore writes through the existing savers so
`pushDiff` sends only changed documents. A CSV spool import in `spools.js` maps name, material, colour, cost/kg
and grams, which also covers migration from SpoolManager CSV [134]. This protects users whose only copy lives
in one browser's `localStorage`.

**4. Fuller customer quote.** `printQuote` in `archive.js` already hides margin. Add a quote number (a counter
in settings, or the archive `id` shortened), a "valid until" date (date + N days from a Defaults setting),
payment terms text, and an optional customer name and contact block. Keep `<\/script>` escaped in the popup HTML.
Terms and validity days go in `validSettings`; per-quote customer fields wait for rank 6.

**5. Spool shortage check.** In `filaments.js` `renderFilaments`, when a row is linked to a spool through
`findSpoolByName`, compare row grams with `remainingGrams` and add a warning class and text when grams exceed
stock. When the parser returns a material type (Cura and 3MF often do), compare it with the spool's `material` and
warn on a mismatch. `stampAndArchive` can show the same warning before it deducts. Nothing new is stored.

---

## 5. Not worth building (and why)

- **Live printer control, queues and failure detection** (SimplyPrint [65], Printago [70], Obico [86]). Needs
  device connections and a server, and the field is crowded.
- **Customer upload portal with checkout** (DigiFabster [91], Shopify apps [15][54]). Needs payments, server-side
  price re-checks and abuse handling. Firebase alone is not enough.
- **Etsy or Shopify order sync** (LayerMath [44], Printago [71]). OAuth needs server-side secrets. A CSV import of
  an Etsy order export could come later.
- **AI price suggestions** (MakerQuote [42]). Needs a paid model API and a server key. Rank 7 and a target
  margin cover most of it.
- **Live exchange rates** (PolyQuote [55]). Needs a third-party API. A fixed symbol, or a manual rate, is enough.
- **In-browser slicing** (Shopify 3DPrint's PrusaSlicer analyses [15]). Too heavy without a build step. The
  geometry estimate, plus STL at rank 16, covers rough quotes.
- **NFC tags** (OpenSpool [145], SimplyPrint [131]). Web NFC works only on Android Chrome, needs hardware, and
  Bambu tags cannot be written [144].
- **QR spool labels** (Spoolman [123]). Needs a QR library from a CDN and a hash route. Low value until spools have
  locations (rank 15). Revisit then.
- **Bundled filament database** (Spoolman DB [123], Spoolo [50]). Licence and upkeep cost for one maintainer.
- **Read-only Spoolman connection** (Spoolman [124], OctoPrint Spoolman plugin [138]). Spoolman has no
  authentication and would need CORS opened on a home network. Narrow audience.
- **Invoices, MRP, multi-level recipes** (MakerQuote [42], FilaOps [88], Stocksmith [46]). Accounting scope with
  tax rules per country. Rank 4 covers the quote side.
- **Resin mode** (3dpcalc [10]). A second material model and parser path for a different audience.
- **Pricing API or Sheets endpoint** (PolyQuote [16]). Needs a server. The existing CSV exports and rank 3 cover
  spreadsheet use.

---

## 6. Sources

All accessed 2026-11-08.

Web calculators

1. Prusa 3D printing price calculator - https://blog.prusa3d.com/3d-printing-price-calculator_38905/ - accessed 2026-11-08
2. SelfCAD, 3D printing cost calculator roundup - https://www.selfcad.com/blog/3d-printing-cost-calculator - accessed 2026-11-08
3. eufyMake, 3D printing cost calculator guide - https://www.eufymake.com/blogs/buying-guides/3d-printing-cost-calculator - accessed 2026-11-08
4. PrintPal 3D print cost calculator - https://printpal.io/tools/3d-print-cost-calculator - accessed 2026-11-08
5. PrintPal pricing - https://printpal.io/pricing - accessed 2026-11-08
6. Omni Calculator, 3D printing cost - https://www.omnicalculator.com/other/3d-printing - accessed 2026-11-08
7. Calc3DPrint - https://calc3dprint.com/ - accessed 2026-11-08
8. Calc3DPrint on Product Hunt - https://www.producthunt.com/products/calc3dprint - accessed 2026-11-08
9. 3D-Print-Cost-Calculator (PrintCost), GitHub - https://github.com/8bits1beard-io/PrintCost - accessed 2026-11-08
10. 3dpcalc, GitHub - https://www.github.com/jkga/3dpcalc - accessed 2026-11-08
11. hiptool 3D print cost calculator - https://hiptool.pages.dev/3d-print-cost-calculator - accessed 2026-11-08
12. Timbrica 3D filament calculator - https://timbrica.com/en/3d-filament-calculator - accessed 2026-11-08
13. 3D Printer Cost Calculator, App Store - https://apps.apple.com/us/app/id6444106268 - accessed 2026-11-08
14. 3D Print Cost Calculator, Chrome Web Store - https://chromewebstore.google.com/detail/eobnonjjiidheofeblbfciloalfoalen - accessed 2026-11-08
15. 3DPrint: 3D Print Calculator, Shopify App Store - https://apps.shopify.com/3d-print - accessed 2026-11-08
16. Polyform Prints, live 3D print pricing in Google Sheets (dev.to) - https://dev.to/polyformprints/how-to-get-live-3d-print-pricing-in-google-sheets-with-one-formula-25gd - accessed 2026-11-08
17. Simple Costing Worksheet, Gumroad - https://venitb2b.gumroad.com/l/simple-costing - accessed 2026-11-08
18. 3DWithUs forum, real cost of 3D prints - https://3dwithus.com/forum/topic/1295-how-do-you-calculate-the-real-cost-of-your-3d-prints/ - accessed 2026-11-08
19. Bambu Lab forum, integrated cost and selling price calculator request - https://forum.bambulab.com/t/feature-request-integrated-print-cost-selling-price-calculator/260689 - accessed 2026-11-08
20. Bambu Lab forum, cost calculation filament, time, energy - https://forum.bambulab.com/t/cost-calculation-filament-time-energy-consumption/106190 - accessed 2026-11-08
21. Print Cost Estimator extension, ChromeBoard - https://chromeboard.com/extension/print-cost-estimator-for-eiaemddefdhleghoonhhkggenpccpfik - accessed 2026-11-08

Slicers

22. Prusa help, list of placeholders - https://help.prusa3d.com/article/list-of-placeholders_205643 - accessed 2026-11-08
23. Prusa forum, PrusaSlicer cost calculation looks off - https://forum.prusa3d.com/forum/prusaslicer/love-prusaslicers-cost-calculation-feature-but-something-is-way-off - accessed 2026-11-08
24. Prusa forum, slicing info from the command line - https://forum.prusa3d.com/forum/prusaslicer/how-to-get-slicing-info-from-the-command-line/ - accessed 2026-11-08
25. MakerWorld community post on slicer cost - https://makerworld.com/en/community/post/1834593 - accessed 2026-11-08
26. OrcaSlicer fork commit, G-code footer cost and weight - https://git.trueserve.org/PublicCodeMirror/OrcaSlicer-bambulab/commit/a0a503e4a884775d21404afd0d2acc019a27a88d - accessed 2026-11-08
27. Creality forum, cost of filament used - https://forum.creality.com/t/cost-of-filament-used/48216 - accessed 2026-11-08
28. Bambu Lab forum, add electricity cost fields - https://forum.bambulab.com/t/add-electricity-cost-fields/27716 - accessed 2026-11-08
29. libprintcalc, Bambu 3MF reader source (docs.rs) - https://docs.rs/crate/libprintcalc/0.2.0/source/src/formats/bambu_3mf.rs - accessed 2026-11-08
30. Printago blog, the 3MF file format - https://printago.io/blog/3mf-file-format - accessed 2026-11-08
31. UltiMaker community, estimating 3D printing cost - https://community.ultimaker.com/topic/1009-estimating-3d-printing-cost/ - accessed 2026-11-08
32. UltiMaker community, Cura pricing not showing up - https://community.ultimaker.com/topic/20051-cura-pricing-not-showing-up/ - accessed 2026-11-08
33. UltiMaker community, material costing plugin - https://community.ultimaker.com/topic/29506-material-costing-plugin/ - accessed 2026-11-08
34. Example Cura 4.13 G-code, GitHub - https://github.com/FUEL4EP/Creality_Ender_3_S1_Pro/blob/master/20mm_cube_Cura_4.13.gcode - accessed 2026-11-08
35. UltiMaker community, printing cost - https://community.ultimaker.com/topic/19234-printing-cost/ - accessed 2026-11-08
36. Simplify3D forum, cost fields thread - https://forum.simplify3d.com/viewtopic.php?p=29198 - accessed 2026-11-08
37. Simplify3D forum, build statistics thread - https://forum.simplify3d.com/viewtopic.php?p=1490 - accessed 2026-11-08
38. Simplify3D forum, material cost thread - https://forum.simplify3d.com/viewtopic.php?p=13351 - accessed 2026-11-08
39. Raise3D ideaMaker overview - https://support.raise3d.com/ideaMaker/3-3-overview-15-836.html - accessed 2026-11-08
40. Costing model for FDM 3D printed parts (SlideShare) - https://www.slideshare.net/DiogoQuental/costing-model-for-fdm-3-d-printed-parts-presentation-in-top3d-expo-moscow-20th-sept-2019 - accessed 2026-11-08
41. Gist, mangled Cura header example - https://gist.github.com/ttp/5e5743f4cf59fe4695a8dc08999cc617 - accessed 2026-11-08

Seller tools

42. MakerQuote features - https://makerquote.digico.com.mt/features - accessed 2026-11-08
43. MakerQuote pricing - https://makerquote.digico.com.mt/pricing - accessed 2026-11-08
44. LayerMath pricing - https://layermath.com/pricing - accessed 2026-11-08
45. Polyform Prints, comparing free 3D print pricing calculators (dev.to) - https://dev.to/polyformprints/i-compared-every-free-3d-print-pricing-calculator-heres-what-i-found-2026-2l7n - accessed 2026-11-08
46. Stocksmith pricing - https://stocksmith.io/pricing/ - accessed 2026-11-08
47. Stocksmith home - https://stocksmith.io/ - accessed 2026-11-08
48. Profit Print / 3DPrinter Cost Calculator, App Store - https://apps.apple.com/us/app/id6757280580 - accessed 2026-11-08
49. Profit Print blog - https://profitprint.vercel.app/blog-1.html - accessed 2026-11-08
50. Spoolo: 3D Printing Calculator, App Store - https://apps.apple.com/us/app/id6743485278 - accessed 2026-11-08
51. Printforge, Capterra - https://www.capterra.com/p/10037915/Printforge/ - accessed 2026-11-08
52. Printforge CRM reviews, Product Hunt - https://www.producthunt.com/products/printforge-crm/reviews - accessed 2026-11-08
53. Printforge, Capterra UK - https://www.capterra.co.uk/software/1087150/Printforge - accessed 2026-11-08
54. 3D Print Quote Calculator, Shopify App Store - https://apps.shopify.com/3d-print-quote-calculator - accessed 2026-11-08
55. PolyQuote API page - https://polyform-site.pages.dev/api.html - accessed 2026-11-08
56. Calc3DPrint reviews, Product Hunt - https://www.producthunt.com/products/calc3dprint/reviews - accessed 2026-11-08
57. PrintPal Etsy profit calculator - https://printpal.io/tools/etsy-profit-calculator - accessed 2026-11-08
58. 3ddb Etsy pricing sheet, Gumroad - https://3ddb.gumroad.com/l/Etsy - accessed 2026-11-08
59. Engineering Monkey, Gumroad - https://engineeringmonkey.gumroad.com - accessed 2026-11-08
60. Etsy listing, 3D print pricing Google Sheets calculator - https://www.etsy.com/listing/4602703459 - accessed 2026-11-08
61. MakerQuote home - https://makerquote.digico.com.mt/ - accessed 2026-11-08
62. LayerMath home - https://layermath.com/ - accessed 2026-11-08
63. PolyQuote API - https://api.polyformprints.co.uk - accessed 2026-11-08
64. Craftybase pricing (301 to stocksmith.io) - https://craftybase.com/pricing - accessed 2026-11-08

Farm management

65. SimplyPrint pricing - https://simplyprint.io/pricing - accessed 2026-11-08
66. SimplyPrint, Printago alternative page - https://simplyprint.io/alternatives/printago.md - accessed 2026-11-08
67. Printago blog, SimplyPrint vs Printago for Shopify - https://www.printago.io/blog/3d-print-farm-software-for-shopify-simplyprint-vs-printago - accessed 2026-11-08
68. Manuflo, best 3D print shop management software 2026 - https://manuflo-9y7.pages.dev/blog/post-04-best-3d-print-shop-management-software-2026 - accessed 2026-11-08
69. Printago pricing - https://www.printago.io/pricing - accessed 2026-11-08
70. Printago add-ons - https://printago.io/add-ons - accessed 2026-11-08
71. Printago, Shopify App Store - https://apps.shopify.com/printago - accessed 2026-11-08
72. 3DPrinterOS pricing plans - https://www.3dprinteros.com/pricing-plans - accessed 2026-11-08
73. 3DPrinterOS pricing, TrustRadius - https://www.trustradius.com/products/3dprinteros/pricing - accessed 2026-11-08
74. SimplyPrint, 3DPrinterOS alternative page - https://simplyprint.io/alternatives/3dprinteros.md - accessed 2026-11-08
75. Printago, 3DQue alternative page - https://www.printago.io/alternatives/3dque - accessed 2026-11-08
76. Fabbaloo, 3DQue lifetime licence for AutoFarm3D - https://www.fabbaloo.com/news/3dque-introduces-lifetime-licensing-option-for-autofarm3d - accessed 2026-11-08
77. InfinityFlow3D, AutoFarm3D alternative - https://infinityflow3d.com/blogs/3d-print-farm-help/3dque-autofarm3d-alternative-flowq - accessed 2026-11-08
78. Printago, Bambu Farm Manager alternative page - https://printago.io/alternatives/bambu-farm-manager - accessed 2026-11-08
79. FDM Monster, GitHub - https://github.com/fdm-monster/fdm-monster - accessed 2026-11-08
80. FDM Monster server, Socket - https://socket.dev/npm/package/@fdm-monster/server - accessed 2026-11-08
81. FDM Monster server README, unpkg - https://unpkg.com/@fdm-monster/server@2.1.1/README.md - accessed 2026-11-08
82. Printer Hub, 3D print farm server setup - https://printer-hub.ru/en/posts/3d-print-farm-server-setup - accessed 2026-11-08
83. OctoFarm, GitHub - https://github.com/OctoFarm/OctoFarm - accessed 2026-11-08
84. Repetier-Server version comparison - https://repetier-server.com/version-comparison/ - accessed 2026-11-08
85. Repetier-Server, Capterra - https://www.capterra.com/p/10002702/Repetier-Server/ - accessed 2026-11-08
86. Obico, next-gen AI failure detection release - https://www.obico.io/blog/next-gen-ai-failure-detection-general-release/ - accessed 2026-11-08
87. Obico docs, upgrade to Pro - https://obico.io/docs/user-guides/upgrade-to-pro - accessed 2026-11-08
88. FilaOps, GitHub - https://github.com/blb3d/filaops - accessed 2026-11-08
89. 3DPBOSS - https://3dpboss.com - accessed 2026-11-08

Instant-quote platforms

90. DigiFabster pricing - http://digifabster.com/pricing/ - accessed 2026-11-08
91. DigiFabster home - https://digifabster.com/ - accessed 2026-11-08
92. DigiFabster, Software Advice - https://www.softwareadvice.com/manufacturing/digifabsterquickquote-profile - accessed 2026-11-08
93. DigiFabster reviews, G2 - https://g2.com/products/digifabster/reviews - accessed 2026-11-08
94. AMFG pricing - https://amfg.ai/pricing/ - accessed 2026-11-08
95. 3YOURMIND, Softwarefinder - https://softwarefinder.com/manufacturing-software/3yourmind - accessed 2026-11-08
96. 3YOURMIND, Capterra UK - https://www.capterra.co.uk/software/179812/3yourmind - accessed 2026-11-08
97. Fabbaloo, 3YOURMIND meta-service (2016) - https://www.fabbaloo.com/2016/09/3yourminds-powerful-3d-printing-meta-service - accessed 2026-11-08
98. Authentise pricing - https://www.authentise.com/company-about-us/pricing - accessed 2026-11-08
99. Authentise Flows pricing, G2 - https://www.g2.com/products/authentise-flows/pricing - accessed 2026-11-08
100. Castor pricing, G2 - https://www.g2.com/products/castor/pricing - accessed 2026-11-08
101. Siemens Castor Enterprise - https://www.siemens.com/de-de/products/castor-enterprise/ - accessed 2026-11-08
102. 3DPrint.com, Evonik additive pricing analysis software - https://3dprint.com/263876/evonik-announces-additive-pricing-analysis-software/ - accessed 2026-11-08
103. Craftcloud about - https://craftcloud3d.com/about - accessed 2026-11-08
104. Craftcloud blog, pricing factors - https://blog.craftcloud3d.com/?p=179 - accessed 2026-11-08
105. All3DP, real 3D printing service costs - https://all3dp.com/1/uncover-real-3d-printing-service-costs/ - accessed 2026-11-08
106. Treatstock home - https://www.treatstock.com/ - accessed 2026-11-08
107. Treatstock help, how models are priced - https://treatstock.com/help/article/36-mo-xing-ying-gai-zen-yang-ding-jia - accessed 2026-11-08
108. Xometry, how it works - https://www.xometry.com/how-xometry-works/ - accessed 2026-11-08
109. Xometry Europe, instant quoting engine - https://xometry.eu/en/instant-quoting-engine/ - accessed 2026-11-08
110. MachineMFG, understanding Xometry's pricing - https://shop.machinemfg.com/understanding-xometrys-pricing-key-factors-and-tools/ - accessed 2026-11-08
111. Hubs instant quotes - https://www.hubs.com/instant-quotes/ - accessed 2026-11-08
112. Hubs blog, new quote builder - https://hubs.com/blog/new-quote-builder - accessed 2026-11-08
113. Hubs help, understanding DFM feedback - https://www.hubs.com/help-center/understanding-our-dfm-feedback/ - accessed 2026-11-08
114. JLC3DP professional 3D printing - https://jlc3dp.com/events/professional-3d-printing - accessed 2026-11-08
115. JLC3DP blog, estimate 3D printing cost - https://jlc3dp.com/blog/estimate-3d-printing-cost - accessed 2026-11-08
116. JLC3DP news, materials and finishing pricing update July 2026 - https://jlc3dp.com/news/materials-finishing-pricing-update-july2026 - accessed 2026-11-08
117. Shapeways blog, changes to Shapeways pricing - https://www.shapeways.com/blog/letter-from-the-ceo-changes-to-shapeways-pricing - accessed 2026-11-08
118. Fabbaloo, Shapeways tackles the price challenge (2018) - https://www.fabbaloo.com/2018/10/shapeways-tackles-the-price-challenge - accessed 2026-11-08
119. Shapeways forum, correction for pricing FAQ - https://www.shapeways.com/forum/t/correction-for-pricing-faq.1668/ - accessed 2026-11-08
120. Fabbaloo, PCBWay online 3D printing workflow - https://www.fabbaloo.com/news/a-closer-look-at-pcbways-online-3d-printing-workflow - accessed 2026-11-08
121. Unionfab, JLC vs PCBWay vs RapidDirect vs Unionfab - https://www.unionfab.com/blog/2026/03/jlc-vs-pcbway-vs-rapiddirect-vs-unionfab - accessed 2026-11-08
122. Fabbaloo, MakerOS (2017) - https://www.fabbaloo.com/?p=37136 - accessed 2026-11-08

Filament inventory

123. Spoolman, GitHub - https://github.com/Donkie/Spoolman - accessed 2026-11-08
124. Spoolman wiki - https://github.com/Donkie/Spoolman/wiki - accessed 2026-11-08
125. dev.to, Spoolman filament reel management - https://dev.to/disane/spoolman-your-filament-reel-management-37ha - accessed 2026-11-08
126. Voron forum, Spoolman error - https://forum.vorondesign.com/threads/spoolman-error.1659 - accessed 2026-11-08
127. Self Host Yourself, Spoolman - https://www.selfhostyourself.com/services/spoolman - accessed 2026-11-08
128. SimplyPrint Filament Manager plan - https://simplyprint.io/pricing/filament-manager.md - accessed 2026-11-08
129. SimplyPrint free plan - https://simplyprint.io/pricing/free.md - accessed 2026-11-08
130. SimplyPrint, Bambu Lab NFC and AMS - https://simplyprint.io/features/filament-management/nfc/bambu-lab - accessed 2026-11-08
131. SimplyPrint help, OpenSpool NFC standard - https://help.simplyprint.io/en/article/openspool-nfc-standard-in-simplyprint-14b7ljb/ - accessed 2026-11-08
132. SimplyPrint blog, new plans and AutoPrint on Pro - https://simplyprint.io/blog/new-plans-autoprint-on-pro-plan/ - accessed 2026-11-08
133. SimplyPrint help, export spools from SpoolManager - https://simplyprint.featurebase.app/help/articles/1xovx4v-how-to-export-your-filament-spools-from-spoolmanager-octoprint-and - accessed 2026-11-08
134. OctoPrint SpoolManager plugin - https://plugins.octoprint.org/plugins/SpoolManager - accessed 2026-11-08
135. OctoPrint community, Filament Manager vs Filament Manager - https://community.octoprint.org/t/filament-manager-vs-filament-manager/40196 - accessed 2026-11-08
136. OctoPrint community, Filament Manager / Spool Manager - https://community.octoprint.org/t/filament-manager-spool-manager/26783 - accessed 2026-11-08
137. 3DPrinterly, best OctoPrint plugins - https://3dprinterly.com/12-best-octoprint-plugins-you-can-download/ - accessed 2026-11-08
138. OctoPrint Spoolman plugin - https://plugins.octoprint.org/plugins/Spoolman/ - accessed 2026-11-08
139. OctoPrint Filament Manager plugin - https://plugins.octoprint.org/plugins/filamentmanager/ - accessed 2026-11-08
140. Bambu Lab forum, AMS remaining filament - https://forum.bambulab.com/t/is-the-ams-supposed-to-show-how-much-filament-it-thinks-is-left/191458 - accessed 2026-11-08
141. Bambu Lab forum, filament manager not updating AMS 2 Pro - https://forum.bambulab.com/t/filament-manager-recognising-but-not-updating-ams2-pro/255257 - accessed 2026-11-08
142. Bambu Lab forum, AMS estimate for non-Bambu filaments - https://forum.bambulab.com/t/ams-estimate-remaining-filament-for-non-bambu-filaments/2404 - accessed 2026-11-08
143. Bambu Lab wiki, AMS firmware release history - https://wiki.bambulab.com/en/ams/manual/ams-firmware-release-history - accessed 2026-11-08
144. Bambu Lab forum, custom NFC tags - https://forum.bambulab.com/t/custom-nfc-tags/862 - accessed 2026-11-08
145. OpenSpool, GitHub - https://github.com/RobThree/OpenSpool - accessed 2026-11-08
146. Hackster, OpenSpool - https://www.hackster.io/news/openspool-makes-proprietary-filament-a-thing-of-the-past-20cf8e85cef0 - accessed 2026-11-08
147. MakerWorld, OpenSpool model listing - https://makerworld.com/models/944499 - accessed 2026-11-08
148. Filamio, AlternativeTo - https://alternativeto.net/software/filamio/ - accessed 2026-11-08
149. Filamio, Capterra Australia - https://www.capterra.com.au/software/1238582/filamio - accessed 2026-11-08
150. 3D Print Filament Tracker, App Store - https://apps.apple.com/us/app/-/id6749328248 - accessed 2026-11-08
151. FilaMan, App Store - https://apps.apple.com/app/id6760033846 - accessed 2026-11-08
152. FilaTrack, AlternativeTo - https://alternativeto.net/software/filatrack - accessed 2026-11-08
