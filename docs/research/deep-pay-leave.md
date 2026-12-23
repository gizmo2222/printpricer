# deep-pay-leave
Claude Sonnet 5.6, 2026-12-23. 144 voices coded by hand (116 store reviews, 28 forum/review-site posters). About 20 pages or threads opened that returned text, plus 12 review feeds with data; about 20 searches.

## Findings
- F1 [pattern] Price is the top reason paying users leave: 19 of 39 store-review cancel voices are price rises or too dear (21 of 42 with forums); billing trouble 7, locked out or paywalled 5. (S1-S3, S6, S8, S12)
- F2 [pattern] Taking away what was free, or locking people out of their own records, is the harshest complaint: Joist 9 cancel or leave voices; Invoice2go 2 cancel, 1 leave, 4 quit at the first screen. (S1, S3)
- F3 [pattern] "Used then left" (31): paywall/lock 8, ads 8, crash or won't open 5, data lost 3, missing feature 2, price 1, changed need 1, rigid or tedious (forum) 3. (S1-S5, S9, S11)
- F4 [pattern] "Tried once" (31): "plain sums, a spreadsheet does it" 8, paywall up front 7, ads 7, bug 3, wrong result or no own currency 3, other 3. Nearly all the "plain sums" and currency ones are one craft calculator and one cake app. (S4, S5)
- F5 [pattern] "Never started" (14, forum only): own spreadsheet is enough 7, price on market or value 3, no need or paper 2, rejects subscriptions 1, fears lock-in and builds own 1. (S9-S11, S13, S14)
- F6 [some] "Pays and stays" (26): years of records, time saved, documents that look professional and win jobs, staff able to price without the owner. One says the tool "pays for itself". (S1-S3, S6, S9, S10)
- F7 [some] Moment of paying: a free cap is hit or the app is learnt on the free tier and then upgraded (4 voices); paying to drop ads and support the maker, $1.99 (1); would pay if prices could be saved (1); wants paid tier on a laptop (1-2). No voice paid for a cost formula alone. (S1, S4-S6)
- F8 [some] Reused saved prices keep people: cake costers stay because an ingredient price is typed once and used in every recipe; a laser seller keeps a spreadsheet because one price change updates all quotes; a sign shop left software where a price change took weeks. (S5, S9, S11)
- F9 [single] Going back to a spreadsheet after using a tool is rare in this sample: 1 clear case (own Excel scope-of-work sheet, app could not shape it). Far more never left the spreadsheet (F5). (S6, S9-S11)
- F10 [pattern] Data loss or no way out drives anger and exits: phone change, account reset, deleted records after stopping payment (Joist, Invoice2go, CakeCost, Craftybase/Stocksmith, disputed by the maker). (S1, S3, S5, S8)
- F11 [pattern] Free plus ads that block opening lost a free calculator its users: 8 used-then-left and 7 tried-once voices, 2016-2023. (S4)
- F12 [some] Subscriptions for small or occasional users are rejected; a free rival is named as the exit (Wave from Joist and from QuickBooks). (S1, S9, S13)
- F13 [some] For this app: the price, paywall, billing and ad reasons are already absent. The removable ones left are data loss, "a spreadsheet does it better" (saved prices flow through) and rigidity (no minimum charge). (F1-F11 plus code)
- F14 [some] Paid offer: no evidence for a subscription or for gating anything now free. At most an optional one-off "support" payment (1 direct voice). Forum makers and users put cost tools at free. (S1, S4, S13, S14)

## Candidates
- "Back up your data" nudge: last-backup date (per-device localStorage key), one line when catalog/archive has entries and the date is over 30 days old or never, plus navigator.storage.persist(). build. PARTLY: download/restore exist (index.html:712, main.js:220, storage.js backup 172-240); no reminder or persist call found by grep. F10, F13. No new stored field on a synced doc, no rules change. STRONGEST.
- Reprice saved products from current spool prices: on a product whose filament name matches a spool with a different cost/kg, show both and a "use new price" button. build. MISSING: products keep a costPerKg snapshot (products.js:217-222, 304, 437); computeProductBreakdown (products.js:365-372) uses it; electricity, labour and margin already flow. Existing field only, no rules change. F8.
- Minimum order charge or per-order fee. build (check deep-order-fee for design). MISSING: grep of js and index.html found none. F13; evidence for it is in other notes, not this one.
- Logo on the printed quote. offer change at most. MISSING: name, email, notes only (share.js:77-79). Single voice (paywalled logo angered a Joist user); a synced setting needs a rules change first.
- Say on the page what stays free: no account, no ads, your data exports. offer change. F1, F2, F11. Not checked against current page copy.
- Keep: no ads, no cap, currency choice, several materials, saved catalog. exists (brief.md). F3, F4.

Do not build:
- Subscription, saved-item cap, export or history behind payment (F1, F2, F12).
- Ads or interstitials (F11).
- Forced account to open or read own data (F2).
- AI estimating as a paid add-on: a capped trial drew a "bait and switch" review (S6, single).
- Invoicing and card payments: it is what trades users pay for, and billing is where they get burnt; brief already excludes invoices.

## Detail
Method. Store reviews: Google Play (relevance and newest, up to 150 each, deduplicated) and one App Store feed, keyword-filtered to 340 of 1,338, then coded by hand from excerpts around the matched word. One review = one voice. Skipped where the state was unclear. Not a population rate: stores skew to complaints and the filter favours pay/leave words. "Free and stays" reviews are not in the five groups.

Counts (N never, T tried once, L used then left, C paid then cancelled or cancelling, P pays and stays)
| Source | N | T | L | C | P |
|---|---|---|---|---|---|
| Joist | - | 1 | 9 | 14 | 6 |
| Invoice2go | - | 5 | 2 | 15 | 5 |
| Jobber | - | 2 | 2 | 7 | 1 |
| ContractorPlus | - | 2 | 1 | 2 | 5 |
| Printavo app | - | 0 | 1 | 1 | 0 |
| Craft calculator + CakeCost | - | 21 | 13 | 0 | 1 |
| Forums and Shopify review | 14 | 0 | 3 | 3 | 8 |
| Total (144) | 14 | 31 | 31 | 42 | 26 |

Reasons, cancelled (42): price 19, billing 7, paywall/lock 5, changed need 3, bug 2, other 2 (one a PayPal switch), missing feature 1; forum 3 (Printavo rise and matrix limit, Stocksmith bill tripled, Sign Tracker cancel ignored).

Weight. Long-time payers (years stated) are the bulk of Joist and Invoice2go cancels, 2025-2026, after price rises; weigh them higher than one-minute uninstalls. Craft calculator ad complaints are mostly 2016-2022 and may be fixed; a 2026 review reports a three-item free limit.

Short quotes
- "it locks you out completely when you cancel." Joist, 2025-07 (S1)
- "£45 per month for this service just isn't worth it." Invoice2go, 2026-02 (S3)
- "Can do all this on a spreadsheet for my needs." CakeCost, 2022-11 (S5)
- "Makes app completely unusable. Had to uninstall" craft calculator, 2020-09 (S4)
- "I'll keep working it out myself thanks. Deleted." craft calculator, 2021-09 (S4)
- "I ended up using my customized excel SOW" ContractorPlus, 2023-06 (S6)
- "I prefer my spreadsheet because it has multiple projects in it" LightBurn forum, 2026-12 (S11)
- "CASper is VERY limiting, and takes WEEKS to adjust price ranges." 2011 (S9)
- "My bill tripled this year" Shopify review, 2023-12 (S8)

Forum notes
- LightBurn 194488 (2026-12): a vendor promotes an AI-written tool; three users answer with own sheet (1) and value/market pricing (2).
- Signs101 threads (2011-2022): spreadsheets and paid shop software side by side; a vendor-staff Excel post left out.
- T-shirt Board 26353 (2022-07): Printavo at about $3,500-4,000 a year after a 60% rise; one left, one planning to.
- Bambu 256018 and 260689 and Prusa calculator thread: already used in round one, not counted again.

## Not reached
- App Store review RSS: HTTP 403 after the first feed (Joist 592163563, Jobber 1014146758, Craft Pricing 725600238, Bakesy 1515139393, CakeCost 1555897547, Fillet 696313628).
- cakecentral.com/forum/t/785037, 614331, 712492: DNS failure; wanted CakeBoss pay/stay voices.
- Capterra Craftybase (.com, .co.nz) and CakeBoss: 403; search summaries suggest spreadsheet-to-Craftybase switches, not used.
- practicalmachinist (403), contractortalk (paid redirect), Trustpilot (not opened).
- community.etsy.com threads: 404; one "what equation or tool" thread seen only as a search summary.
- apps.shopify.com/craftybase/reviews: 404.
- Thin: laser, CNC, embroidery, vinyl first-person pay/leave; no Etsy profit-calculator voices (3 store reviews, none usable).

## Sources
S1 https://play.google.com/store/apps/details?id=com.joistapp.android.joist - 255 reviews - 2018-09 to 2026-12 - 2026-12-23
S2 https://play.google.com/store/apps/details?id=com.getjobber.jobber - 238 reviews - 2018-12 to 2026-12 - 2026-12-23
S3 https://play.google.com/store/apps/details?id=com.invoice2go.invoice2goplus and https://itunes.apple.com/us/rss/customerreviews/page=1/id=540236748/sortby=mostrecent/json - 283 + 50 reviews - 2018-09 to 2026-12 - 2026-12-23
S4 https://play.google.com/store/apps/details?id=co.uk.handmadeaberdeenshire.craftpricingcalculator - 162 reviews - 2013-12 to 2026-12 - 2026-12-23
S5 https://play.google.com/store/apps/details?id=net.cakecost.app - 83 reviews - 2021-10 to 2026-11 - 2026-12-23
S6 https://play.google.com/store/apps/details?id=contractorplus.app - 246 reviews - 2020-11 to 2026-12 - 2026-12-23
S7 https://play.google.com/store/apps/details?id=com.printavo - 8 reviews - 2023-03 to 2025-11 - 2026-12-23
S8 https://apps.shopify.com/reviews/1263216 - Stocksmith review - 2023-12 - 2026-12-23
S9 https://www.signs101.com/threads/pricing-software.86895 (pages 1 and 3) - forum - 2011 and 2016 - 2026-12-23
S10 https://www.signs101.com/threads/estimating-software.167764/ - forum - 2022-03 to 2026-09 - 2026-12-23
S11 https://forum.lightburnsoftware.com/t/194488 - forum, 20 of 27 posts - 2026-12 - 2026-12-23
S12 https://www.theshirtboard.com/index.php/topic,26353.0.html - forum - 2022-07 - 2026-12-23
S13 https://signs101.com/threads/software-for-estimating-only.161082 - forum - 2020-10 - 2026-12-23
S14 https://forum.bambulab.com/t/260689 - forum (round-one source, rechecked) - 2026-10 to 12 - 2026-12-23
