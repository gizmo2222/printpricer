# custom-order-quoting
Model: claude-sonnet-5-6. Date: 2026-12-23. About 40 pages fetched (about 29 returned content), about 33 searches.
Pages were read through a fetch tool that summarises them, so quotes are as that tool returned them.
Reddit (the main maker venue) was not reachable; the voice here is forums, Trustpilot, Yelp and HN.

## Findings
F1 Buyers judge a price against plastic or home-slicer cost, so a service price looks extreme (slicer EUR 7 vs $461; $0.09 vs $39). pattern: S1 S2 S25
F2 Makers answer that labour, setup, design and failures are the cost, not filament; "value, not print time". pattern: S4 S5 S6
F3 Design/CAD is often the largest and least expected cost; makers bill it as its own line or rate ($40/h, $50-100/h), separate from printing. pattern: S5 S8 S9 S10 (S27 search only: about 75% of a restoration job)
F4 Deposit norm for custom work is 50% up front, often non-refundable once work starts; print-only and rush jobs are often paid in full first. pattern: S8 S9 S11 S12 S15 (S6 one maker: "Get ALL the money up front")
F5 Staged payment and sign-off: prototype approval, then balance; customer signs that finish and colour vary; final-colour prototype billed separately. some: S7 (several posters, one site), S8
F6 Quotes state a validity period, 30 days in the shop terms read; changed scope or file means a new quote. some: S11 S13
F7 Revisions: the shops that say so include a fixed number (1-2, or 3) and charge beyond it. some: S8 S11
F8 Failed prints are priced in, not itemised: allowance of 5-30% (no agreed figure). Customers get a free reprint or refund only when the shop erred, not for their file. pattern: S4 S5 S9 S11 S13
F9 Small jobs need a floor: per-order setup fee or minimum (makers say $25/piece, one hour, fixed fee plus minimum); 53 vendor quotes bottom at $6-12. pattern: S4 S9 S14 S16
F10 Buyers resent minimums, shipping and customs that dwarf a small part (min £17.50 to post £4 of parts; $50-75 minimums). some: S17 S18 (both search-only leads)
F11 Bureaus give an instant quote from the file; complaints are about what it left out: duties, shipping, surcharges after engineer review. pattern: S19 S20 S21 S22
F12 A price that moves after acceptance or between orders angers buyers (quote rescinded; repeat order nearly double; $20 on Tuesday now $45). pattern: S22 S23 (search), S24 (search)
F13 Slow or missing quote replies and missed promised dates are complaints; clear lead time and price are what gets praised. pattern: S19 S22 S24
F14 Buyers dislike having to make an account to see a price. some: S22 S25
F15 Makers want to stop using spreadsheets for quotes and keep a dated PDF with part name and print settings, to quote repeat customers consistently. single: S26
F16 A maker quote advised in one guide: rounded total, no visible math, plus items, shipping, ready-by date and deposit in writing. single: S9
F17 Selling prints of downloaded models needs a licence; forum repliers raise it unprompted when pricing a customer job. some: S4 S28 (search)

## Candidates
Checked against brief.md and the code (js/share.js, js/calc.js). Ordered by evidence and fit.
C1 Deposit % (or amount) on the quote: "Deposit due" and "Balance due" lines. partly: free-text payment terms only. F4 F5
C2 Minimum order charge / per-order setup fee in Defaults, applied to the price, with a note when it kicks in. F9
C3 Design/CAD time as its own input (own hourly rate, once per order) and optional own line on the customer quote. partly: one labour-minutes field and one rate, folded into "3D printed item". F3 F2
C4 Ready-by date or lead time on the quote and archive entry. partly: rush surcharge and validity exist, no date. F13 F16
C5 Free-text job notes/scope printed on the quote (what is included, colour, finish, revisions included, reprint policy), with saved default. partly: payment terms only. F6 F7 F8 F5
C6 Switch to hide filament grams, print time and printer name from the customer quote and share link; all three show today. F1 F16
C7 Starter wording for terms (deposit, revisions, own-error reprint, customer-file disclaimer) users can edit; say it is not legal advice. partly. F4 F7 F8
C8 "Licence checked / model source" note on a quote or product; low priority, a reminder only. F17
Keep: quote shows one item price without margin math (exists); validity date (exists); shipping and VAT as separate lines so the total has no surprises (exists, F11); no account to view a shared quote (exists, F14); failure % folded in (exists, F8); archive snapshot so a quoted price does not drift (exists, F12, F15).
Do not: add a customer upload portal or checkout on this evidence; bureau complaints are about fulfilment, and no hobby maker here asked for one. Last run's call holds for this angle.
Do not: itemise failure or margin to the customer (F8 F16).

## Detail
### Customer side
- Price shock: S1 (2021) "How is the printing service cost so high?" after a $461 Shapeways quote vs EUR 7 slicer estimate. Makers replied that bureaus use industrial machines and middlemen mark up. S2 (search result) $39 vs $0.09 material.
- One contrary voice: a maker's customer "was happy to pay the $75" for 150 whistles (S4). HN (S3) 2026-12: instant quotes are "very accurate" and, though prices roughly doubled after tariffs, far below "contact us" processes.
- Craftcloud Trustpilot 1-3 star (S19, Oct-Dec 2026, about 12 reviews read): delays 6, duties/fees/shipping 4, refunds 2. "that should be plainly stated BEFORE checkout" (S19).
- Xometry 1-2 star (S22, May-Dec 2026, about 10 read): quote rescinded "and demanded more money"; freight invoice of $2,240.50 45 days after "free shipping"; no quote reply in 10+ days (2 reviews); needs account.
- JLC3DP Trustpilot (S21) has only 12 reviews and no price complaint; its own page (S20) adds $8+ surcharges, final price "subject to review and approval by our engineer".
- Buyers of one-off local work (S24, Yelp, search summary): chased a quote over a month; price doubled between visits.
### Maker side
- S4 Bambu forum, Jul-Dec 2026 (17 replies): floor from cost, price from market; separate labour from machine time; fixed per-order fee plus minimum; one-hour minimum; licence warnings (3 posters); no deposit discussion.
- S5 Bambu forum, Apr 2026: design charged once; 20-30% risk margin.
- S7 Bambu forum, 2025-09 to 2026-12: half on prototype acceptance, half on rest (the poster's split is on delivery, not before start); all money up front; request a deposit; several charge filament only, and the original poster concluded it stays a hobby.
- Self-promotion: several 2026 replies in S4 plug their own new calculators (Plateprice, 3D Print Calc, PrintPrice3D and others): the free-calculator field is crowded.
### Terms pages (individual small shops, not a standard)
- S11: 50% on design and on orders over $500; print-only and rush paid in full; 3 revisions; free reprint on defect; 30 days.
- S12: up to 50% deposit, non-refundable once production starts; no refunds at all.
- S13: pay before work; 30-day quote; remake/refund for own errors within 14 days; customer's file problems excluded.
### Segment note
Custom-order evidence is mostly US/UK/EU hobbyists and one-person shops, which matches this product. Bureau evidence (S19-S22) is industrial/online buyers and carries only for price presentation.
No forum gave a count of how often quotes are refused. No independent evidence on acceptance buttons or e-signature demand.

## Not reached
- reddit.com (search tool refuses the domain): r/3Dprinting, r/3Dprintmycad pricing and customer threads.
- https://community.ultimaker.com/topic/1020-how-much-do-you-charge-for-your-3d-prints/ - 403.
- https://www.yelp.com/biz/hollywood-3d-printing-west-hollywood-4 - 403; quote reviews seen via search only.
- https://forums.aaca.org/topic/347826-3d-printed-replacement-part-marketplace/ - 403; customer view on design cost.
- https://www.slotforum.com/threads/are-there-alternative-3d-print-companies-hosting-shops.202331/ - redirects to a paid-access host, not followed.
- https://www.tamiyaclub.com/forum/index.php?/topic/106712-... - 503.
- Etsy community threads 135763297 and 134116802 - body behind login.
- https://all3dp.com/2/how-much-does-a-3d-printing-service-cost/ - 403. api.stackexchange.com - fetch tool refuses.
- Facebook groups and Nextdoor: not readable without joining.

## Sources
(date published - all opened 2026-12-23)
S1 https://community.prusa3d.com/forum/english-forum-general-discussion-announcements-and-releases/external-printing-services-extortionate-prices/ - forum thread - 2021-11
S2 https://www.shapeways.com/forum/t/why-on-earth-is-printing-via-shapeways-so-expensive.17702/ - figure from search result only; the fetched page did not show it - undated
S3 https://hn.algolia.com/api/v1/search?query=3d%20printing%20service%20quote%20price&tags=comment - HN comments (ids 50948224, 19576769) - 2013-2026
S4 https://forum.bambulab.com/t/pricing-a-print-job-how-much-to-charge-for-a-print/256018 - forum - 2026-07 to 12
S5 https://forum.bambulab.com/t/big-news-a-little-question/246829?page=2 - forum - 2026-04
S6 https://forum.bambulab.com/t/how-much-do-you-charge-per-hour-of-printer-time/197260 (lnilsson post) - forum - 2026-12
S7 same thread as S6, other posters - 2025-09 to 2026-12
S8 https://layermath.com/blog/pricing-custom-3d-print-commissions - vendor guide (lead quality) - undated
S9 https://tools.creative3dp.com/blog/how-to-quote-3d-print-jobs/ - vendor guide (lead quality) - undated
S10 https://forum.bambulab.com/t/how-do-you-price-a-given-print/36732 - forum - 2023-11 to 2024-05
S11 https://www.logans3dcreations.com/custom-policy - shop terms - undated
S12 https://dm3dprinting.com/terms-of-service - shop terms - undated
S13 https://novaprintsllc.com/termsofservice - shop terms - undated
S14 https://advanced3dprinting.com/blogs/news/how-much-does-it-cost-to-3d-print - vendor blog, 53 quotes - undated
S15 https://filaquote.com/guides/3d-printing-terms-and-conditions/ - vendor guide (payment before production) - 2026
S17 https://www.slotforum.com/threads/are-there-alternative-3d-print-companies-hosting-shops.202331/ - search summary only - undated
S18 https://www.tamiyaclub.com/forum/index.php?/topic/106712 - search summary only - about 2024
S19 https://www.trustpilot.com/review/craftcloud3d.com?stars=1&stars=2&stars=3 - reviews - 2026-10 to 12
S20 https://jlc3dp.com/help/article/3d-printing-special-charges-case - bureau help page - undated
S21 https://www.trustpilot.com/review/jlc3dp.com - reviews - undated
S22 https://www.trustpilot.com/review/xometry.com?stars=1&stars=2 - reviews - 2026-05 to 12
S23 Xometry review of a repeat order at near double price - search summary of https://nz.trustpilot.com/review/xometry.com
S24 https://www.yelp.com/biz/hollywood-3d-printing-west-hollywood-4 - search summary only - undated
S25 https://hn.algolia.com/api/v1/search?query=3d%20printed%20part%20quoted%20me&tags=comment (ids 26075935, 10776383) - 2015-2021
S26 https://forum.bambulab.com/t/in-slicer-part-quotation/69530 - feature request - 2024-04 to 07
S27 https://forums.aaca.org/topic/347826-3d-printed-replacement-part-marketplace/ - search summary only
S28 https://forum.bambulab.com/t/copyright-question/132417 - search summary only
