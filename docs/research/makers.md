# makers
Model: Sonnet 5.6. Date: 2026-12-23. About 40 pages/endpoints/issue threads opened, about 25 searches run.
Angle: what people who build pricing, inventory and farm tools say worked, failed, got used and paid (Q3, Q6).

## Findings
F1 pattern. Makers' usual origin: they sold prints, under-priced (filament only, gut feel) or outgrew spreadsheets, and built for their own shop. S1 S2 S3 S4 S5 S6 S9
F2 some. No maker read publishes usage, retention or revenue for a standalone price calculator. US App Store rating counts are tiny (52, 29, 8, 7, 5, 5, 1) against 185 for SimplyPrint. A weak proxy for use. S14 S15
F3 pattern. The calculator niche is crowded and mostly free; a forum thread and a maker's comparison show several rival free tools, many self-promoted. S7 S8 S14 S18
F4 pattern. Where makers charge, they charge for saving and volume, not the sum: saved calcs/profit views (one-time), saved materials and printer limits, project count (subscription), API calls, order/quote caps. S2 S14 S16
F5 some. Pure calculators stay free, sometimes with a promise; one has a one-time add-on, "no subscription"; one reviewer praised that and bought it. LayerMath adds affiliate links. S14 S15 S5
F6 pattern. Farm/shop tools grow into orders, customers, invoices, payments: the calculator is one step of the job. MakerQ, FoxTrack, 3D Print Pricing, PrintMate (deposits/instalments). S6 S14 S16
F7 pattern. Order intake is what farm makers call the top gap: SimplyPrint's survey of 22 farms (vendor-run), Printago, 3DPrint.farm; FoxTrack ships CSV order import with column mapping, free. S10 S11 S12 S16
F8 single. In that farm survey the queue is the feature nearly all would miss most; order integration the biggest ask; several farms built their own. Printer-connected users, 5-140 printers. S10
F9 some. Farm-tool makers moved away from per-printer pricing and free-tier friction: Printago dropped per-printer billing and reversed charging hobbyists; SimplyPrint added idle credits and single-tool plans. S11 S13 S17
F10 single. SimplyPrint: users asked for one module alone ("I love your Filament Manager, but I don't need the rest"). S17
F11 some. Free desktop/web + "no account" is now a standard claim, not a differentiator by itself: FilaMeter (local-first, open source, 1 HN point), MakerQ (no account), PolyQuote demo (no signup), Spool app ("data stays on device", seen in search only). S19 S6 S2
F12 pattern. Inventory users want: CSV import/export for migration, a log of weight decrements with notes, a count of unopened spools and a to-buy list. S20 S21 S22
F13 single. Spoolman's most-voted issues are OpenPrintTag (30), Bambu integration (21), auth/multi-user (12, 5), spool pictures (11), NFC (9): automatic input and sharing, not money. S23
F14 single. OctoFarm died when its one maintainer left; hand-over to volunteers never completed. The free printer-control niche is a maintenance load. S24
F15 some. Mobile-first tool makers hear "desktop version for quoting" first (MakerPrice; a 2023 Prusa forum user, who also wanted invoices). S4 S25
F16 some. Makers and commenters name setup time on partial plates, markup-vs-margin confusion, per-design licence fees and post-processing variance as what calculators get wrong. S7 S26
F17 some. Time is what kills small sellers, not material: MakerOS founder under-quoted labour (says ~70% low); a ~$20k/yr side hustle reportedly quit for burnout (second-hand HN summary). S26 S27
F18 single. A working farm operator prices on profit per print hour (>= $2) plus 30% gross margin, and drops products that miss; forecasts filament and cash 3-9 months in Excel. S28
F19 single. Pushback: several forum users say cost does not set price, market does. S7

## Candidates
- Offer: keep the calculator free with no account; if revenue is ever wanted, a one-time or donation model fits makers' evidence better than a subscription; charging for the sum will not work. (F3 F4 F5) Free/no account: exists.
- Positioning: lead with what rivals cap or charge for (unlimited saved quotes, products, spools, printers, free group sync), not "free calculator" or "local-first" alone. (F3 F4 F11) Features exist; the message is partly.
- Re-test last run's "no Etsy order sync": CSV order import (no OAuth) into archive entries matched to catalog by name/SKU. (F7) Not built.
- Deposit / amount-paid and balance due on an archived quote. (F6) partly (status up to Paid).
- Show markup and margin side by side, labelled. (F16) partly (margin, break-even, target price exist).
- Setup time once per plate/batch, spread over quantity; per-design licence fee line. (F16) partly (labour, quantity breaks, BOM add-ons exist; check what they cover).
- Profit per print hour across the catalog, sortable, to spot products to drop. (F18) partly (per-quote profit per hour exists).
- Spool: history of weight changes with a note. (F12) not listed in brief.
- Spool: "N unopened" count and a to-buy list. (F12) partly (run-out forecast, shortage warning).
- Spool CSV export / import from Spoolman-style columns. (F12) partly (CSV spool import, JSON backup exist).
- Do not build printer control, queue or per-printer billing; crowded, hardware-bound, maintenance-heavy. (F8 F9 F14) confirms last run.
- Do not build NFC/RFID/OpenPrintTag or a Bambu link now; demand comes from printer-connected users. (F13) confirms last run.

## Detail
**Origins.** PolyQuote: Etsy seller pricing by gut, "effectively working for free" (S2). LayerMath: search excerpt says founder lost money pricing filament only; the About page opened does not say that (S5). MakerPrice: unsure whether the hobby was profitable (S4). 3dprintcalc.no: seller saw people count filament only (S3). MakerQ: replaced inboxes, DMs, spreadsheets, sticky notes (S6). FoxTrack: spreadsheets stopped working (S16). 3DPrint.farm: same (S12). Printago: cookie-cutter Etsy shop, per-order CAD and slicing "did not scale" (S9). MakerOS: service-bureau frustrations (S26).
**Monetisation seen.** krausgedruckt: core free for ever; PLUS one-time (save, projects, profiles, profit, later G-code) (S14). 3D Print Cost Calculator: free capped at 5 materials, 2 printers (S14). Spoolo: subscription, "Pro plans with a free trial" (S14). 3Dcalc+: $4.99 (S14). PolyQuote: free 200 calls, GBP 5 and 15 a month (S2). FoxTrack: free 1 printer, 10 spools, 5 products, 3 quotes/month; $12; $39 (S16). Printago: 1 concurrent job free, pay per concurrent job (S11 S13). MakerOS: made free in 2021 (sponsored post, no reasons from data) (S29). Craftybase renamed Stocksmith because "the customer became a manufacturer": its paying base moved upmarket to multi-channel COGS, lots, tax reports (S30).
**Usage signals.** PrintMate's recent releases added a quick calculator ("without saving it") and partial payments (S14): suggests users found the save-a-project flow heavy and track orders. PrintMate and Spool app reviews: multi-plate/full-plate costing asked (2026-11, one review) (S15). One SimplyPrint 1-star (2026-03): without the printer link they must estimate filament by hand (S15). SimplyPrint says its money-back guarantee "almost never gets used" (S17).
**Spoolman.** 3217 stars, 217 open issues, active 2026-12-23. Vote counts above from `gh` (S23). Issue 705: a user with 100+ filaments dreads re-typing (S20). 751: cannot remember whether they decremented (S21). 882: unopened spools and shopping list; maintainer says new frontend handles it, closed (S22). Note: SimplyPrint and Spoolman users are printer-connected; may not match hand-entry sellers.
**Forum (S7).** 2026 Bambu feature request for cost+price in the slicer: replies say the filament cost field and Orca's hourly cost exist, price is set elsewhere, use a spreadsheet. Three posters promote their own calculators.
**Farm numbers (S10).** Vendor survey, self-reported: saves 10-15 h a week, about 10% failure assumed, "3-5x material" rule said to miss design, post-processing and failures.
**Disagreement.** S8's table (by a rival) says Calc3DPrint lacks labour, depreciation and G-code; a comment says outdated. Do not rely on the table.

## Not reached
- reddit.com: WebSearch refuses the domain; r/SideProject, r/3Dprinting maker launch posts not read.
- https://www.indiehackers.com/post/lessons-from-jcsfy-a-successful-3d-print-seller-on-etsy-bbb6896360 - 403; seller workflow.
- https://filameter.com/ - page did not render (used the HN post).
- App Store review feed returned no entries for most calculator apps.
- No founder postmortem found for MakerQuote, LayerMath, SimplyPrint, or any dead price calculator. No Product Hunt comment data beyond two launch threads.

## Sources
S1 https://printago.io/about-us - founder story - undated - 2026-12-23
S2 https://dev.to/polyformprints/i-built-a-3d-print-pricing-api-on-cloudflare-workers-heres-why-and-how-140b - maker post - 2026
S3 https://www.producthunt.com/p/undefined/i-built-a-tool-that-calculates-the-real-cost-of-a-3d-print-not-just-filament - maker post - about 2026
S4 https://www.producthunt.com/p/makerprice/makerprice-web - maker launch - undated
S5 https://layermath.com/about - maker page - undated
S6 https://makerq.io/ - vendor/maker page - undated
S7 https://forum.bambulab.com/t/feature-request-integrated-print-cost-selling-price-calculator/260689 - forum thread - 2026
S8 https://dev.to/polyformprints/i-compared-every-free-3d-print-pricing-calculator-heres-what-i-found-2026-2l7n - rival's comparison - 2026
S9 https://www.dapi.digital/blog/blog/printago - founder interview - undated
S10 https://simplyprint.io/articles/how-to-start-a-3d-print-farm - vendor survey - 2026
S11 https://printago.io/blog/printago-goes-free-forever-opens-api-access-for-developers - pricing post - late 2024
S12 https://jayparry.me/project/3dprint-farm/ - maker page - undated
S13 https://www.dapi.digital/blog/blog/printago (same page as S9, pricing reversal)
S14 https://itunes.apple.com/lookup?id=6502561182 (also 6743996044, 6444106268, 6758672926, 6752701677, 6743485278, 6764409560; and /search) - listings, release notes, rating counts
S15 https://itunes.apple.com/us/rss/customerreviews/page=1/id=1519749400/sortby=mostrecent/json (also ids 6758672926, 6764409560; de store 6502561182) - reviews - 2021-2026
S16 https://foxtrack.studio/ - maker/vendor page - undated
S17 https://simplyprint.io/blog/new-plans-autoprint-on-pro-plan/ - vendor pricing post - 2026
S18 https://community.prusa3d.com/forum/general-software-discussion/mobile-3d-print-cost-calculator-app-android-ios/ - maker thread page 1 - 2020-2023
S19 https://hn.algolia.com/api/v1/items/46770410 - Show HN FilaMeter - 2026-01-26
S20 https://github.com/Donkie/Spoolman/issues/705 - issue
S21 https://github.com/Donkie/Spoolman/issues/751 - issue
S22 https://github.com/Donkie/Spoolman/issues/882 - issue
S23 https://github.com/Donkie/Spoolman/issues (sorted by reactions, via gh)
S24 https://github.com/OctoFarm/OctoFarm/issues/1389 - maintainer thread - 2023
S25 https://community.prusa3d.com/... (S18, posts of 2023-05)
S26 https://3dprintingindustry.com/news/youre-pricing-wrong-how-to-better-price-your-3d-printing-projects-168312/ - MakerOS founder article
S27 https://hn.algolia.com/api/v1/items/41017778 - HN summary of a maker's video - 2024-07-20
S28 https://blog.prusa3d.com/interview-with-zac-hartley_118000/ - operator interview
S29 https://3dprint.com/279183/why-we-made-makeros-free/ - sponsored founder piece - 2021-02-18
S30 https://stocksmith.io/blog/craftybase-is-now-stocksmith - maker post
All opened 2026-12-23.
