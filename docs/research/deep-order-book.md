# What happens after a quote is accepted (deep-order-book)

Model: Claude Sonnet 5.6. Date: 2026-12-23. About 20 pages and repo files opened, 14 of them showing order fields or stages; about 20 searches. Stopped at the 80 tool-call budget. Page text read through WebFetch is summariser output.

## Findings

- F1 (pattern) Every one of 14 order sheets, trackers and workflows carries a status or stage. S1-S14
- F2 (pattern) 10 of 14 carry a due date or deadline; 10 of 14 a customer. S2-S4 S6-S9 S12-S14
- F3 (pattern) Recurring stages: quoted/approved (4 of 14), printing or in production (6), ready/shipped/delivered (7), paid (6, stage or flag). QC (3), cancelled (3) and on hold (2) are minor. S1-S14
- F4 (some) A structured deposit field is rare: 2 of 14 (S8 S14). 2 more store an amount paid and derive a balance (S7 S9).
- F5 (some) 50% up front is what the two opened sources with a number say; balance when ready to ship. S2 S15
- F6 (some) Deposit paid does not start production or the lead-time clock; approval or payment does. S14 S17
- F7 (some) A quote should state deposit amount, balance timing, what it covers, when binding, refund scale. No standard percentage. S16
- F8 (pattern) Promised date = queue plus working days plus padding, clock starting at payment or the day after purchase. S13 S17 S18 S19
- F9 (single) The only first-person lead-time method found: look at the current print queue and add it on. S13
- F10 (single) Volume threshold: spreadsheets fine at 5-15 orders a month; over 10 active orders memory fails. Vendor claim. S1
- F11 (single) Stock reservation on quote acceptance appears in 1 of 14 (a large bambuddy fork that has grown into business documents). No person asking for it was found in this round. S11
- F12 (some) Calculators do grow into management apps (2 seen in one forum, Oct-Dec 2026). Neither thread shows users praising or rejecting the order side. S20 S21
- F13 (code) The app already deducts spool grams when a quote is stamped, drafts included; nothing restores them when a quote is never accepted, apart from an 8 s undo. Delete path not checked. archive.js:563-594

## Candidates

- C1 Due date on a saved quote, with sort and an overdue mark. **missing**. F2 F8 F9. Strongest.
- C2 Stock that follows status (claim on accepted, deduct on printed), or a release when a quote is dropped. **partly**: deducts at stamp. F13 F11. Fix for existing behaviour more than a new feature.
- C3 Deposit amount and balance due on the printed quote. **partly**: free-text payment terms print today (share.js:73-75, 183). F4 F5 F7.
- C4 Lead time line on the printed quote ("ready in N working days after deposit"). **partly**: can be typed into payment terms. F6 F8.
- C5 Paid-so-far per quote. **partly**: a `paid` status exists, no amount. F3 F4.
- C6 "Open orders" view: accepted and not yet printed, sorted by due date. **partly**: status filter exists (archive.js:18). F1 F3.

Smallest version of C1: one optional date input on the sheet, stored as `dueDate` on the archive entry; shown on the history row, printed on the quote, CSV column, a "due date" sort option, overdue mark while status is accepted. **New stored field**: `firestore.rules` archive allow-list (L289) plus validation, deployed before any client writes it; if group members should edit it, add it to the member `hasOnly` list (L314-318).

Do not build: production stages (slicing, post-processing, QC), printer queue or scheduling, payment ledger or invoices, a reservation-allocation engine, automatic promised dates from queue hours (the app holds no queue).

## The line

Still a pricing tool: one row per quote with a status, a date promised, the terms printed, and stock that is not wrong. Past it: several records per order (jobs, printers, payments, shipments, allocations), a calendar, or anything that must be updated while a print is running.

## Detail

### (a) Field tally, 14 sources

| Field | Count | Sources |
|---|---|---|
| status/stage | 14 | all |
| due date / deadline / timing | 10 | S2 S3 S4 S6 S7 S8 S9 S12 S13 S14 |
| customer | 10 | S2 S3 S4 S5 S6 S7 S8 S9 S10 S14 |
| paid (stage, flag or amount) | 6 | S1 S2 S5 S7 S8 S9 |
| material / colour | 5 | S2 S6 S10 S12 S13 |
| quantity | 5 | S2 S3 S6 S13 S14 |
| deposit field | 2 | S8 S14 |
| stock reservation | 1 | S11 |

Stage lists as written:
- S1: Quoted, Approved, Printing, Post-Processing, Ready, Shipped, Invoiced, Paid.
- S2: Inquiry, Quoted, Confirmed, Slicing, Printing, QC, Shipped, Invoiced, Paid.
- S3: pending, printing, complete, cancelled (fields include quantity_printed, date_ordered, date_needed).
- S4: open, in_production, ready, shipped, cancelled (reference, due_at, price, notes; overdue mark).
- S5: three checkboxes, printed / paid / delivered (Dutch iPad app made for the maker's daughter).
- S6: New, Instructions Ready, Printing, QC, Completed, Delivered, On Hold.
- S8: Quote Draft, Quote Sent, Quote Approved, then job; queue risk On track / Watch / At risk / Overdue.
- S10: Submitted, Planned, Printed, In transit, Delivered, or Rejected (friends, not sales).
- S14: deposit, proof, file package, written approval, hold reason, release date.

The app's own set (draft, sent, accepted, printed, paid) already covers the recurring stages except ready/delivered and cancelled/declined. A `declined` status would matter if C2 releases stock.

Weighting: S3-S10 are small repos, mostly 0 stars (S10 has 22, S11 4); they show what a builder thought of, not what sellers use. No Trello, Airtable, Notion or whiteboard field list could be opened.

### (b) Volume and prior tool
S1 (vendor): sheets fine at 5-15 a month, "10-order test"; free plan capped at 10 a month. S12 (one seller, Dec 2015): wrote that it was "hard to keep track of where I am on each order". S13 (Dec 2026) advises one spreadsheet row per inquiry. No new first-person order count was found.

### (c) Deposits
- S15 (seller terms, edited Jul 2026): at least half of base cost up front; rest plus shipping when ready; deposit forfeited after 30 days of silence.
- S2: 50% at quote acceptance for large custom jobs.
- S16 (UK legal blog): avoid blanket non-refundable wording; tier the refund by work done; show terms before payment.
- Search summaries only, pages not opened: one shop takes 20% non-refundable, another 50%.

### (d) Due dates
- S18 Etsy: processing starts the day after purchase, counted on the seller's chosen days; the date can be edited once, up to 21 days.
- S17 UK print bureau: clock starts at payment, order cutoffs, says 2 days and allows 4.
- S19 seller guide (Oct 2025): average production plus 1-2 days; pick a window met 90% of the time.
- S13: "Check the current print queue and then add in to total time".

### (e) Reserved or short filament
Today in the app: `spoolShortfalls` compares only the current sheet's rows with remaining grams (filaments.js:37-53); low is under 50 g (state.js:9, filaments.js:195). Stamping deducts grams x quantity (archive.js:563-578); undo restores (archive.js:581-594); README.md:137 documents this. So "remaining" means shelf minus everything ever stamped: already net of claimed stock, but also net of quotes that died. Reprints and dead drafts make it drift low. Spoolman issue search for "reserve" returned 2 items, neither titled as a reservation request.

### (f) Calculator to order manager
S20 went from a cost calculator (28 Oct 2026) to "a complete 3D printing management application" (19 Nov 2026); the thread's one user reply asked for English screenshots. S21 is a maker presenting inventory, costs and orders; little reply. No case found of users leaving a calculator for becoming a CRM. Absence of evidence, not evidence users want it.

### (g) What exists in code
- Statuses draft, sent, accepted, printed, paid; absent reads as draft (archive.js:20-24). Dropdown per row (archive.js:71-77). `setEntryStatus` changes only the status, no date recorded (archive.js:79-87).
- `stampAndArchive` (archive.js:452): stores date, hours, grams, printer, filaments, addons, breakdown, VAT, currency, customer, quantity. No due date, deposit, paid amount.
- `printQuote` (archive.js:673-700): quote number, issue date, valid-until and payment terms (share.js:73-75, 165-188).
- Rules: status values (firestore.rules:309), members may update status only (firestore.rules:314-318).

## Not reached
- Etsy listings (403), so no paid order-sheet column list; 4486927392, 4637872599.
- 404 or empty: ClickUp 3D job template, engineeringmonkey gumroad, help.expan.do template, alura wishlist, a Notion template page.
- farmprint-app repo not found by the API. PrintOps order model not read; filaops order model not read.
- Trello, Airtable, whiteboard layouts; Craftybase Capterra reviews (seen only in a search summary); Reddit (refuses).
- Whether deleting an archive entry restores spool grams (read the history delete handler in archive.js).
- First-person order-volume thresholds and complaints about missed or forgotten orders.

## Sources
Opened 2026-12-23 unless noted.
- S1 https://manuflo-9y7.pages.dev/blog/3d-print-job-tracking-software - vendor blog - undated
- S2 https://manuflo-9y7.pages.dev/blog/post-15-3d-printing-order-management - vendor blog - undated
- S3 https://github.com/MKloberg/3dmrp - order model - n/d
- S4 https://github.com/projectbin07-stack/print-farm-os - order model - created 2026-12-09
- S5 https://github.com/Nielskeehh/3D-print-order-tracking - tracker app - n/d
- S6 https://github.com/crokatron/print-farm-tracker - request tracker - created 2026-10-13
- S7 https://github.com/Drewdrew32/print-tracker - order app - 2026-10-10
- S8 https://github.com/bloodygoodbloke/laser-and-3dprint-tracker - job app README - pushed 2026-12-17
- S9 https://github.com/yuliitezarygml/3d-print - workshop app README - 2026-08/11
- S10 https://github.com/neodk2004/pleaseprintit - friends request queue README - 2026-11
- S11 https://github.com/ichwars/PrintOps - fork README and reservation model - pushed 2026-12-23
- S12 https://hubs.com/talk/t/better-order-management/3625 - seller forum - 2015-12
- S13 https://forum.prusa3d.com (topic 73259, "How long does it take you to quote a custom print job?") - forum - 2026-08 to 2026-12
- S14 https://www.goodprints3d.com/blogs/3d/gp3d-asset-26-deposit-approval-and-release-tracker-for-3d-print-jobs-before-production-starts-on-a-maybe - blog - undated
- S15 https://bitbuilt.net/forums/threads/3d-printing-service-commissions-cases-multicolor-prints-custom-graphics-etc.7332/ - seller terms - edited 2026-07-11
- S16 https://sprintlaw.co.uk/articles/deposit-clauses-custom-goods/ - legal blog - undated
- S17 https://www.3dprint-uk.co.uk/lead-times - bureau page - undated
- S18 https://help.etsy.com/hc/en-us/articles/115015588087 - marketplace help - undated
- S19 https://printie.com/blog/2025-10-25-3d-print-fulfillment-lead-times-sla - vendor guide - 2025-10-25
- S20 https://forum.snapmaker.com (topic 43827, Print Cost & Profit) - maker thread - 2026-10 to 2026-12
- S21 https://forum.snapmaker.com (topic 43994, MakerStride Workshop) - maker thread - 2026-11 to 2026-12
