# craft-pricing-method

Claude Sonnet 5.6, 2026-12-23. About 30 pages opened (some refused, see Not reached), about 30 searches.
Reddit is closed to the fetch tool, so maker voice is Bambu and Prusa forums plus a few article quotes.
Law points are a reading of the pages cited, not legal advice. Code was checked for "exists/partly".

## Findings

- F1 pattern. Base method everywhere is cost-plus (filament, electricity, wear, labour, packaging, failure, markup). S1 S2 S3 S4 S5
- F2 some. Cost is a floor; value or market sets the price. Makers argue it, one says a tool implying cost = price misleads. S3 S5 S7
- F3 pattern. Labour, above all design/CAD and post-processing, is the big or dominant item and the one left out. S2 S4 S6 S8 S9
- F4 some. Custom jobs want a setup/design fee and a minimum order charge (published floors $5 setup, $10-30 minimum). S3 S5 S10
  No poster in the older pricing thread raised a minimum; treat it as a norm of shops and guides more than of hobbyists. S1
- F5 some. Failures: divide by (1-f), not add f. At 10% the gap is 1 point, at 30% it is 13 points. The app adds. S2, code
- F6 some. No measured hobby FDM failure rate was found. Guesses run 3-5% to 10%; the advice is to log your own. S8 S5 S11
- F7 pattern. Depreciation = printer price over lifetime hours, but the lifetime is guesswork (5,000 to 25,000 h; 10,000 common). S4 S12 S6
- F8 some. "Margin" and "markup" get confused: +30% on cost is not a 30% margin. The app's "Profit margin" is a markup. S5, code
- F9 pattern. Etsy (June 2025 on) requires 3D-printed items to be the seller's own design; a commercial licence does not fix that. S13 S14 S15
  Etsy's own page refused the fetch; an Aug 2026 policy change and strikes rest on one blog (S15). Production partners must be disclosed (S13).
- F10 pattern. MakerWorld and Printables default licences do not allow selling prints; CC "NC" models neither. S16 S17 S18
- F11 pattern. Selling rights are per designer and often time-bound or per-sale: MakerWorld memberships ($3-300/mo, lapse on cancel),
  Printables commercial tier (store minimum $5), clubs, a fee per print or ~10% of sale. S16 S17 S19
- F12 some. Sellers are confused (NC covers prints too?, where to buy a licence) and some ask to count licence fees as a cost. S20 S5
- F13 some. A UK seller not VAT-registered who shows VAT on an invoice risks a penalty (to 100% per a secondary source). S21 S22
- F14 some. UK full VAT invoice: sequential number, tax point, seller name/address/VAT no., customer, per-line qty/unit price/rate,
  net total, VAT in GBP; simplified up to £250 gross. EU simplified allowed up to €100 (some states higher). S23 S24
- F15 some. German small businesses charge no VAT and must say so on the invoice (§19 UStG note), with no "incl. VAT". S25 (search summary)
- F16 some. UK distance sales to consumers: total price with taxes, delivery cost and time, cancellation rights before order;
  goods made to specification or clearly personalised have no 14-day cancellation right. S26 S27
- F17 some. US: about half of states tax shipping; in others only if itemised apart. California taxes custom fabrication labour. S28 S29
- F18 some. EU GPSR: seller needs manufacturer/economic-operator name and postal plus electronic address on listings/goods;
  Etsy has fields for it. S30 S31 (label detail from search summary only)

## Candidates

- Minimum order charge and a separate setup/design fee line (design hours at own rate) - F3 F4. partly: labour minutes, one rate only.
- Separate design and post-processing time, so it is not forgotten - F3. partly: single "labor minutes".
- Failure as a divisor (price the reprints), or at least say which the number means - F5. partly: additive failure % exists.
- Label margin as markup, or offer true margin (price = cost/(1-m)) and show both - F8. partly.
- Show cost as a floor: a "market price" field with the margin it implies - F2. partly: target price and break-even exist.
- Per-estimate/product "model source and licence" field: own design / CC (NC blocks) / commercial membership with expiry / fee per print - F9 F10 F11 F12. missing.
- Per-print royalty or membership cost as a cost line - F11 F12. partly: BOM add-on can hold it by hand.
- Warning when the Etsy fee preset is used on a model marked as someone else's design - F9. missing.
- Tax setup: "VAT registered?" with VAT number and seller address; if not, no tax line, optional note text (e.g. §19) - F13 F14 F15. partly: VAT % and business notes exist.
- Quote fields: full seller address, delivery time, made-to-order/no-cancellation wording preset, deposit - F14 F16. partly: terms, validity, number, customer exist.
- Call the document a quote, not an invoice; do not build tax invoicing without the F14 fields - F14. exists (quote only). Last run's "no invoices" still holds.
- Shipping taxable yes/no switch - F17. missing: tax is always applied to shipping.
- Depreciation helper: state the lifetime assumption with a range - F7. partly: helper exists.
- Failure rate from own history (mark prints failed, suggest the %) - F6. missing.
- Do not build a licence database or legal advice engine; a field, short plain notes and links are enough - F9 F11.

## Detail

### Method and norms
- Bambu pricing thread (Nov 2023-May 2024, 10 posts): 8 cost-based, 1 value-based, 1 question; nobody mentions failure or a minimum.
  Hourly rates quoted $10-50; "Rule of 3" (material x3) as a start. A €330 custom design vs €20-35 for a repeat design. S1
- Bambu feature request (6 Oct to 19 Dec 2026): wants per-material filament incl. purge, tariff, depreciation, separate labour
  rates per task, overhead, fees, failed allowance (default 10%), margin or markup "with the difference labeled", minimum order
  charge, saved profiles, batch pricing, quote export, manual vs slicer figures marked. Replies add per-print licence fees,
  post-processing, partial-plate setup time. Objections: belongs in farm software; markets set prices. S5
- Costing thread (19 Nov 2026, engineer at work): amortise over 5-10k h; one counts a 1 kg spool as 900 g to absorb waste;
  two benchmark against PCBWay/Xometry. "there is no precedent" (the original poster). S4
- Prusa forum (2023): friends often pay nothing; "double the obvious costs is about your actual cost" before own time. S6
- Prusa blog (2020): filament, labour, printer price over 4,392 h, 30% of material as failure buffer and margin. Old. S11
- MakerOS founder (promotional): most shops undersell; causes are missed overhead, pricing by volume, trusting slicer figures. S9
- Craft pricing: the materials+labour x2 (wholesale) x2 (retail) rule is criticised for ignoring labour and fees; Craftybase
  uses cost x2-3 then adds fees. Vendor source. S32
- Guides' markup 2.5-4x retail, 1.5-2x wholesale; per-hour $1-3 (or $3-8). Vendor blogs, weak. S3

### Licences
- MakerWorld membership is a contract with the creator, who sets scope, outlets, caps, credit; rights run with the billing
  cycle; whether already-printed stock may be sold after cancelling is left to the creator's terms. Platform fee 10%. S16
- Printables Store (13 Dec 2023): Standard = personal; "Commercial use" allows selling prints incl. modified;
  "Commercial use, no derivative" unmodified only. S17
- CC NC: "not primarily intended for or directed towards commercial advantage"; the CC page does not settle cost recovery. S18
- Forum (2024-25): confusion whether NC covers prints; one creator threatens action; one buyer could not find how to pay. S20
- Licences cannot grant rights to third-party characters or brands (S16); a member asked how franchise IP is sold there (S20).

### Etsy
- Quoted rule: items "must be produced based on a seller's original design" (Creativity Standards, 10 June 2025, via S13).
  Templated-design wording removed. Sellers with paid model licences reported as hit. S14
- Real photo of the finished item required (S14).

### Quotes, tax, safety
- What the app prints today (share.js quoteBodyHtml, archive.js printQuote): business header, number, issue and valid-until
  date, customer, filament grams, print time, one "3D printed item" line, shipping, "VAT / sales tax (x%)", total, terms,
  quantity breaks. No VAT number field, no separate address field. Showing grams and hours to the customer invites
  haggling on material cost (my inference, not evidenced).
- Non-VAT UK invoice needs: unique number, both parties' names/addresses, description, supply and invoice dates, amounts;
  sole traders their own name and a service address. S33
- Custom-quote checklists (vendor): reference, expiry, quantity of accepted parts, material, finish, critical fits, lead time,
  revisions, design ownership, deposit, rush as its own line; do not quote load-bearing/food/medical as decorative. S34
- A UK "quote" is generally a binding fixed price once accepted, an "estimate" is not fixed (search summary). S35

## Not reached

- https://www.etsy.com/legal/creativity - 403; wanted Etsy's own current wording.
- https://makerworld.com/en/community/post/1740451 and MakerWorld's licence agreement - 403.
- reddit.com - refused to the fetch tool; wanted seller voice on undercharging, minimums, licences.
- Your Europe invoicing page - the URL tried is only a menu; EU Article 226 read through a search summary.
- gov.uk GPSR guidance URL - 404. Etsy Seller Handbook GPSR label detail not opened.
- US state pages (WA, TX, CA revenue departments), German §34a UStDV text, Canada/Australia GST norms - not opened.
- Thingiverse's own terms - not opened.
- HN search returned nothing useful on pricing method.

## Sources

Opened = page fetched. (s) = seen only through a search summary. All opened 2026-12-23.

S1 https://forum.bambulab.com/t/how-do-you-price-a-given-print/36732 - forum thread - 2023-11 to 2024-05
S2 https://dev.to/o_oliver_3b38e6829628a1e9/how-to-price-a-3d-print-when-one-in-eight-fails-15cj - article - undated
S3 https://priceprofittools.com/guides/how-to-price-3d-prints/ and similar guides (s) - vendor guides - 2026
S4 https://forum.bambulab.com/t/costing-printed-parts/263056 - forum thread - 2026-11-19
S5 https://forum.bambulab.com/t/feature-request-integrated-print-cost-selling-price-calculator/260689 - forum thread - 2026-10 to 12
S6 https://community.prusa3d.com/forum/english-forum-general-discussion-announcements-and-releases/general-operating-costs-and-metrics/ - 2023-04
S7 https://forum.bambulab.com/t/how-do-you-price-a-given-print/36732 (value-based post) and S5 (objection) - same threads
S8 https://forum.prusa3d.com/ "External printing services" and related threads (s) - forum - undated
S9 https://3dprintingindustry.com/news/youre-pricing-wrong-how-to-better-price-your-3d-printing-projects-168312/ - founder article - about 2020
S10 https://www.autoquote3d.com/guides/how-to-price-fdm-prints and TAKT 3D figures (s) - vendor - 2026
S11 https://blog.prusa3d.com/how-to-calculate-printing-costs_38650/ - vendor blog - 2020-10-13
S12 https://forum.bambulab.com/t/costing-printed-parts/263056 lifetime posts (as S4)
S13 https://www.printport3d.com/blog/etsy-production-partner-3d-printing - quotes Etsy rules - 2026
S14 https://3dprintingindustry.com/news/etsys-new-3d-printing-rules-original-designs-only-240819/ - news - 2025-06-16
S15 https://www.shieldmyshop.com/blog/2026-06-30-etsy-original-design-rule-cricut-laser-cutter-3d-printer-sellers-august-2026 - vendor blog - 2026-06-30
S16 https://www.printport3d.com/blog/makerworld-commercial-license - summary of agreement - 2026-11-08
S17 https://blog.prusa3d.com/printables-store_87810/ - Prusa announcement - 2023-12-13
S18 http://wiki.creativecommons.org/NonCommercial_interpretation - Creative Commons - undated
S19 https://www.printables.com/model/1828757-pea-shooter-flycore-blaster and /1593184 (s) - creator terms
S20 https://forum.bambulab.com/t/what-are-the-ethics-of-selling-prints-from-makerworld/59563 - forum - 2024-02 to 2025-01
S21 https://www.gov.uk/hmrc-internal-manuals/compliance-handbook/ch91350 - HMRC manual
S22 https://www.tide.co/blog/business-tips/charging-vat-when-not-registered/ (s) - secondary
S23 https://www.gov.uk/guidance/record-keeping-for-vat-notice-70021 - HMRC notice
S24 https://www.legislation.gov.uk/eudr/2006/112/article/226b (s) - EU VAT Directive
S25 https://www.ihk.de/rhein-neckar/recht/steuerrecht/umsatzsteuer-national/kleinunternehmerregelung-in-der-umsatzsteuer-4675688 and others (s)
S26 https://www.gov.uk/online-and-distance-selling-for-businesses - GOV.UK
S27 https://www.legislation.gov.uk/uksi/2013/3134/regulation/28 - regulation
S28 https://stripe.com/resources/more/is-shipping-taxable and Avalara state guide (s) - 2026
S29 https://cdtfa.ca.gov/formspubs/pub37.pdf and related (s)
S30 https://help.etsy.com/hc/en-in/articles/28211364687383-What-is-the-General-Product-Safety-Regulation-GPSR - Etsy help
S31 https://craftybase.com/blog/what-is-gpsr and eRank/Printful help (s)
S32 https://craftybase.com/guides/how_to_set_prices_for_my_handmade_products.html (s) - vendor
S33 https://www.gov.uk/invoicing-and-taking-payment-from-customers/invoices-what-they-must-include - GOV.UK
S34 https://payrequest.io/blog/custom-3d-printing-quote-template (s) - vendor template
S35 https://www.businesscompanion.info/sites/default/files/Contract-law-basics-Feb-2024-printable-version.pdf (s)
