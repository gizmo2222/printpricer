# market
Model: Sonnet 5.6. Date: 2026-12-23. Pages opened: about 40 (WebFetch plus the built-in browser). Searches: about 24. Stopped at the tool budget.

## Findings
F1 [single] MakerWorld reports over 10M monthly active users and over 500k creators. This counts model users, not sellers. S1. An older third-party figure (about 10M MAU, 280k creators, 2.6M models) is consistent on MAU. S2
F2 [single] No count of 3D-print sellers or print farms was found. Etsy's "3d printed" page only shows "5,000+ items", a display cap. S3
F3 [single] Physical items on that Etsy page (first page, 39 items): median about $18, 24 of 39 between $11 and $30, range $3.82 to $99. One page with ads, so not a market average. S3
F4 [some] Cheap items are exposed to fixed fees and price collapse: a forum says Etsy fees can make a 50c item lose money; a vendor blog says articulated dragons fell from about £14 to £4.50. S20, S22
F5 [pattern] Calculator templates and apps on Etsy are very crowded: about 50 3D-specific tools on the first page alone, $2 to $49, median about $8, one-off. S4
F6 [pattern] Individual template sellers move little: specialist shops opened show 116, 187 and 367 lifetime shop sales; listing reviews 0 to 30. S5-S10
F7 [some] Grid review counts on Etsy are shop-wide, not product demand (2 of 2 checked: 569 shown against 1 listing review; 464 against none). S5, S6
F8 [pattern] "No subscription / works offline / one-time" and G-code import are now ordinary selling points (several Etsy listings, $2 to $20). Neither sets a free tool apart on its own. S4, S5
F9 [pattern] Free and no-signup pricing calculators are common (PrintPal, LayerMath, free iOS apps, several web tools). S13, S15, S17, S20
F10 [pattern] Free iOS 3D cost apps have tiny audiences: 0 to 52 ratings; most of those listed were released in 2026. S11, S12
F11 [pattern] Paid SaaS charges mainly for saved quotes, inventory, order sync and clients: MakerQuote €7.99/mo, LayerMath £9/mo, SimplyPrint $5.99 to $299/mo, Stocksmith $20+/mo. S13-S16
F12 [single] Print farm software users (paying customers, vendor survey) miss a print queue most and value filament tracking, history, run-out alerts and an API; most who priced it say it is worth more than they pay. S18
F13 [single] Handmade sales (not 3D-specific, 1,200+ sellers) run at 0.5 of average Jan-Mar and 1.5 to 1.7 Nov-Dec. A 3D vendor blog claims no seasonality, which conflicts. S19, S22
F14 [some] Calculator makers find users by posting in Bambu forum pricing threads (3 tool authors in one thread). S20, S21
F15 [single] "How to price" is a YouTube topic with real reach: one Print Farm Academy video shows 2M views; the others seen have 210 to 45k. S23
F16 [some] Communities: r/3Dprinting 3.3M, r/BambuLab 463k, r/EtsySellers 256k; Discord "3D Print Farms" 2.6k and "3DMeltdown" 12.9k. S24-S28
F17 [single] Forum sellers raise payment terms: take money up front or a deposit, and get sign-off on finish variation. S21

## Candidates
- offer change: do not lead with "free, no account" alone; lead with what the free rivals lack as a set (file parsing + inventory + quotes + data never leaves). Files-never-uploaded exists. F8 F9
- not do: subscription for the calculator. F5 F9 F10 F11
- not do (low return): selling a paid template or app as revenue; if revenue is wanted, a donation link is cheaper to run. F5 F6
- build (distribution): a plain landing text/title that matches "3d print price calculator" searches; then post in Bambu forum pricing threads and print-farm Discords, following their rules. Nick's decision, since the brief says no marketing. F14 F16
- build: time any outreach before the Oct-Dec peak; keep Jan-Mar for development. F13 (weak)
- build: minimum order charge and per-order setup separate from per-plate labour. Partly (labour, rush, quantity table exist; no minimum charge in the brief). F4; S20
- build: warn when fixed fees eat a low-priced item. Partly (break-even, target price exist). F4
- build: deposit / payment-terms line on the printed and shared quote. Partly (quote exists; check terms field). F17
- build: online / direct / wholesale prices side by side. Partly (fee presets exist, one at a time as far as the brief says). S9
- not do: print queue or printer control; still holds, SimplyPrint covers it. Last run said no. F12

## Detail
Etsy physical prices (S3), USD, sorted: 3.82 3.84 4.35 5.95 7.00 7.20 10.99 11.81 11.99 12.31 13.40 13.95 14.99 14.99 15.00 15.00 15.39 15.75 15.99 17.98 18.97 19.99 19.99 20.00 22.99 23.65 25.59 26.99 27.00 27.99 29.99 30.09 31.50 39.99 40.00 40.00 49.99 80.00 99.00. STL files, printers and shirts excluded by hand.
By type on the same page: fidgets, keychains and minis mostly $4-16; desk and home items $11-30; lamps, clocks, custom figures $40-99.
Etsy tools page (S4): 58 cards, about 6 not software and 2 generic business templates. G-code import seen at $2.00, $8.40, $13.06, $13.30, $14.99, $19.99.
Listings:
- S5 $19.99, listed 2026-10-07, 4 favourites, 1 listing review 3 stars (2026-06-06; the review date precedes the shown listing date, likely a renewal). Complaints: no other languages, no cloud backup, G-code read wrongly, currency not saved, save bug. Shop 2.1k sales.
- S6 $5.99, 0 listing reviews, 2 favourites, shop 2.3k sales. Seller: "I sell 3D prints, and I kept guessing at prices."
- S7 $11.97, 8-tab workbook (cost, depreciation, filament reorder flag, job queue with due date, failed prints, maintenance, catalog); says AI-assisted.
- S8 $13.60, 30 reviews at 4.8, shop 187 sales in 3 years, 115 favourites; praise is ease of use (2025-11 to 2026-03).
- S9 $14.88, a print seller's own tool: online/direct/wholesale, fees, profit per print hour, PDF quotes; 6 reviews 5 stars; shop 116 sales.
- S10 $5.99, 1 listing review, shop 367 sales.
iOS (S11, S12): ratings 52, 29, 7, 5, 5, 5, 2, 1, 1, 0, 0. Spoolo asks $2.99/week, $1.99/mo or $19.99/yr and has 1 rating of 1 star (2025-12-21: cannot dismiss keypad or save).
SaaS: MakerQuote free tier = 1 printer, 5 saved quotes. LayerMath Pro adds saved quotes, Etsy order sync, inventory. SimplyPrint free = 2 printers; filament manager alone $5.99/mo. Stocksmith tiers $20/41/83/166/291 per month.
LayerMath blog (S22, vendor, its own data claims about 1,800 shop sessions Q1 2026 and about 120 seller talks; not checkable): net per month hobby £0-100; side income revenue £400-1,600; full-time 3-5 printers £2,500-8,000; 6-15 printers £6,000-20,000.
Forum themes (S20, S21): labour is the largest cost; model licence cost; cost floor against market price; batch and plate remainder maths; minimum order charge; hourly rates vary from $2/h to filament cost x4; Prusa calculator cited twice. "Get ALL the money up front. Period." (S21)
Survey (S18): farms of 5 to 140 printers; most save 10-15 h a week; 15-50% more output. Vendor's own customers.

## Not reached
- Reddit (search tool refused the domain): no threads opened, incl. r/3Dprintingbusiness size and seller voices. Wanted for Q2.
- Etsy true listing totals and seller counts. Vendor blogs conflict (about 15k against 180k+ shops; snippets only, unused).
- Print-farm count: none found.
- Facebook groups: only an old roundup snippet.
- YouTube comments and subscriber counts (page scripts timed out). Print Farm Academy about 116k subscribers is a snippet only.
- CONTEXT shipments (entry-level +26% in 2025, Bambu 37%): snippet only, formnext.mesago.com.
- https://www.etsy.com/listing/1824520329 (German template); Tom's Hardware article body; MakerOS official pricing.
- Bambu forum list of free calculators (Makershop, printpal, printcostcalc, 3dprintmetrics): search summary only.

## Sources
All opened 2026-12-23. "n/d" = publish date not seen.
S1 https://blog.bambulab.com/first-time-together-makerworld-makers-from-across-the-u-s-meet-in-san-jose/ - vendor blog - 2026-11-06
S2 https://aminsightasia.com/news/bambu-lab-2025-results/ - trade news - 2026-02-13
S3 https://www.etsy.com/market/3d_printed - marketplace page - n/d
S4 https://www.etsy.com/market/3d_print_price_calculator - marketplace page - n/d
S5 https://www.etsy.com/listing/4481093692 - listing - 2026-10-07
S6 https://www.etsy.com/listing/4599561459 - listing - 2026-10-20
S7 https://www.etsy.com/listing/4519306168 - listing - n/d
S8 https://www.etsy.com/listing/1786396471 - listing - n/d
S9 https://www.etsy.com/listing/1872646851 - listing - n/d
S10 https://www.etsy.com/listing/4428693101 - listing - n/d
S11 https://itunes.apple.com/search?term=3d+print+cost+calculator&entity=software&limit=25&country=us - app store API (first 100k characters) - n/d
S12 https://apps.apple.com/us/app/spoolo-3d-printing-calculator/id6743485278 and https://itunes.apple.com/search?term=3d+print+price+calculator&entity=software&limit=8&country=us - app store - n/d
S13 https://makerquote.digico.com.mt/pricing - pricing - n/d
S14 https://simplyprint.io/pricing - pricing - n/d
S15 https://layermath.com/pricing - pricing - n/d
S16 https://stocksmith.io/pricing/ - pricing (ex-Craftybase) - n/d
S17 https://printpal.io/tools/etsy-profit-calculator - free tool - n/d
S18 https://simplyprint.io/print-farm-survey - vendor survey - n/d
S19 https://craftybase.com/blog/handmade-business-seasonal-sales-calendar - vendor data (Apr 2024-Mar 2026) - updated 2026-04
S20 https://forum.bambulab.com/t/pricing-a-print-job-how-much-to-charge-for-a-print/256018 - forum - 2026-07-02
S21 https://forum.bambulab.com/t/how-much-do-you-charge-per-hour-of-printer-time/197260 - forum - 2025-09 onward
S22 https://layermath.com/blog/how-profitable-is-selling-3d-prints - vendor blog - n/d
S23 https://www.youtube.com/results?search_query=how+to+price+3d+prints - search results page - n/d
S24 https://redpulse.io/subreddit-search/r/3dprinting/ - subreddit stats - n/d
S25 https://prowlo.com/tools/subreddit-stats/bambulab - subreddit stats - crawled Sep 24
S26 https://prowlo.com/tools/subreddit-stats/etsysellers - subreddit stats (URL inferred from S25's pattern) - crawled Sep 22
S27 https://discord.com/invite/3d-print-farms-766125831092568085 - invite page - n/d
S28 https://discord.com/invite/3dprinting - invite page - n/d
