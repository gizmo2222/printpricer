# r3-repricing-margins

Claude Sonnet 5.6, 2026-12-23 (round three, last). About 33 pages or threads opened, plus the US/GB review feeds of
30 App Store apps (3,742 reviews read, keyword-filtered). About 25 web searches, plus Discourse and GitHub issue
searches. Reddit not tried.

## Findings

- F1 [pattern] Costs move, but in steps: Bambu cut filament prices 16 Sep 2026 (S1); USPS set a holiday surcharge for
  4 Oct 2026 to 17 Jan 2027 (S2); Etsy changed its regulatory fee 22 Jun 2026, e.g. UK 0.32 to 0.48% (S3).
  Other 2026 USPS, Ofgem and EIA changes were seen only in search summaries and are not relied on here.
- F2 [some] Retailers who describe a trigger re-price at restock or at a set review (season, year), not at once on
  every change. Nobody mentions re-pricing when a listing renews. Shop owners at large, few print sellers. S4 S5 S6
- F3 [some] Many hold prices or change something else (package size, recipe) when costs rise. S4 S5 S7
- F4 [some] "Re-price from replacement cost" and "show old and new cost before applying" are advised, mostly by app
  developers and consultants, not by sellers reporting what they did. S8 S9
- F5 [single] No first-person request to re-cost a saved 3D-print product, and no complaint about a price changing by
  itself, was found. The fear of automatic change is neither confirmed nor refuted.
- F6 [code] The app already re-prices saved products by itself when settings or the printer change; only filament
  price (and the product's own packaging, shipping, BOM) is frozen. products.js:298-311, 365-377.
- F7 [pattern] People do get caught by markup called margin: one seller got 33.33% from a "cost x 50%" recipe (S10);
  two separate app reviewers (2016, 2018) reported a craft pricing app's % was markup, not margin (S11). Three
  independent cases over 2016-2025. None is about a 3D-print tool.
- F8 [some] Others correct the mix-up for them: a Shopify replier (97.6% markup = 49.4% margin), another in a pricing
  thread, a maker of a print calculator, and a shop-repricing poster ("from margin, not markup"). S8 S12 S13 S14
- F9 [single] One print calculator labels it "Target Profit Margin" with the formula as helper text. S15
- F10 [some] Price-first happens when the market or buyer sets the price: a client offering "$8 a part" (relayed by a
  toolmaker, S16); a seller who sold at £45 and kept £32.50 (S17); a new seller whose tool showed a loss (S18).
- F11 [some] Reseller fee calculators are built price-first and are praised for showing profit and margin % (S19).
  Among maker forum questions opened, cost-to-price dominates (S13 S20). No ratio is claimed: the sample is tiny.
- F12 [some] Fees are the cost people report as a surprise: 4 people (S17, S21 twice, S22). Own time: 2 (S21, S23),
  plus advice that it is "the expensive part" (S20). Failed prints: 0 first-person surprises. Postage: 0 opened.

## Candidates

- C1 Profit at the entered target price (amount, % of price, per print hour). partly: only the difference is shown
  (calc.js:287-297); break-even and profit per hour at the calculated price exist. F10 F11. Strongest.
- C2 Rename "Profit margin" to "Markup on cost" and show profit as % of price. missing. F7 F8 F9.
- C3 Quiet "filament price changed since saved" note on a product card, with a per-product "use today's price".
  missing (loading a product keeps the old price, products.js:217-222). F2 F4 F5 F6. Weak demand.
- C4 Fees shown as their own amount where the seller sets a price (part of C1). partly. F12.

## Detail

### Verdicts

**(a) Re-pricing saved products: build something smaller (C3). Confidence low on demand, medium on design.**
- Of the four choices, take the quiet card note. No bulk button, no automatic change.
- Smallest version: when a product's saved $/kg differs from the matched spool's current $/kg, one line:
  "Filament now $X/kg (saved $Y): price would be $Z" and a "Use today's price" button. No match by name, no note.
- Suggested threshold (my choice, not from evidence): only when the product price moves by 1% or more.
- Size M (compare, render, button, tests, cache-bust). No stored field: it rewrites the existing filaments[].costPerKg.
- Catch: spoolIdByName takes the first spool with that name (products.js:182-187). With two spools of one name at
  different prices, choose the newest purchasedAt or stay silent.
- Scale: 100 g going from $20 to $16/kg is $0.40 of cost. It is a small effect for most prints.
- Leaving it alone is defensible. Nothing found says people will miss it.

**(b) Margin or markup: build it (C2). Confidence medium-high.**
- Smallest version: label "Markup on cost" at index.html:520 and :258, calc.js:255, spec sheet products.js:491;
  helper "Added on top of cost. 30% markup is 23% of the price, before fees."; one row "Profit $X = Y% of price".
- Also check the archive "Margin" total (archive.js:201), the help formula (index.html:732, 909, 936) and the tour.
  Keep the key marginPct and the CSV column name "margin" (archive.js:664).
- Do not silently switch the math to true margin: saved settings would change every price.
- Size S. No stored field.

**(c) What does this price earn me: build it (C1). Confidence medium.**
- Smallest version: under the existing target line, "At $12.00: profit $X (Y% of price), $Z per print hour, fees $F".
  Negative profit reads as a loss. Same fee and failure basis as the break-even row (index.html:283-284).
- Size S. No stored field (the target price is already held per estimate and product).
- Build (b) and (c) together: one "% of price" helper serves both.

**(d)** Show fees as an amount next to the target-price profit; own time already has a labour line. Nothing found
justifies a new failed-print or postage warning.

### Re-pricing voices (who, what they did)
- S4 (Nov 2022, 12 of 25 replies seen): restock trigger 3 (incl. candles: "I adjust prices as I order new Items."),
  seasonal 1, after a cost rise or before holidays 3, one unchanged, one changed package contents.
- S5 (Jun 2026): one prefers "a single price increase once a year"; a silk studio: "we haven't raised our prices";
  one runs margins "on basically every single restock order"; one dislikes raising; others raised.
- S6 (Dec 2021): one planned a rise "next season" after cost of goods rose; one advised pricing the next batch at
  current costs.
- S7 (Mar-Apr 2024, soap, olive oil price): most replies that act changed recipe; none said they re-priced.
- S8 (Dec 2026): a developer warns a cost that changes "with no visible reason" is noticed weeks later.
- S1 thread: no seller said they re-priced after the filament cut.
- Tools: Stocksmith recalculates costs on a new purchase but not selling prices, and advises a 3-month review (S24).

### Fee surprise quotes
- "I wasn't aware of the fee structure." (S17, Jul 2022)
- "The fees are very high" (S21, Oct 2026); a second seller there: "incredibly high".
- A MakerWorld creator was surprised by the PayPal fee on top: "almost 25% gone!" (S22, Mar 2025)

### Do not build
- Automatic re-pricing or a bulk "re-price all" button: no seller asked for either.
- Fee, postage or electricity change tracking: needs upkeep by hand, and no one asked. (Stale fee presets are a
  separate matter, covered in gap-pricing-math.)
- A true-margin input mode in this step: relabel first.

## Not reached
- https://www.cakecentral.com/forum/t/733832/ and /732781/ - cake sellers' re-pricing cadence (DNS failure twice).
- https://www.dyesubforum.co.uk/viewtopic.php?p=147484 - Etsy fee surprise (HTTP 403).
- https://www.ukbusinessforums.co.uk/threads/tiny-if-any-margins-on-ebay-sales.406397/ - margin surprises (403).
- https://www.capterra.com/p/207446/Recipe-Cost-Calculator/reviews/ - views on automatic cost updates (403).
- lumberjocks search timed out; Reddit not attempted by instruction.

## Sources
S1 https://forum.bambulab.com/t/259832 - Bambu price cut thread - Sep 2026 - 2026-12-23
S2 https://about.usps.com/newsroom/national-releases/2026/0825-usps-announces-temporary-price-change-for-2026-holiday-shipping-season.htm - USPS release - 2026-08-25 - 2026-12-23
S3 https://www.alura.io/news/regulatory-operating-fee-june-2026 - tool maker on Etsy fee change - announced 2026-04-22 - 2026-12-23
S4 https://community.squareup.com/t5/Community-Corner/Have-you-made-any-pricing-changes-recently-and-how-do-you/m-p/615056 - seller thread - Nov 2022 - 2026-12-23
S5 https://community.squareup.com/t5/Retail-eCommerce/Inflationary-Pressures-Retailers-Response/m-p/844883 - seller thread - Jun 2026 - 2026-12-23
S6 https://soapmakingforum.com/threads/prices.86285/ - soap sellers on pricing - Dec 2021 - 2026-12-23
S7 https://soapmakingforum.com/threads/how-are-you-offsetting-the-cost-of-olive-oil.92545/ - soap makers - Mar-Apr 2024 - 2026-12-23
S8 https://community.shopify.com/t/742082 - which cost to keep when re-pricing - Dec 2026 - 2026-12-23
S9 https://community.shopify.com/t/714773 and /728335 - shop re-pricing threads - Nov-Dec 2026 - 2026-12-23
S10 https://community.shopify.com/t/389525 - seller surprised by 33.33% margin - Jan 2025 - 2026-12-23
S11 https://itunes.apple.com/us/rss/customerreviews/id=725600238/sortby=mostrecent/json - Craft Pricing Calculator reviews - 2016-11-22, 2018-10-24 - 2026-12-23
S12 https://community.shopify.com/t/742991 and /408905 - repliers on markup vs margin - 2026 - 2026-12-23
S13 https://forum.bambulab.com/t/256018 - print pricing question - Jul 2026 - 2026-12-23
S14 https://forum.bambulab.com/t/260689 - calculator feature request - Oct-Dec 2026 - 2026-12-23
S15 https://3dquotelab.com - print quote calculator - undated - 2026-12-23
S16 https://forum.bambulab.com/t/264614 - toolmaker relaying a shop owner - 2026-12-17 - 2026-12-23
S17 https://forums.overclockers.co.uk/threads/etsy.18954640 - first Etsy sale - Jul 2022 - 2026-12-23
S18 https://community.shopify.com/t/189253 - loss shown at a set margin - Feb 2023 - 2026-12-23
S19 App Store reviews: Salecalc for eBay (id 939477366), eProfit (id 1478307514) - 2014-2024 - 2026-12-23
S20 https://forum.bambulab.com/t/197260 - hourly rate question - Sep 2025 to Dec 2026 - 2026-12-23
S21 https://www.mumsnet.com/talk/small_business/5589663-etsy-business - seller thread - Oct-Dec 2026 - 2026-12-23
S22 https://forum.bambulab.com/t/151230 - creator fee complaint - Mar 2025 - 2026-12-23
S23 https://community.prusa3d.com/forum/english-forum-general-discussion-announcements-and-releases/let-s-talk-business/ - print sellers - 2019-2022 - 2026-12-23
S24 https://stocksmith.io/blog/how-to-reprice-when-ingredient-costs-rise - vendor guide - undated - 2026-12-23
