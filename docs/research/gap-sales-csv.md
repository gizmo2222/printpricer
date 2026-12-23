# gap-sales-csv: is importing a marketplace sales CSV worth it (brief question 5)

Claude Sonnet 5.6, 2026-12-23. About 30 pages and repo files opened, about 25 web and GitHub searches.

## Findings

**Verdict: never, as an order import; nothing to build now.** If Nick wants it anyway, "build small" means the
read-only check in C1.

- F1 (single) The last report did not say never. It rejected OAuth sync and said a CSV import "could come later". [S1]
- F2 (some) Etsy gives separate Orders and Order Items CSVs. Only Order Items has title, variations, quantity,
  price and Listing ID. Both have SKU, filled only if the seller set one. [S3 S4 S9]
- F3 (some) Neither gives true profit: Orders has only card processing fees, Order Items has none. Other fees are
  in the monthly statement, which has no SKU. [S4 S5 S6]
- F4 (some) Formats drift: a real Aug 2026 statement has two columns an older list lacks (Status, Availability
  Date); eBay users say their report changed a lot with no docs. [S4 S5 S11]
- F5 (some) Etsy's Orders CSV has lagged two weeks since 2025-07-14 (vendor quoting Etsy support, plus forum
  thread titles). Whether it still does, and for Order Items too, is unchecked. Useless for order intake. [S7 S8]
- F6 (pattern) Matching breaks: blank SKU; one SKU for all variations; identical titles merged; reused listings
  keep the old ID; multi-item Orders rows comma-join SKUs; eBay puts the fixed fee on one item. [S3 S11 S13 S14]
- F7 (pattern) People write their own importers: at least six unrelated GitHub projects or posts. Only one is
  clearly a 3D-print seller, and it uses the CSV to queue prints, not to find profit. [S14 S16-S20]
- F8 (single) No 3D-print seller was found asking for a CSV import on a forum. Reddit was unreachable, so this
  is weak evidence of absence. [S21 S22]
- F9 (some) Low-cost tools already cover it: MarginLedger (browser only, manual COGS), Picklist (free, pick list),
  Etsy-listed profit spreadsheets, Craftybase/Stocksmith (paid); FoxTrack (round one, free order import).
  [S13 S15 S23 S24]
- F10 (single) The app has no SKU, listing id or order id on products, archive entries or rules. [S2]

## Candidates

- C1 Read-only "sales check" (F2 F3 F6 F9): **missing**. Smallest version below. No new stored field, no rules
  change. Rank low; wait until a user asks.
- C2 Optional `sku` on a product (F6 F10): **missing**. Needs `firestore.rules` `validProduct` changed and deployed
  first. Not worth it alone: Listing ID or title plus a remembered manual match does the job.
- C3 CSV orders into the archive or spool deduction (F5 F6 F7): **partly** (manual Stamp & Archive does both).
  Do not build.
- C4 True profit from the monthly statement, or eBay/Amazon/TikTok/Shopify importers (F3 F4): **missing**. Do not
  build.

**Smallest version of C1**, if ever built:
1. Pick an Etsy Order Items CSV; reuse `parseCsv` (spools.js:74). Keep only Item Name, Variations, Quantity,
   Price, discount, SKU, Listing ID; drop buyer names and addresses at once.
2. Group by Listing ID + variations. The user picks a saved product per group; keep the picks in a device-only
   localStorage key.
3. Show units, item revenue, computed cost and estimated margin per product. Label fees "estimated from your
   preset" and costs "at today's prices". List unmatched rows.
4. Store no sales; create no archive entries; deduct nothing.

**Do not build:** OAuth sync; import that creates quotes or deducts stock; fee reconciliation; a tax report;
several marketplaces at once.

## Detail

### (a) Columns (opened unless marked)
- Etsy help names the types (listings, order items, orders, payment sales, deposits), not all columns. [S3]
- Order Items: Sale Date, Item Name, Buyer, Quantity, Price, Coupon Code, Coupon Details, Discount Amount,
  Shipping Discount, Order Shipping, Order Sales Tax, Item Total, Currency, Transaction ID, Listing ID, Date Paid,
  Date Shipped, Ship Name/Address, Order ID, Variations, Order Type, Listings Type, Payment Type, InPerson fields,
  VAT Paid by Buyer, SKU. [S4]
- Orders: Sale Date, Order ID, buyer names, Number of Items, Payment Method, address, Currency, Order Value,
  discounts, Shipping, Sales Tax, Order Total, Status, Card Processing Fees, Order Net, Adjusted totals, SKU.
  No title or variation. [S4]
- Statement: Date, Type, Title, Info, Currency, Amount, "Fees & Taxes", Net, "Tax Details" [S4], plus Status and
  "Availability Date" in Aug 2026. Long-form dates, "--" and "-$0.15" style money. [S5]
- Shopify orders: Name, Paid at, Subtotal, Shipping, Taxes, Total, Lineitem quantity/name/price/sku/discount,
  Refunded Amount. Variant is inside the name. No processing fee column in orders or transactions export. [S10]
- eBay transaction report (33 columns): Order number, Item title, Custom label (SKU), Quantity, Item subtotal,
  Shipping and handling, Final Value Fee fixed and variable, Net amount. No variation column listed. Users: promo
  fees are separate rows, no item cost field, refunds hard to identify. [S11]
- Amazon: order report has order-id, sku, product-name, quantity-purchased, item-price (parser mapping [S12]).
  Fees are in another report (not opened).
- TikTok Shop: settlement export has Order ID, SKU, Gross sales, discounts, shipping, Referral fee, Affiliate
  commission. Product name, variation, quantity not confirmed. [S25]

### (b) Who matches sales to costs, how, how often
- One 3D-print seller's assistant reads Orders and Order Items; matches Listing ID, else exact title or
  "Name | ..." prefix; reports unmatched; skips seen Order IDs. Goal: print queue. No SKU. [S14]
- A maker pulls the Etsy API weekly to rebuild statement and sold-items files for a weekly report. [S16]
- Local profit ledgers: join orders and items on Order ID, key products by item title, or match headers by
  alias; manual costs. [S17 S18 S19]
- MarginLedger's post: fees from the CSV where present, estimated otherwise; COGS typed in. Vendor. [S15]
- Frequency: one weekly example [S16]; monthly statement downloads. No count of how many sellers do this.
- Wanted: profit kept after fees [S15 S16], what to print [S14], what to pick and pack [S23]. Stock deduction
  appears mainly in vendor tools [S13]; tax was not a stated goal in anything opened.

### (c) What matching breaks on
- Stocksmith: title matching merges identical titles; edited or reused listings keep the Listing ID, so orders
  show the old product. [S13]
- The app's product name is the typed description (products.js:286-288); an Etsy title is long and
  keyword-filled, so automatic name matching would mostly fail. Inference, not tested on real files.

### (d) Tools and what users say
- Free user reviews of CSV importers: none found. Vendor claims are not counted as user praise.
- Round one: a SimplyPrint survey of 22 farms put order integration as the biggest ask (vendor survey, and it is
  about live intake, which a lagging CSV does not give).

### (e) What this app holds
- Product (printpricer/js/products.js:289-312): name, notes, sellPrice, photos, printerId, hours, labour,
  packaging, shipping, filaments {name, grams, costPerKg}, bom, quantity, id = Date.now() (line 335).
- Archive entry (printpricer/js/archive.js:484-539): id, name, date, hours, grams, printer, filaments, addons,
  breakdown (total, fees, net...), settingsSnapshot, vatPct, currency, customer, quantity; status is one of
  draft/sent/accepted/printed/paid (line 21).
- **No SKU**: a case-insensitive whole-word search of `printpricer/` and `firestore.rules` found none.
- Both schemas are closed lists (firestore.rules:262-264 validProduct, 286-289 validArchive).
- `computeProductBreakdown` (products.js:365 on) costs a product at current settings, per its saved quantity, so
  a sales check must divide by quantity and say the cost is today's.
- Stamping deducts spools (archive.js:558 on), so a bulk import into the archive would move stock and could
  deduct twice for jobs already stamped.

### Evidence count
For: six or so self-built importers or ledgers (one 3D), round-one order-intake pattern, one free competitor
import. Against: zero 3D-seller requests found, the lag (F5), no SKU, fees split across files, several free or
cheap tools. Reopen if users ask, or if Nick sells on Etsy and wants it personally.

## Not reached
- community.etsy.com/.../CSV-are-now-2-weeks-delayed/m-p/148785163 - replies need login (title only).
- community.etsy.com/.../New-Orders-Missing-from-CSV-Download/m-p/148787913 - same lag, user accounts.
- community.etsy.com/.../td-p/14657201 "No SKU numbers in ... CSV Report" - 404 through fetch; Wayback offline.
- community.etsy.com/.../td-p/129084858, td-p/130659972, m-p/145402545 - format changes, SKU, missing tax.
- developer-docs.amazon.com/sp-api/docs/report-type-values-order - redirected, not followed.
- apps.shopify.com reviews - SKU misallocation on variations.
- Reddit - refused.

## Sources
All opened 2026-12-23; publication date given where seen.
- S1 docs/research/previous-report.md:330-331 - last run's section 5 - 2026-11-08
- S2 repo: products.js, archive.js, spools.js, firestore.rules
- S3 https://help.etsy.com/hc/articles/360000343328 - Etsy help, CSV downloads - n.d.
- S4 https://github.com/ddooxhuy09/etsy-business-dashboard (etl/expected_columns.py) - n.d.
- S5 https://github.com/beckharrisdesign/experiment-hub (docs/pulls/2026-09-16-etsy-statement-2026-08.csv) - 2026-09-16
- S6 https://craftybase.com/blog/how-to-get-csv-file-from-etsy - vendor - n.d.
- S7 https://craftybase.com/blog/etsy-order-csv-delays - vendor - n.d., change dated 2025-07-14
- S8 https://community.etsy.com/t5/Technical-Issues/CSV-are-now-2-weeks-delayed/m-p/148785163 - title only
- S9 https://github.com/FJGB22/lembara-profit-analyzer (data/sample/etsy_orders.csv) - sample data - n.d.
- S10 https://help.shopify.com/en/manual/fulfillment/managing-orders/exporting-orders - n.d.
- S11 https://community.ebay.com/forum/report-ebay-technical-issues-57911/topic/transaction-report-csv-details-443279/ - about 2022
- S12 https://github.com/yomajo/Amazon-Orders-Parser (Helper Files/parser_constants.py) - n.d.
- S13 https://help.stocksmith.io/article/624-etsy-troubleshooting-imports - vendor help - n.d.
- S14 https://github.com/TheKingCS/MIA (core/etsy_orders.py) - n.d.
- S15 https://dev.to/ohtoson/your-etsy-dashboard-says-6310-you-actually-kept-4051-heres-the-fee-math-and-a-local-csv-4og1 - vendor post - 2026
- S16 https://github.com/zbybko/coilo-etsy-sync - n.d.
- S17 https://github.com/zaferaltun05/seller-pilot - n.d.
- S18 https://github.com/Arcanum703/truemargin (lib/csv.ts) - n.d.
- S19 https://github.com/Nishviprp/shop-stock-pilot (columns.py) - n.d.
- S20 https://github.com/FJGB22/lembara-profit-analyzer - n.d.
- S21 https://forum.bambulab.com/t/we-need-better-tools-for-managing-our-print-farm/10484?page=2 - 2026
- S22 https://www.etsy.com/forums/tag/5526753753/csv-files?page=10 - thread titles, 2017
- S23 https://picklistfor.shop - free tool - n.d.
- S24 docs/research/makers.md F7, small-farm-ops.md F11 - round one
- S25 https://linkmybooks.com/blog/tiktok-shop-transactions-reports - vendor - n.d.
