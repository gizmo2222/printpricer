# Marketplace fee presets against official pages (id: gap-fee-presets)
Claude Sonnet 5.6, 2026-12-23. About 48 page fetches (failures included), 15 forum threads, about 29 searches.

## Findings
- F1 (single, official) eBay preset 13.25% + $0.30 is stale: US is 13.6% to $7,500, $0.40 per order over $10. S6
- F2 (single, official) eBay private sellers pay no final value fee in AU (under AU$25,000 a year); UK private sellers no selling fee (search summary only). Preset charges them the full fee. S7 S8
- F3 (single, official) Offsite ads hit only attributed orders: 15% (under $10k, can opt out) or 12% (mandatory), cap $100. The preset puts 15% on every sale. S3
- F4 (single, official) Etsy regulatory fee since 2026-06-22: UK 0.48, FR 1.14, IT 0.80, ES 0.88, TR 1.67, HU 1.97, IN 0.05%; CA 0.50% per help page. No preset has it. S2 S4
- F5 (single, official) Etsy processing by country: US 3%+$0.25; UK 4%+£0.20; DE FR ES IT 4%+€0.30; CA AU 3% (4% international); TR 6.5%+14 TRY. S5
- F6 (single, official) Etsy auto-renew charges $0.20 per extra unit sold in one order; the app charges $0.20 once. S1
- F7 (single, official) Shopify Basic card rate differs: US 2.9%+30¢, UK 2%+25p, AU 1.7%+30c, CA 2.8%+30c. Preset is US only. S12
- F8 (pattern) Fee rates move about yearly or faster: Etsy regulatory 2021, 2023-06, 2026-06; transaction 2018, 2022; eBay above preset; TikTok change dated 2026. S2 S4 S6 S19
- F9 (some) Other calculators go stale too: Craftybase still shows pre-June regulatory rates; none of 4 opened dates its rates per preset. S20-S23
- F10 (single, weak) Own-channel statements in forum sample: 99 posters, 15 threads: Etsy 2, own store + markets and fairs 1, dislikes eBay/Marketplace 1. Not enough to rank channels. S24-S26

## Candidates
- Update eBay preset to 13.6% + $0.40 (F1): partly (preset exists, stale); change.
- Offsite ads honest (F3): partly; change. Label "order that came from an ad", add 12% row. $100 cap optional.
- Country rows for Etsy (F4 F5): missing (custom preset = partly); offer.
- "Rates checked <month year>" line beside the select (F8 F9): missing; offer. Strongest, see Detail.
- eBay private seller UK/AU (F2): partly ("None" preset gives the right zero); one help line.
- Etsy listing fee per unit (F6): missing; change.
- Live rate fetching, per-category referral tables, VAT-on-fees model: not-do.

## Detail

### Code (read)
- Presets `printpricer/js/state.js:11-21`; comment says "typical published rates", no date. Settings default `state.js:43-48`.
- Fee maths `printpricer/js/calc.js:34-53`: listing + price×(txn%+pay%) + flat, once per order; no cap, threshold or minimum. Unknown preset key falls back to `none` (fee 0).
- Fee base is gross including shipping and VAT, `calc.js` about 150-168. UI options `printpricer/index.html:610-665`.
- `firestore.rules:339` accepts any string or number for `marketplacePreset`; `:327-331` lists allowed settings keys.

| preset (state.js line) | listing | txn % | pay % | flat | cap |
|---|---|---|---|---|---|
| none (14) | 0 | 0 | 0 | 0 | none |
| etsy (15) | 0.20 | 6.5 | 3 | 0.25 | none |
| etsyOffsite (16) | 0.20 | 21.5 | 3 | 0.25 | none |
| ebay (17) | 0 | 13.25 | 0 | 0.30 | none |
| amazon (18) | 0 | 15 | 0 | 0 | none |
| shopify (19) | 0 | 0 | 2.9 | 0.30 | none |
| custom (20) | 0 | 0 | 0 | 0 | none |

### (a) Preset against official, one unit, $5 shipping. Sale = $25 and $65 charged
Error = preset minus official (minus means the app understates cost).
| preset | official today (date; source) | $20 sale | $60 sale |
|---|---|---|---|
| etsy (US) | 6.5% + 3% + $0.25 + $0.20 (read 12-23; S1 S5) | 0 | 0 |
| etsy, qty 10 | +$0.20 per extra unit (S1) | -$1.80 | -$1.80 |
| etsyOffsite, ad order, under $10k | 15% (S3) | 0 | 0 |
| etsyOffsite, ad order, $10k+ | 12% | +$0.75 | +$1.95 |
| etsyOffsite, order not from ad | 0% | +$3.75 | +$9.75 |
| ebay (US, most categories) | 13.6% + $0.40 (page undated; S6) | -$0.19 | -$0.33 |
| ebay, AU/UK private | 0 (AU page 2026-12-18; S7) | +$3.61 | +$8.91 |
| amazon (US Home, Toys) | 15%, min $0.30 (S9); Handmade same (S10) | 0 | 0 |
| amazon Individual plan | +$0.99 per item (S9) | -$0.99 | -$0.99 |
| shopify (US Basic) | 2.9% + 30¢ (S12) | 0 | 0 |

AU/UK private and local-currency rows use 25 and 65 units of that currency.

### Marketplaces with no preset (none has a cap in the figures seen)
| site | rate seen | date of page or check | strength of evidence |
|---|---|---|---|
| PayPal US | Checkout 3.49%+$0.49; goods and services 2.99%; +1.50% international | updated 2026-11-04 | official S13 |
| Stripe US | 2.9%+$0.30 | read 12-23 | official S14 |
| Square US | free plan 2.6%+15¢ in person, 3.3%+30¢ online | read 12-23 | official S15 |
| Mercari US | 10% of price + shipping | from 2025-01-06 | official S16 |
| TikTok Shop US | 6% (8% claimed from 2026-08-04) | checked 12-06/09 | search summary only S19 |
| Facebook | 10%, min $0.80, local pickup 0 | since 2024-04-15 | search summary only |
| Depop | US/UK 0% selling + processing 3.3%+$0.45 / 2.9%+£0.30 | undated | search summary only |
| Faire | 15% + $10 new customer | undated | search summary only |
| Vinted | private 0% (buyer pays) | 2026 | search summary only |
| Allegro | 4.5-11% home and garden | undated | search summary only |
| Kaufland | 6-16% + €39.95-59.95 a month | undated | search summary only |
| Craft fairs | booth fee, about $75-750; commission rare | 2026 | search summary only |
| Walmart, Mercado Libre | not reached | - | - |
A booth fee is per event, not per order, so the custom preset's listing fee does not fit it.

### (b) By country: Etsy, preset error on 25 / 65 in local units (item + shipping)
| country | processing | regulatory | preset understates |
|---|---|---|---|
| US | 3% + $0.25 | none | 0 / 0 |
| UK | 4% + £0.20 | 0.48% | 0.32 / 0.91 |
| Canada | 3% + C$0.25 (4% intl) | 0.50% | 0.12 / 0.33 |
| Australia | 3% + A$0.25 (4% intl) | none | 0 / 0 |
| Germany | 4% + €0.30 | none | 0.30 / 0.70 |
| France | 4% + €0.30 | 1.14% | 0.58 / 1.44 |
| Spain | 4% + €0.30 | 0.88% | 0.52 / 1.27 |
| Italy | 4% + €0.30 | 0.80% | 0.50 / 1.22 |
| Türkiye | 6.5% + 14 TRY | 1.67% | on 800 / 2,400 TRY: about 63 / 146 TRY (7.9% / 6.1%) |
- The listing fee was left at 0.20 local units (it is $0.20 converted); Türkiye assumes 40 TRY per dollar, not checked.
- VAT on fees: Etsy charges it in the UK, Türkiye and much of the EU when no VAT ID is on file (search summary S27). The rate was not confirmed on an official page. Etsy help says it "may vary" (S1).
- eBay UK business (updated 2026-12-01, S8): Crafts and Everything Else 12.9%, Home 11.9% to £500, plus £0.40 and 0.35% regulatory, excluding VAT. Preset against Crafts: -£0.10 before VAT; about -£0.84 / -£1.90 if 20% VAT is added.
- eBay CA: 13.6% + C$0.40 (S28). Amazon UK: Home 8% to £20 then 15%, Handmade 12%, min £0.25 (S11).
- Shopify preset overstates on 25 / 65: UK 0.28 / 0.64, AU 0.30 / 0.78, CA 0.03 / 0.07. Germany page showed US dollars, so EUR unconfirmed.

### (c) Offsite ads
- The seller pays, on the order the ad brought: "15%" or "12%", cap $100 per order (S3). Buyer click within 30 days (search summary; S22 says the same).
- App: 15% on every sale using the preset; no 12%, no cap. The cap matters only above $667 (15%) or $833 (12%), rare for prints.
- Even the current label "(15% on top of Etsy)" does not say it applies to some orders only.

### (d) Which marketplaces sellers say they use
- Own-selling statements in 15 Bambu forum threads, 99 posters: 4 relevant people.
  - 2 have an Etsy shop, 2024-02: "I have a shop on Etsy" (S24).
  - 1: "I sell through my own store and at markets and fairs", 2026-12-17 (S25).
  - 1: "not a fan of selling on eBay or Marketplace", 2026-04-01 (S26).
- One thread names a Turkish Trendyol seller of prints (S29). Hacker News search: none.
- No seller survey with channel shares was found (one search). Vendor guides put Etsy first; that is not evidence.

### (e) How often rates change, and freshness elsewhere
- Changes seen: Etsy transaction 3.5 to 5% (2018), to 6.5% (2022-04) (search summary); regulatory 2021, 2023-06, 2026-06-22; eBay 13.6% now; Amazon UK Home change dated 2027-01-15; PayPal page updated 2026-11.
- Craftybase: changelog last March 2026 (exchange rates); shows Türkiye 2.27, FR 0.47, UK 0.32, CA 1.15: six months stale (S20). Its own example figures do not add up.
- Tradelle: 22 countries, mentions the 2026-06-22 update, no verified date; its 9 rows match Etsy (S21).
- Size.ly: "2026" US rates, no date (S22).
- LayerMath: page "Last reviewed 19 May 2026"; promises dated sources; presets carry no date (S23).
- None of the four fetches live rates visibly. All are hand-kept.

### (f) Rows to change, largest money error first
1. `ebay` for UK/AU private sellers: whole fee wrong (+3.61 / +8.91). Fix with a help line: choose "None". No row needed.
2. `etsyOffsite`: up to +$3.75 / +$9.75. Relabel "this order came from an offsite ad (15%)"; add `etsyOffsite12` (txn 18.5).
3. Etsy Türkiye: 6-8% of the sale. Add row (6.5+1.67, 6.5, 14).
4. Etsy quantity: add $0.20 × (quantity - 1) for Etsy presets (-$1.80 at 10 units).
5. Etsy FR (7.64, 4, 0.30), ES (7.38), IT (7.30), UK (6.98, 4, 0.20), CA (7.0, 3, 0.25), DE (6.5, 4, 0.30): 0.3 to 1.4.
6. `ebay` US: txnPct 13.6, flat 0.40 (under $10 is 0.30): -0.19 / -0.33. Affects the most users of this list, cheapest fix.
7. Shopify non-US: leave; hint only (error under 1).

Country choice: do not add a country setting. Add a few preset rows to `MARKETPLACE_PRESETS` and the matching options in `index.html`, with the regulatory fee folded into txnPct.

Smallest version worth building (strongest candidate): edit the eBay row, relabel offsite ads, and print "Rates checked December 2026. Verify on your marketplace's fee page." under the select. No new stored field, no `firestore.rules` change.
New rows also need no new field: `marketplacePreset` takes any string (`firestore.rules:339`). Caveat: a group member on an older cached client would compute a fee of 0 for an unknown key (`calc.js:38`), so note it or make the fallback visible. Keep cache-bust numbers in step.

### Do not build
- Live rate fetching: official Etsy legal pages refuse automated requests (403), and the app has no server.
- Category tables for eBay and Amazon: many rows, stale fast; the custom preset covers them.
- Rows for sites with search-summary figures only (TikTok, Facebook, Depop, Faire) until read officially.
- VAT on fees until the rate and base are read on an official page.

## Not reached
- https://www.etsy.com/legal/fees/ and /legal/etsy-payments/: 403. A scripted download of their Wayback copies was denied by the permission classifier; not retried by any route. Help-center pages used instead, so effective dates of processing rates are unknown.
- help.etsy.com articles 360000343408, 360000315908, 115014516467 (VAT on fees): 404 or 403.
- seller-us.tiktok.com fee essay (404): official TikTok rate.
- facebook.com/business/help/223030991929920: opened, no figures. Depop help: 403.
- marketplacelearn.walmart.com referral fees: empty page. Vinted help: no figures.
- kaufland.de conditions: 403. Allegro, Mercado Libre: no official page opened.
- UK eBay private-seller page: search summary only.
- Reddit: not tried (refused from here).

## Sources
All opened 2026-12-23. "undated" = no publish date seen.
- S1 https://help.etsy.com/hc/en-us/articles/115014483627 - Etsy help, fees - undated
- S2 https://help.etsy.com/hc/en-gb/articles/1500011073202 - regulatory operating fee - undated
- S3 https://help.etsy.com/hc/en-us/articles/360000338367 - offsite ads - undated
- S4 https://community.etsy.com/forum/announcements-290/topic/regulatory-operating-fee-updates-for-some-markets-181930/ - Etsy announcement - effective 2026-06-22
- S5 https://help.etsy.com/hc/en-us/articles/115015628847 - payment processing by country - undated
- S6 https://www.ebay.com/help/selling/fees-credits-invoices/selling-fees?id=4822 - eBay US fees - undated
- S7 https://www.ebay.com.au/help/selling/fees-credits-invoices/selling-fees?id=4822 - eBay AU - 2026-12-18
- S8 https://www.ebay.co.uk/help/selling/fees-credits-invoices/fees-business-sellers?id=4809 - eBay UK business - 2026-12-01
- S9 https://sell.amazon.com/pricing - Amazon US - undated
- S10 https://sell.amazon.com/programs/handmade - Amazon Handmade - undated
- S11 https://sell.amazon.co.uk/pricing - Amazon UK - undated
- S12 https://www.shopify.com/pricing (also /uk, /au, /ca, /de) - undated
- S13 https://www.paypal.com/us/business/paypal-business-fees - 2026-11-04
- S14 https://stripe.com/pricing - undated
- S15 https://squareup.com/us/en/pricing - undated
- S16 https://www.mercari.com/us/help_center/article/169/ - from 2025-01-06
- S19 TikTok Shop: search summaries (dropified, taxomate) - 2026-12 - not opened
- S20 https://craftybase.com/etsy-fee-calculator - vendor calculator - changelog 2026-03
- S21 https://www.tradelle.io/tools/etsy-fee-calculator/ - vendor calculator - "2026"
- S22 https://www.size.ly/tools/etsy-fee-calculator - vendor calculator - "2026"
- S23 https://www.layermath.com/ - print pricing app - reviewed 2026-05-19
- S24 https://forum.bambulab.com/t/60923 - forum thread - 2024-02
- S25 https://forum.bambulab.com/t/264000 - forum thread - 2026-12
- S26 https://forum.bambulab.com/t/246107 - forum thread - 2026-04
- S27 https://help.etsy.com/hc/en-us/articles/360040584433 - VAT on seller fees - search summary, not opened
- S28 https://www.ebay.ca/help/selling/fees-credits-invoices/selling-fees?id=4822 - eBay CA - undated
- S29 https://forum.bambulab.com/t/263875 - forum thread - 2026-12-05
