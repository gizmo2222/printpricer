# gap-licences: licences and marketplace rules for print sellers
Sonnet 5.6, 2026-12-23. About 45 pages or data files opened, about 15 searches run.

## Findings
- F1 pattern. Etsy's official rule: 3D-printed items "must be produced based on a seller's original design" (Creativity Standards, last updated 2025-06-10, captured 2026-12-04). No licence exception is written. S1, S11
- F2 single, official. The Prohibited Items Policy updated 2026-08-11 names Section 2, which is animal products including fur. The capture shows no 3D-print or licensed-design wording. A vendor says that update bans licensed designs: the official text does not support it. S2, S3
- F3 some. Removals seen in forum accounts come mostly from designers' IP reports, not Etsy sweeps; a 2026-06 article reports no removals tied to a 2026 change. S9, S11, S12
- F4 some. eBay allows custom printed goods without unauthorised third-party content and says nothing about 3D printing. Amazon Handmade staff (about 2023) allow 3D prints of the seller's own designs. S5, S6
- F5 some. One 2026 craft fair bars "reproduced licensed designs" made on 3D printers. A second fair and a state fair ask for own design (search summaries only, see Not reached). S4
- F6 pattern. Designer licences are mostly monthly subscriptions: 79 of 94 listed designers monthly, 1 one-time, 14 closed, without a tier or price not visible. Median from-price $11.50, range $4.99-99. A second list of 126 shows only recurring memberships. S7, S8, S15
- F7 pattern. Selling rights usually end with the subscription: 69 of 74 listings with stated cancel terms. A few allow 30 days for stock or accepted orders; one requires stopping at once, stock included. S7, S13
- F8 some. Per-unit caps and royalties are rare: 4 of 94 cap units or revenue, none found charging per print. S7, S14
- F9 some. Cost recovery, 4 voices: 3 spread the fee per unit (a forum user S14 post 15, plus two vendors, S13 and S16; S13 also calls it overhead), 1 says overhead kept as its own category (S17 post 2). None counted says not to recover it. S13, S14, S16, S17
- F10 some. Record keeping is by hand: per-designer folder with terms, receipts, SKU list, renewal date; or per file: source, saved licence text, grantor, date, version, own test photo. No person asked for this inside a calculator. S9, S13
- F11 single. One calculator, PrintFarm Pricer, has "License / royalty per unit ($)", with hint to use membership "÷ units sold per month". It is added after the failure load. No reactions to the field found. No GitHub feature request surfaced in one search. S16
- F12 pattern, code. A licence fee can be a BOM line today: name, qty, unit cost; multiplied by order quantity (calc.js:132-133). It joins the subtotal, so failure markup and margin also apply (calc.js:136-141).
- F13 pattern, code. A licence note can be typed today: the Notes field (index.html:138) is saved on the estimate, archive entry and product (products.js:293; firestore.rules:266, :299). It is not in the customer quote payload (share.js:60-86), which also has no BOM.
- F14 single, code. Notes do print on the catalog sheet (products.js:721), which its button hint calls possibly customer-facing (index.html:381), and on the product spec sheet (products.js:648). A private licence note can leak there.
- F15 some. GPSR: a few small sellers paused or said they would stop EU sales; none reported paying a responsible person or changing prices. Older than 12 months for most posts. S18, S19
- F16 single. Toy rules: a UK shop asked a print seller for CE marking; replies say certification costs money. No first-person account of a price change from CPSC or toy rules in the last 12 months. S20
- F17 verdict: nothing new in data. No fee line, no licence field. At most a hint in existing text.

## Candidates
- C1 (F9, F12, F13) exists: licence fee as a BOM line, licence note in Notes. Smallest change worth building: add "licence fee" to the BOM hint text and "licence / design source" to the Notes hint or placeholder. Text only, no stored field, no rules change.
- C2 (F11) partly: a one-line help note "monthly membership ÷ units you expect to sell = unit cost". No calculator input needed.
- C3 (F14) partly, check first: say in the Notes hint that notes print on the catalog and spec sheets. Do not promise privacy.
- C4 (F7, F10) missing, do not build yet: licence field with renewal date and "stop selling" flag. No demand seen for it in a pricing tool; a new product or settings field needs a firestore.rules change first.
- C5 do not build: per-print royalty tracking or reporting (F8), licence database, legal or Etsy compliance checker (F1, F2), safety-certification wizard (F15, F16).
- Caveat on C1: a BOM fee is inflated by the failure rate although a failed print usually owes no fee. At 10% failure, $0.50 costs $0.55 before margin. Small; not worth a second input.

## Detail
### Etsy
- Official categories: "Made by a seller" (computerized tools, 3D printer named, original design) and "Designed by a seller" (own designs via production partner or download). S1
- Prohibited Items capture of 2026-09-08 reads "updated on August 11, 2026 with changes to Section 2". IP Policy capture of 2026-08-10: last updated 2023-06-15. S2, S21
- Forum: 11 people in one 17-post thread (2025-06 to 2026-10); three posts say licence holders are affected. A later poster (design-library builder, has an interest) advises per-file records and selling licensed designs at markets or an own site. S9
- Enforcement thread, 45 people, 2025-01 to 2026-08: 2026 posts describe designers reporting shops weekly, listings (not shops) removed, one report taking 3 weeks. S12
- Takedown thread: a designer's Etsy report was rejected, then approved after filing under copyright with legal name and the licence named. A 2026-10-30 reply says copies return across many accounts. S22

### Craft fairs
- WheatonArts Festival of Fine Craft 2026 prospectus (PDF text decoded): not allowed are 3D-printed products "cut from patterns or reproduced licensed designs"; "all designs must be your originals". S4
- The licence directory marks craft fairs "Yes" for 33 of 94 designers, unknown for 61; Etsy "Yes" 21, "No" 3, conditional 2, unknown 68; Amazon "Yes" 10, unknown 82. A designer's permission does not override a venue rule. S7

### Licence prices and billing
- MakerWorld memberships $3-300 a month, set by creators; the launch post says nothing on cancellation or existing stock. S15
- Designer side: uptake is small; several of 16 designers reported 0 or 1 subscriber. S23
- Cancel wording: regex count over the directory's "If you cancel" column; 20 of 94 unknown. Read as approximate.

### Records
- Printie (vendor): example $40 a month over 80 units = $0.50; folder per designer with terms, receipts, sku-list, renewal dates; deactivate listings on cancel. It describes no product feature for this. S13
- Designers also struggle to know who holds a licence (2 people). S24

### Product safety
- GPSR thread, 4 posters visible: 1 paused EU shipping (2025-01), 1 would stop without a simpler route, 2 (2026-08) discuss supplier-data upkeep. A second thread: one 2024 seller says a 139 euro annual responsible-person fee is not worth 1-2 EU orders a month. S18, S19
- CPSC electronic certificate filing for importers from 2026-07-08: search summary only; it concerns imports, not a home maker selling domestically.
- UK trading standards seizure of 3D-printed toys (Cornwall): search summary only.

### Code (seen in this checkout)
- BOM rows: main.js:487-491 (name, qty, unit cost), source of truth addons.bom. DOC-MAP line numbers for main.js BOM are out of date (it says 369-448; the code is near 460-510).
- Product record: products.js:291-312 saves notes and bom (name, qty, unitCost). firestore.rules:263-277: fixed key list, notes up to 20000 chars, bom list up to 200.

## Not reached
- all3dp toy-seizure article (403), Hagley fair application (403), NC State Fair page (404): claims about them are search summaries only.
- community.etsy.com removal threads (not served), so no first-person account from Etsy's own forum.
- Patreon "etsy updated" post, stephaniecervi.design, N3DMelbourne FAQ: not opened.
- MakerWorld licence terms page itself; only the launch post and forum threads.
- Reddit not tried (refuses). Etsy Seller Handbook not opened.
- No 2025-04 vs 2025-05 comparison of Etsy's removed wording.
- creatorsfirst3d list: first 100k of 458k characters read.

## Sources
- S1 https://web.archive.org/web/20261204165420/https://www.etsy.com/legal/creativity/ - official policy - updated 2025-06-10 - 2026-12-23
- S2 https://web.archive.org/web/20260908083017/https://www.etsy.com/legal/prohibited - official policy - updated 2026-08-11 - 2026-12-23
- S3 https://www.shieldmyshop.com/blog/2026-06-30-etsy-original-design-rule-cricut-laser-cutter-3d-printer-sellers-august-2026 - vendor claim - 2026-06-30 - 2026-12-23
- S4 https://www.wheatonarts.org/wp-content/uploads/2026/04/Festival-of-Fine-Craft-2026-Event-Prospectus-_-1.pdf - craft fair rules - 2026 - 2026-12-23
- S5 https://www.ebay.com/help/policies/prohibited-restricted-items/custom-printed-products-policy?id=5593 - official policy - undated - 2026-12-23
- S6 https://sellercentral-europe.amazon.com/seller-forums/discussions/t/164d0ec7-988c-46a3-a276-40cf326d092a - staff and seller forum - about 2023 - 2026-12-23
- S7 https://sellthatprint.com/ - independent licence directory, 94 designers - verified 2026-12-23 - 2026-12-23
- S8 https://creatorsfirst3d.com/commercial-licenses/ - creator directory - undated - 2026-12-23
- S9 https://forum.bambulab.com/t/172828 - forum, 17 posts - 2025-06 to 2026-10 - 2026-12-23
- S11 https://iscompliant.app/Blog/etsy-3d-printing-policy - vendor article - 2026-06-28 - 2026-12-23
- S12 https://forum.bambulab.com/t/139641 - forum, 131 posts - 2025-01 to 2026-08 - 2026-12-23
- S13 https://printie.com/blog/2025-12-04-commercial-license-101-3d-print-sellers - vendor guide - 2025-12-04 - 2026-12-23
- S14 https://forum.bambulab.com/t/256018 - forum, 17 people - 2026-07 to 2026-12 - 2026-12-23
- S15 https://blog.bambulab.com/empowering-our-creators-with-new-commercial-license-membership - platform announcement - 2025-02-13 - 2026-12-23
- S16 https://printfarmpricer.com/ (and its js/calc.js) - competing calculator, v2.2.4 - undated - 2026-12-23
- S17 https://forum.bambulab.com/t/260689 - forum, 12 people - 2026-10 to 2026-12 - 2026-12-23
- S18 https://community.shopify.com/t/how-to-be-gpsr-compliant-and-locate-a-responsible-person-in-the-eu/390224 - seller forum - 2025-01 to 2026-08 - 2026-12-23
- S19 https://community.shopify.com/t/eu-ni-general-product-safety-regulations-gpsd-gpsr-total-nightmare/338849/11 - seller forum - 2024-10 - 2026-12-23
- S20 https://forum.bambulab.com/t/191999 - forum, 3 posts - 2025-08 - 2026-12-23
- S21 https://web.archive.org/web/20260810032317/https://www.etsy.com/legal/ip - official policy - updated 2023-06-15 - 2026-12-23
- S22 https://forum.bambulab.com/t/141679 - forum, 17 posts - 2025-01 to 2026-10 - 2026-12-23
- S23 https://forum.bambulab.com/t/150038 - forum, designers - 2025-03 - 2026-12-23
- S24 https://forum.bambulab.com/t/204297 - forum, 2 people - 2025-10 - 2026-12-23
