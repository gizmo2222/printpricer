# gap-order-tools: tools that go past the quote
Claude Sonnet 5.6, 2026-12-23. About 30 pages or records opened; about 15 searches.

## Findings
- F1 (pattern, S1 S3 S4 S6 S7): after a quote, the tools converge on stages or a status board, a due date or deadline, payment state and stock. This is what makers build, not proof of what sellers use.
- F2 (pattern, S2 S4 S6): part payments/deposits with a balance due are a current maker priority: PrintMate's latest release, FoxTrack 2026-12-14, 3D Print Pricing's listing. User-voice demand stays weak: none of 10 PrintMate reviews mentions deposits.
- F3 (some, S4 S10): the after-quote thing small sellers praise most is stock that follows the jobs. About 6 of 10 PrintMate reviews mention inventory or filament tracking; 1 mentions orders/quotes and 1 the sales log.
- F4 (some, S9 S10): when one-or-two-person sellers name the order problem it is modest: one row per inquiry with quote number, due date, price, status; knowing which queued print is which order.
- F5 (single, S9): quoting takes the author about 20 minutes and many quotes never get a reply. A reply (by a tool's author, self-promotion) puts the quote number in the email subject and 3MF filename.
- F6 (some, S11 S9): inside a printer manager, money features are requested repeatedly and declined (Bambuddy: revenue/margin, closed as duplicate of at least four requests); order-to-project automation declined as too specific; a free-text order label on queue jobs was shipped.
- F7 (pattern, S1 S2 S3 S4): free tiers cap the after-quote records: FoxTrack 1 printer, 10 orders + 3 quotes + 3 invoices a month; MakerQ 5 active projects, sending quotes paid; PrintMate 5 of each record.
- F8 (some, S1 S3): removal of major after-quote features was not seen. Changes are simplification (FoxTrack "More" sections, shorter setup checklist, Undo instead of confirm dialogs, blank totals fixed for shops not tracking everything) and packaging (MakerQ stopped selling Lifetime).
- F9 (some, S5): krausgedruckt (52 ratings, 4.87, since 2024-10) has not added orders or payments; it sells saving, projects and profit once, with a free core.
- F10 (pattern, S6 S7 S8 S12): review volume on the full order suites is near zero (Printago Shopify 1, FoxTrack Product Hunt 0, 3D Print Pricing 4 texts saying nothing about features; SimplyPrint Shop not released at post date). "What gets ignored" cannot be measured.

## Candidates
- C1 offer change, partly (F1 F3 F4): **open-jobs view** of the archive. One choice "Open" (Accepted + Printed), count and total, oldest first. No new field. Status, filter and customer exist (archive.js:21, 27-41), but one status at a time and the filter bar only shows from 10 entries (archive.js:17, 232). Strongest, see (d).
- C2 build, missing (F1 F4): due date on a job, sorting C1 and marking overdue. New field on the archive entry: firestore.rules first (validArchive keys, firestore.rules:286-290), and members may only change `status`, so a member-editable date needs that rule widened too.
- C3 build if a rules change is already being made, missing (F2): amount paid, showing balance due on the entry and printed quote. New field, same rules caveat. Payment terms text already exists (index.html:697).
- C4 build, partly (F4 F5): show the quote number in the archive list and let search match it and the customer. The number exists only on the printed/shared quote (share.js:60, 188); search matches name only (archive.js:30). No new field.
- C5 offer change, partly (F5): mark Sent quotes older than their validity as "no reply". Derived from date + status, no new field.
- C6 offer change, partly (F1; code reading): dashboard revenue counts every entry, drafts and unanswered quotes included (archive.js:109-135, no status test). Show accepted-or-later or paid beside the total. No new field.
- C7 offer change, partly (F3; code reading): spool grams are deducted when a quote is stamped, whatever its status (archive.js:566-576), undo lasts 8 s and later delete does not restore (archive.js:376-382). Deduct or reserve at Accepted/Printed. Needs a "deducted" mark on the entry: new field, rules first. Same need as round-one "reserve filament".
- Don't do: printer queue control or order-to-print automation (F6, served); invoices with numbering, credit notes and reminders (S1: large upkeep, no user praise found); CRM, team roles, NFC, shop sync; monthly caps on records (F7).

## Detail
### (a) After-quote features praised by sellers with 1-5 printers
PrintMate reviews (10 on the web page, all 5 stars, self-selected; S4). One "two Bambu A1" casual seller praises spool weight tracking, per-gram pricing and that the "sales log is clean and simple" (2026-05-04). One praises setting up orders and quotes (2026-12-05) and asks for multi-user login; a second asks for multiple users/scanning (2026-12-04). Inventory/filament praised on 05-04, 05-25, 07-19, 09-18, 11-29, 12-04. Printer counts are mostly not stated.

### (b) Ignored or removed
No removals found in FoxTrack, MakerQ, PrintMate or Printago notes. No usage data anywhere. Spreadsheet users (S9, and round one's Bambu thread 260689, S13) show many never adopt an order module at all.

### (c) What makes people leave
No first-person account of leaving one of these tools was found. Visible friction only: record caps (F7), quoting behind a paywall (MakerQ), quote effort with no reply (F5).

### (d) The small feature worth most
C1 + C4 together: both use data the app already holds, need no rules change, and answer the two concrete asks seen (what is still to print; which job is which order). C2 is the next step and the one new field most tools and the spreadsheet voice share; put `amount paid` in the same rules change. Evidence is thin: one forum thread, two GitHub issues, a handful of store reviews, the rest maker behaviour.

### Per tool
- FoxTrack (S1, S12): quotes, order board and print queue, invoices with part payments and reminders, customers, packing slips, labels, spools, products, expenses. Free capped; Pro $12/mo; Farm $39/mo; yearly = 2 months free. 2026-10-02..12-19: credit notes, payment links, locked issued invoices, full data export (10-05); good/failed prompt (10-09); Etsy file import on Pro, "More" sections (10-12); auto filament deduction on free (10-15); print-for-stock (10-19); Undo (11-04); "Pending" renamed "Sent" (11-16); restock short items (11-20); shorter checklist (11-24); to-dos (12-01); deposit and partial invoices (12-14); sample order, warning before the cap (12-19). Product Hunt: 3 followers, no reviews.
- MakerQ (S3): a small print shop's own tool. Web/Shopify intake, quote with payment link, board by due date, stock, customer status page, invoice. Free $0; Starter $4/mo or $48/yr; Desktop $99 once; Pro $8.99/mo or $89.99/yr; Lifetime withdrawn. Local database by default, cloud sync optional. No deposits mentioned.
- PrintMate (S4): stages quoted, accepted, printed, delivered; deadlines; PDF quote/invoice; customers; auto spool deduction if enabled; hardware and finished stock. 29 ratings, 4.90; v2026.12.01 on 2026-12-22; first 2025-04. New: quick calculator without saving; deposits and installments. Free capped; one reviewer cites $30 lifetime.
- krausgedruckt (S5): no order side. v1.10.2 2026-11-29; PLUS one-time; G-code import since 1.7. One web review praises no subscription.
- 3D Print Pricing (S6): kanban, deadlines, advances and tips, client status link, delivery notes, roles hiding money, FIFO batches, days-left stock and shopping list, finished goods, 5 s undo. v11.0.0 2026-11-28, first 2026-04-29. 5 ratings.
- Printago (S7): orders 2025-09; many store imports in 2026; filament inventory 2026-10-19; queue redesign 12-02. No quotes or invoices. Shopify: one review, 5 stars, 2026-08-14.
- SimplyPrint (S8): Projects in beta and a Shop (order to shipped) coming, Print Farm plan only; built from long-standing farm requests. Not for the 1-5 printer free user.
- Bambuddy (S10, S11): project due date, counts and order labels; #3847 (2026-12-03, shipped): several customer orders of the same model in different colours are hard to tell apart; #3655 asks for bag labels showing due date and counts.
- 3DPrint.farm: nothing beyond round one located.

## Not reached
- reddit: refused; not tried.
- https://www.3dprintpricing.pro/ : connect timeout twice; wanted web plans and changelog.
- https://play.google.com/store/apps/details?id=com.ivan.calc3dprintflutter : truncated; wanted reviews.
- iTunes review feeds for the three iOS apps: empty; only the web page's reviews read.
- https://community.ultimaker.com : search 403.
- Etsy Community and Etsy template reviews: 403/not reachable; spreadsheet listings seen in search results only.
- Deposit discussions among sellers: searches returned seller guides only, not opened.

## Sources
- S1 https://foxtrack.studio/ and https://foxtrack.studio/changelog - maker pages - to 2026-12-19 - opened 2026-12-23
- S2 https://foxtrack.studio/ pricing section - maker - undated - 2026-12-23
- S3 https://makerq.io/ and https://makerq.io/faq - maker - undated - 2026-12-23
- S4 https://apps.apple.com/us/app/id6743996044?see-all=reviews - store listing and reviews - 2025-04..2026-12 - 2026-12-23
- S5 https://apps.apple.com/us/app/id6502561182?see-all=reviews - same - 2024-10..2026-11 - 2026-12-23
- S6 https://apps.apple.com/us/app/id6764409560?see-all=reviews - same - 2026-04..11 - 2026-12-23
- S7 https://printago.io/changelog and https://apps.shopify.com/printago/reviews - maker log, reviews - 2025-09..2026-12 - 2026-12-23
- S8 https://simplyprint.io/blog/3d-print-farm-software-projects-shop/ - maker post - 2026-10-15 - 2026-12-23
- S9 https://forum.prusa3d.com/t/73259 - seller thread on quoting and tracking - 2026-08..12 - 2026-12-23
- S10 https://github.com/maziggy/bambuddy/issues/3847 and /3655 - user requests - 2026-11..12 - 2026-12-23
- S11 https://github.com/maziggy/bambuddy/issues/1875 and /991 - requests and maintainer answers - 2026-04..07 - 2026-12-23
- S12 https://www.producthunt.com/products/foxtrack - launch page - 2026 - 2026-12-23
- S13 https://forum.bambulab.com/t/260689 - round-one thread, rechecked - 2026-10..12 - 2026-12-23
