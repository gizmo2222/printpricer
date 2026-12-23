# direct-seller-a: paid seller tools (MakerQuote, MakerOS, LayerMath, Printforge CRM, PolyQuote)
Claude Sonnet 5.6, 2026-12-23. About 45 pages and captures opened, about 18 searches.

## Findings
- F1 pattern: paid tools charge for saved records and what follows them (quotes, inventory, customers, sending, invoicing), not mainly the arithmetic. Free caps: MakerQuote 5 saved quotes/1 printer, Printforge 20 active quotes/5 materials/10 clients, 3DPCC 3 quotes/3 materials/1 printer, LayerMath no saving. S5 S12 S16 S30
- F2 single: LayerMath moved labour, wear, failure, overhead, VAT, multi-material and batch pricing from Pro to free (between April and August 2026); Pro is now the saved workspace. No reason given. S9 S10 S11
- F3 pattern: entry paid tier is about 4-12 a month: 3DPCC $5.83 (annual), MakerQuote EUR 7.99, LayerMath GBP 9 (GBP 5 tier on home page only), Printforge AUD 4 (12 for unlimited), PolyQuote GBP 5. S5 S8 S16 S23 S30
- F4 pattern: after the quote, paid tools add: send the quote and get acceptance, invoice and payment status, job board/calendar, stock auto-deduct, hardware/packaging stock, customer history, Etsy order sync and revenue view. Vendor offers, not proven demand. S2 S8 S15 S17 S30
- F5 pattern: the real substitute is a spreadsheet; Excel is named by forum replies and makers keep building their own. S26 S27 S28
- F6 some: makers want less input, not more: one removed rarely used fields from their sheet; another wants slicer results instead of typing weight/time. S26 S27
- F7 single: browser-only storage was criticised ("what if I change PC/browser"); the developer of that free tool agreed backup is needed. S26
- F8 single: missing inputs named: pre- and post-processing time, licence cost of a model, scrap rate. S26
- F9 single: sellers send slicer screenshots to custom-order clients for approval and want cost and time totals hidden. S28
- F10 single: one reply says many people would rather not know the true cost; another user says the figure stops them asking silly prices. S26
- F11 pattern: little visible traction for new paid tools: no independent reviews found for MakerQuote, LayerMath or Printforge; PolyQuote's posts drew 0-1 reactions; Calcumake's domain is gone about 13 months after launch. LayerMath's "312 makers" is its own claim. S5 S8 S16 S24 S29
- F12 single: MakerOS, the funded early tool, went transaction fee (2016) to trial-only per seat (2019) to free plus $239/month flat (2021-22), was bought (search result: Shapeways, 2022), and its domain now redirects to the founder's personal site. S18 S19 S20 S21
- F13 some: distribution used by these tools is free calculators and guide/compare articles for search, plus affiliate or referral schemes. S8 S13 S14 S16
- F14 some: they target Etsy sellers and print farms first, then custom-job shops; none leads with hobbyists only. S3 S6 S16

## Candidates
- Keep calculation and saving free and uncapped, and say so up front (F1, F2): exists (features); partly (the message).
- Do not build a pricing API: PolyQuote shows no visible uptake (F11): agrees with last run; not built.
- Do not build Etsy order sync for now: it is rivals' paid, account-and-server feature (F4): agrees with last run.
- Deduct filament from spool stock when a quote is saved or marked printed (F4): partly (inventory and forecast exist; brief.md lists no auto-deduct, check the code).
- Visible backup state or reminder for local-only users (F7): partly (JSON backup and sync exist; no reminder listed).
- Separate prep and post-processing time fields, or a clearer hint on labour (F8): partly (labour exists).
- Per-item licence/design fee line (F8): partly (BOM add-ons can carry it; a preset or label would do).
- Customer-safe view with no internal costs (F9): exists (printed quote, share link); check the share link hides costs.
- Keep the quick path short: drop file, get price; extra inputs optional (F6): partly.
- Search-friendly guide or single-purpose calculator pages as distribution (F13): not listed in brief.md.
- Optional revenue with no paywall: donation link or disclosed affiliate links (F13; the German developer uses Ko-fi): not listed.
- Do not chase invoicing, CRM or job boards to match Printforge (F4, F11): agrees with last run on invoices/MRP.

## Detail
### MakerQuote (S1-S5)
- Malta domain. Team says they ran small print businesses; began as a spreadsheet in 2024; 2025 added inventory, printer profiles, shareable quotes. Targets "Etsy sellers, print farms, and custom-job shops".
- Cost calculator (material, machine, electricity, labour, overhead, hardware), quote to invoice, PDF and email, payment status, VAT terms, filament/hardware/packaging stock with auto-deduct on invoice and low-stock alerts, printer maintenance logs, SKU catalogue, clients, share links, 18+ currencies, dashboard, dark mode, AI market-rate suggestions.
- Free EUR 0: calculator, AI suggestions, 1 printer, PLA/PETG/ABS presets, 5 saved quotes. PRO EUR 7.99/month: unlimited, invoices, inventory, clients, catalogue, PDF. Monthly only; annual on roadmap. The free-plan list and comparison table disagree.
- Without an account: screenshot tour only, no live calculator. Claims first quote "under 15 minutes". No changelog, no blog, no Wayback captures of home or pricing.
### MakerOS (S18-S22)
- 2015-09 public beta: free with 3% plus card fee; VoIP $20/month, automatic quoting $60/month, $400/month bundle without the fee for shops at $5,000+/month.
- 2016-06: "Free during beta", all features, 10% + $0.75 per transaction. Audience: print services, design houses, fab shops, makerspaces.
- 2019-07: 30-day trial, no free plan; Basic/Pro/Business/Enterprise per admin per month (amounts not recovered); autoquoter in Pro and up; platform fee 3%, 1% or 0% plus $0.50.
- 2021-03 and 2022-03: Free $0 again (10 seats, 30 GB, no card); Business $239/month ($191 annual), 20 seats; card fee 3.9% + $0.80 free, 2.9% + $0.80 paid. Audience widened to CNC, fab labs, designers, enterprise.
- From search summaries only, pages not opened: raised $530K (2016); acquired by Shapeways 2022; that software business sold 2024; one Capterra review calls it slow.
### LayerMath (S6-S14)
- One independent maker, UK-centric, "Profitability OS for 3D print sellers". Vendor headline: "42% of 3D print sellers underprice by £2+ per order" (not verified).
- 2026-03/04: free = material, electricity, country shipping, platform fees, markup, G-code import. Pro held multi-material, depreciation, labour, failure, packaging, overhead, batch, VAT, printers, spools, SKUs, history, analytics, Etsy CSV import.
- 2026-08-17 and later: those cost inputs are free "forever". Pro GBP 9/month (18% off annual, 30-day trial, no card, 7-day refund): last 50 quotes, products, cross-device sync, Etsy API order sync, revenue dashboard, 90-day history, printers, filament stock, SKUs, analytics, farm simulator. Business tier "coming soon".
- Stale text: free-calculator page still marks some inputs Pro-only; home page still shows an "Etsy Seller £5/month" tier missing from pricing.
- Calculator works without an account. After the trial the account pauses; data kept 30 days.
- 45+ free calculators, 44 posts mostly dated March 2026, Amazon affiliate links, referral discount and affiliate programme. No changelog (404). "312 makers", 4.8/5: own claims.
### Printforge CRM (S15-S17)
- Founder in NSW who sells prints. Reason for building: spreadsheets missed depreciation, power, failures, labour; other tools lacked quoting or invoicing, or charged $40+/month. Grew from calculator to PDF quotes, Stripe invoices, job tracking, CRM, Shopify/Xero, a local-shop marketplace.
- STL/G-code upload, numbered quote to invoice, GST/ABN, clients, 7-stage board, farm calendar, stock, upload widget, approval portal, AI quote assistant, model generators, Etsy/Shopify/Xero/Stripe/Drive integrations.
- AUD per month (monthly / annual equivalent): Hobby 0, Maker 4/4, Starter 12/9, Pro 24/18, Scale 49/39. Paid starts at emailing quotes, approval portal, logo, upload widget, card payment; CSV export and unlimited records are Starter; integrations are Scale. 14-day trial, no card.
- Without an account: calculator and a sample-data demo from request to payment. Claims first quote "under 5 minutes". Changelog and roadmap need login.
- Wayback: printforge.com.au was a coming-soon page (2024-12) and the founder's own shop (2025-10); CRM subdomain first captured 2026-09. No price history.
### PolyQuote (S23-S25)
- Side project of a UK Etsy print shop: REST API (filament type, weight, time, markup to cost, failure buffer, packaging, Etsy fees, price in GBP/USD/EUR), 7 filaments, Sheets formula. Developers and spreadsheet users.
- Site: Free 200 calls, Maker GBP 5/month 5,000, Pro GBP 15/month 25,000. Its 2026-06-12 article says from GBP 8/month: changed or inconsistent. Article admits no G-code import, multi-material or country shipping; a commenter corrects its rival table. 4 posts May-June 2026, 0-1 reactions.
### Customer and maker voices
- S26, German thread, Aug-Sep 2026, about a different free browser-local "PrintForge": praise for navigation and for not asking silly prices; asks for slicer import; "why not Excel" from three replies; backup worry; developer says free, paid for companies. Tally: spreadsheet enough or better 3, input gaps 2, positive 2.
- S27, Bambu forum, 2026-01 to 05, 19 posts, 913 views: Excel cost sheet because the slicer view "hasn’t really convinced users"; 2 ask for the file; later simplified; one reply charges friends material x 2.
- S28, Bambu forum, 2024-05, 37 posts, 1330 views: screenshot approval for Etsy custom orders; a reply found online sheets itemising filament, time, parts, labour, wear.
- S29, Show HN 2025-11-27: built own tool after finding no saving and no multi-plate/multi-filament elsewhere; 1 point.
### Other 2026 entrants seen
- 3DPCC (S30): Free 3 quotes/3 materials/1 printer; Mini $70/year unlimited, PDF, batch; PRO $150/year inventory, products, customers, orders, slicer import; account needed.
- Names from search only, not opened: Print Room HQ, Calcura3D, AutoQuote3D, PrintMate, Spoolo, a $24.99 spreadsheet on Gumroad.

## Not reached
- capterra.com/p/10037915/Printforge (403); fabbaloo.com MakerOS interview (403).
- Printforge changelog and roadmap (login); MakerQuote in-app screens (account).
- MakerOS 2019 per-seat dollar amounts (script-rendered); Shapeways acquisition pages (search summaries only).
- calcumake.com (did not resolve; Wayback captures listed to 2026-07).
- Reddit: no threads surfaced.

## Sources
Undated pages are marked "n.d.". All opened 2026-12-23.
S1 https://makerquote.digico.com.mt/ - MakerQuote home - 2026
S2 https://makerquote.digico.com.mt/features - features - n.d.
S3 https://makerquote.digico.com.mt/about - history - n.d.
S4 https://makerquote.digico.com.mt/demo - screenshot tour - n.d.
S5 https://makerquote.digico.com.mt/pricing - pricing - n.d.
S6 https://layermath.com/about - about - 2026
S7 https://layermath.com/ - home - 2026
S8 https://layermath.com/pricing - pricing - 2026
S9 https://web.archive.org/web/20260325041838/https://layermath.com/ - old home - 2026-03-25
S10 https://web.archive.org/web/20260406005837/https://layermath.com/ - old home - 2026-04-06
S11 https://web.archive.org/web/20260817225400/https://layermath.com/pricing - old pricing - 2026-08-17
S12 https://web.archive.org/web/20261022154845/https://layermath.com/pricing - old pricing - 2026-10-22
S13 https://layermath.com/free-calculator - calculator page - n.d.
S14 https://layermath.com/blog - blog index - 2026
S15 https://crm.printforge.com.au/about - founder story - n.d.
S16 https://crm.printforge.com.au/ - home and /demo - n.d.
S17 https://crm.printforge.com.au/learn/understanding-plans-and-tiers - plans - n.d.
S18 https://3dprint.com/95303/makeros-public-beta-launch/ - launch article - 2015-09-11
S19 https://web.archive.org/web/20160622135222/https://makeros.com/pricing - 2016-06-22
S20 https://web.archive.org/web/20190718/https://makeros.com/pricing - 2019-07-18
S21 https://web.archive.org/web/20210308/https://makeros.com/pricing - 2021-03-08
S22 https://web.archive.org/web/20220327/https://makeros.com/pricing - 2022-03-27
S23 https://polyform-site.pages.dev/ and /api.html - PolyQuote - n.d.
S24 https://dev.to/api/articles?username=polyformprints - post list - 2026-05/06
S25 https://dev.to/polyformprints/i-compared-every-free-3d-print-pricing-calculator-heres-what-i-found-2026-2l7n - comparison - 2026-06-12
S26 https://forum.drucktipps3d.de/forum/thread/49706-3d-druck-richtig-kalkulieren-ich-suche-feedback-f%C3%BCr-printforge/ - maker thread - 2026-08/09
S27 https://forum.bambulab.com/t/221025 - maker thread - 2026-01-01
S28 https://forum.bambulab.com/t/76091 - maker thread - 2024-05
S29 https://news.ycombinator.com/item?id=46064652 - Show HN - 2025-11-27
S30 https://3dpcc.com/ - pricing - 2026
