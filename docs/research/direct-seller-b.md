# direct-seller-b: apps and small tools (Spoolo, Profit Print, PrintPal, Stocksmith, 2025-2026 newcomers)

Model: Sonnet 5.6. Date: 2026-12-23. Pages and endpoints opened: about 80. Web searches: about 19.
reddit.com could not be read, so there are no Reddit voices here.

## Findings

- F1 pattern: The quote calculator is now a commodity. Over ten iOS pricing apps have appeared since 2025, most with 0-8 ratings. Traction is with older or broader ones: krausgedruckt (52 ratings, 2024), PrintMate (29). S3-S12
- F2 pattern: Slicer file import, quote PDF, quote status and spool deduction are now common in newcomers. S3, S6, S7, S8, S9, S10
- F3 pattern: "Free, no account, data stays on device" is claimed by several (Spool, Infill, SpoolPilot, PrintPal Etsy calculator, FilaMeter), so it is no differentiator alone. S8, S9, S5, S13, S25
- F4 pattern: Price complaints are about subscriptions and about paywalling basics; one-time fees draw praise. Spoolo gates the price itself. S1, S6, S14, S16
- F5 pattern: Paid extras are saving, more spools/materials/printers, G-code import, profit features, no ads. Mostly $4-40 once or $10-20 a year. S3, S6, S7, S14, S17, S18
- F6 pattern: People drop or mark down tools for broken basics: cannot delete equipment, close the keypad or add filament, crashes, lost data, missing printer presets. S1, S2, S8, S14
- F7 some: A spreadsheet is the fallback when a tool is weak or charges monthly; sellers still build and share their own. S2, S14, S20
- F8 some: The newest pitch is actual profit after sale: real Etsy/eBay fees from the ledger, not rate-card guesses, plus profit per print hour, print-next and "buy another printer?". S5
- F9 some: Forum sellers separate printer time from own time: fixed per-order fee, minimum price, small-item bundles. S19
- F10 some: Custom jobs need money up front: deposits, staged payment, payments recorded against the job. S10, S21
- F11 single: Model commercial licence cost should be in the price; per-print licence tracking was called impractical. S19
- F12 some: Workshops want roles that hide money, a client status link, job board and delivery note. S10
- F13 some: Inventory asks: several rolls of one filament, multi-spool grams, Bambu print-history import; barcode/NFC reading fails often. S8, S7, S14
- F14 pattern: Spoolo doubled its yearly price ($9.99 to $19.99) and added weekly; Stocksmith raised upper tiers sharply since 2024. S1, S15, S23
- F15 some: Free calculators work as funnels (PrintPal to AI models, SpoolPilot web to app, SpoolQuote affiliate); krausgedruckt also earns from printer purchases and tips. S5, S6, S13, S26

## Candidates

- Actual vs quoted profit per sale: enter or CSV-import real marketplace fees paid (no OAuth): build (F8). partly: fee presets exist; Etsy CSV was an open question; order sync stays don't-do.
- Per-order setup fee and minimum price floor: offer change (F9). partly: labour, rounding, rush and quantity pricing exist; no floor listed.
- Deposit / amount paid / balance due on quote and archive: build (F10). not listed in brief.md.
- Licence cost per product or per unit: offer change (F11). partly: BOM add-ons can hold it.
- Several rolls of one filament drawn down in one job: check, then offer change (F13). partly: multi-filament and spool inventory exist.
- State "free, no account, no paywalled result, works from a desktop browser" together on the page: offer change (F3, F4). partly: "files never uploaded" exists.
- Delivery note and job board: offer change (F12). partly: printed quote and archive status exist.
- Team role that hides costs: hold (F12, one product's reviews and copy). not listed.
- "Do I need another printer" from booked hours: hold (F8, one vendor). partly: profit per print hour and run-out forecast exist.
- NFC, barcode, bundled filament DB: don't-do (F13). exists as "do not build" (NFC, DB); barcode is new.
- Subscription, or paywalling the price result: don't-do (F4).
- AI price suggestions, live printer control: don't-do; nothing seen here overturns the 2026-11-08 calls.

## Detail

### Theme tallies (distinct sources, not a random sample)
- Price or paywall complaint: Spoolo DE, Spoolstock US and CA, 3D Print Cost Calculator Play (3 reviews). 
- One-time price praised: krausgedruckt DE, electrogeek Play, PrintMate DE (paid after hitting the cap).
- Broken basics: Profit Print, Spoolo US, Spool CA, Spoolstock (several, 2025-2026), Cost Calculator Play (decimal entry 2024, crash 2026-08).
- Missing printer: Spool Play, 2 reviews (X2D, Snapmaker U1).

### Spoolo (STRICS IT GmbH) S1
- Released 2025-03-21; v1.1.0 2026-12-18: "New Pro plans with a free trial". 1 US rating, 1.0. iPhone only.
- Now $1.99 monthly, $2.99 weekly, $19.99 yearly with 1-week trial.
- Pro gates "Your price and profit, saved projects and spools, the price ladder, batch pricing".
- Offer: full cost stack, multi-colour, break-even, profit/hour, spool history, 47-brand catalog, NFC write, CSV.
- US 2025-12-21, 1 star: "Once you open the number pad there is no way to make it hide".
- DE 2025-09-13, 1 star: "Not really usable without Purchase".

### Profit Print ("3DPrinter Cost Calculator") S2
- Released 2026-01-06; v1.5 2026-10-07 added quote statuses Draft/Sent/Accepted/Printed/Paid. 2 ratings, 2.0.
- Pro $4.99 yearly or $19.99 lifetime (unchanged since the previous run).
- US 2026-05-28: "I can't delete equipment"; same review: "The excel spreadsheet I created is better".

### PrintPal S13
- Cost calculator: spool, grams, hours, watts, rate, printer cost, life, failure %. No labour, packaging, price, fees, save or file import. Wayback March and September 2026 show the same inputs.
- Etsy calculator: "No signup required"; includes listing, transaction, processing and shipping fees; offsite ads left out; shows margin, monthly profit, effective hourly rate.
- Plans Free / Pro $10 / Studio $25 a month are for AI model generation; calculators bring traffic.

### Stocksmith (was Craftybase) S15, S22-S24
- Renamed 2026-07-01; price and team unchanged at the rename.
- Now $20 Pro, $49 Studio, $99 Indie, $199 Business, $349 Growth a month; 14-day trial, no card.
- Wayback monthly: 2022-01 $19/$29/$49 (second column $24/$37/$62); 2023-01 $24/$39/$79/$119; 2024-06 $24/$39/$79/from $119; 2025-05 $24/$49/$99/from $149; 2026-01 top tiers $199 and $349.
- Not 3D-specific. No 3D seller's own review found. A competitor (FoxTrack) says it found no printer connection, quotes or free plan. S24

### SpoolPilot (released 2026-09-02) S4, S5
- 3 ratings, 5.0; site claims 80 countries and "200+ Etsy shops connected" (maker's claim).
- Free: 10 synced orders a month, 3 slicer scans. Unlimited scans $4.99 once. Pro $17.99 a month, $149.99 a year, $349 lifetime.
- Camera reads time and grams off the slicer screen; answers "But my spreadsheet works."
- US 2026-09-03, 5 stars: "No more running back to my computer to update my spreadsheet".

### Other newcomers and older apps
- krausgedruckt S6: core free, no ads; $4.99 once for saving, projects, profiles, profit, G-code import; 4.9 on 52 ratings.
- PrintMate S7: calculator, inventory, quotes, invoices, Bambu history import; free to 10 filaments; $9.99 yearly or $19.99-39.99 lifetime; 29 ratings, 4.9. A GB review (2026-11) asks for PayPal invoices.
- Spool S8: 5 US ratings 4.0, Android 1K+; multi-plate, time-of-use power, no sign-up.
- 3D Print Pricing & Cost S10: Android 5K+, 4.7; team roles, kanban, advances, client link, FIFO stock. One 1-star (2026-06-04): "simple scam".
- Infill S9: no account; free web calculator hands off to phone by QR; a DE review wants desktop-browser G-code import.
- 3D Print Cost Calculator (Play) S14: 10K+, 4.0 on 180; free core capped at 5 materials, 2 printers, 7 history entries; labour, failure and markup are premium. 2025-05-11 on $25 lifetime: "daylight robbery".
- InfillQuote S17: Android 5K+, $8.99-29.99. electrogeek S18: 1K+, 4.6, $4.99 Pro; "Got the pro version to show support".
- Near zero traction: 3D Print Profit (2026-09, $3.99), 3D Print Calculator (2026-08), Sundee (2026-05), 3DCost (2025-10), TinkerTill (2026-11, teens). S11
- Web: SpoolQuote (17 free tools, affiliate), FoxTrack (quotes, orders, live printers), PrintQuote Pro (offline, launched 2026 on Product Hunt, 0 reviews). S26, S24, S27

### Hobby-seller voices
- Thread 256018 (2026-07 to 12, 18 posts): per-minute rules of thumb, full cost-plus, self-built calculators, spreadsheet; time split, minimum price, licences, fees eating small items. S19
- Thread 221025 (2026-01): a user's Excel cost log with smart-plug watts; others ask for the sheet. S20
- Thread 197260 (2025-09 to 2026-12, 16 posts): doubling, machine-hour rate, deposits. One: "Get ALL the money up front. Period." S21
- Show HN and Product Hunt searches found almost no 3D pricing launches; FilaMeter (2026-01, 1 point) is local-first inventory. S25

## Not reached

- reddit.com (search tool refuses the domain): r/SideProject and r/3Dprinting launch and complaint threads.
- capterra.com Stocksmith/Craftybase reviews (403).
- 3dprintpricing.pro (timeout), makeyourprice.com (HTTP 436), exec3d Notion page (needs JavaScript).
- In-app prices for Spool; Stocksmith reviews from 3D print sellers; PrintQuote Pro price (Gumroad link not followed).

## Sources

All opened 2026-12-23. Date shown is release, post or update date.

- S1 https://apps.apple.com/us/app/id6743485278 - Spoolo listing and reviews - 2025-03 to 2026-12
- S2 https://apps.apple.com/us/app/id6757280580 and https://profitprint.vercel.app/ - Profit Print - 2026-01 to 2026-10
- S3 https://itunes.apple.com/search - App Store search for pricing apps - 2026-12
- S4 https://apps.apple.com/us/app/id6796133961 - SpoolPilot listing and reviews - 2026-09 to 2026-12
- S5 https://spoolpilot.app - SpoolPilot maker site - undated
- S6 https://apps.apple.com/us/app/id6502561182 - krausgedruckt calculator - 2024-10 to 2026-11
- S7 https://apps.apple.com/us/app/id6743996044 - PrintMate - 2025-04 to 2026-12
- S8 https://apps.apple.com/us/app/id6758672926 and https://play.google.com/store/apps/details?id=com.spool3d.printcost - Spool - 2026
- S9 https://apps.apple.com/us/app/id6796303062 and https://lawoflarge.app - Infill - 2026-08 to 2026-12
- S10 https://apps.apple.com/us/app/id6764409560 and https://play.google.com/store/apps/details?id=com.ivan.calc3dprintflutter - 3D Print Pricing & Cost - 2026
- S11 https://itunes.apple.com/lookup?id=6804460651,6782417484,6752701677,6837830882 - small newcomers - 2025-2026
- S13 https://printpal.io/tools/3d-print-cost-calculator, /tools/etsy-profit-calculator, /pricing - PrintPal - undated; Wayback 2026-03 and 2026-09
- S14 https://play.google.com/store/apps/details?id=com.threed_print_calculator - listing and 17 reviews - 2021 to 2026-11
- S15 https://stocksmith.io/pricing/ - current prices - 2026
- S16 https://apps.apple.com/us/app/id6480470069 - Spoolstock listing and review feeds (us, gb, ca) - 2024 to 2026
- S17 https://play.google.com/store/apps/details?id=com.makerquote.app - InfillQuote - 2026-12
- S18 https://play.google.com/store/apps/details?id=ar.com.electrogeek.printcalc - calculator - 2026
- S19 https://forum.bambulab.com/t/256018 - "Pricing a print job" - 2026-07 to 2026-12
- S20 https://forum.bambulab.com/t/221025 - Excel cost log - 2026-01 to 2026-05
- S21 https://forum.bambulab.com/t/197260 - hourly rate thread - 2025-09 to 2026-12
- S22 https://web.archive.org/web/2024/https://craftybase.com/pricing - price captures - 2022 to 2026
- S23 https://craftybase.com/blog/craftybase-is-becoming-stocksmith - rename - 2026
- S24 https://foxtrack.studio/resources/foxtrack-vs-stocksmith - competitor comparison - 2026-10, updated 2026-12
- S25 https://hn.algolia.com/api/v1/items/46770410 - FilaMeter Show HN - 2026-01-26
- S26 https://spoolquote.com/ - web calculators - updated 2026-12-09
- S27 https://www.producthunt.com/products/3d-print-pro-cost-fleet-manager/reviews - PrintQuote Pro - 2026
