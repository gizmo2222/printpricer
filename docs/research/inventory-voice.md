# inventory-voice

Claude Sonnet 5.6. Date 2026-12-23. About 35 pages, threads and issues opened; about 20 web searches.
Reddit could not be read at all (search tool refuses reddit.com), so every theme lacks that voice.

## Findings

Strength: pattern = 3+ independent sources, some = 2, single = 1.

- F1 pattern: "How many grams are left, and is it enough?" is the core job. AMS and slicer figures are distrusted
  or missing for third-party spools, so people weigh. S9 S10 S11 S13 S14
- F2 pattern: Keeping records current is where tracking fails: entry is tedious, spares never get entered, some
  give up. S3 S5 S10 S14 S16 S17
- F3 pattern: The most-reacted ask is automatic deduction from the printer or slicer (141, 36, 31, 29
  reactions). Needs a printer or slicer connection. S1 S7 S8
- F4 pattern: Empty-spool (tare) weight is the missing number for weigh-to-remaining. Users want per-brand
  defaults, and real spools often hold more than nominal. S6 S11 S13 S15 S23
- F5 pattern: "Low" should be judged per material and colour across partial spools, with unopened spares counted
  separately; a low spool is not always a reorder. S4 S5 S12
- F6 some: Stock should be checked against queued or ordered work, not only burn rate, so a colour does not run
  out mid-order. S12 S16 (one farm post plus two vendor posts)
- F7 some: People want a history of weight and location changes with a reason (failed print, moved). S2 S12
- F8 pattern (mild): Drying: a "last dried" stamp answers it; full drying logs look niche. S2 S12 S20
- F9 some: Purchase record to reorder (supplier, last price, link), so nobody digs through order e-mails. S2 S8
  Price history over time: single and weak. S2
- F10 pattern: QR, NFC and barcode scanning are popular in dedicated trackers, but unreliable scanning is also a
  top complaint and tag formats are fragmented. S2 S12 S18 S21
- F11 some: Crashes, data loss, subscription caps and no offline use push people away or back to spreadsheets.
  S18 S19
- F12 some: The category is crowded: about 15 small App Store apps, free self-hosted tools, paid tiers around
  EUR 49 a year. S22 S24 S25
- F13 some: Colour asks are colour names, filtering by colour and a total per colour. No request for
  closest-colour matching against stock was found. S1 S7 S12
- F14 pattern: Fast entry of many spools matters (barcode, bulk, import from another tracker). S2 S7 S12 S18

## Candidates

- Weigh-to-update: enter scale reading, subtract stored tare, set remaining. partly (spool weight and remaining
  exist; no tare field, no weigh action found). F1 F4
- Tare default per vendor or spool type, editable, maybe a small built-in list of common brands. partly (vendor
  field exists). Tension: last run rejected a bundled filament DB; a short tare list is far smaller. F4
- Restock view: totals by material and colour, sealed-spare count, user-set threshold, copyable shopping list.
  partly (per-spool low flag at a fixed 50 g and run-out forecast exist). F5 F13
- Committed grams from open accepted quotes, shown against stock. partly (quote shortage warning and stock
  deduction from the archive exist; no reserved total found). F6
- Reorder link and last price on a spool. partly (vendor, purchase date, cost exist). F9
- Duplicate spool / "add N of these". partly (CSV import exists). F2 F14
- Adjustment log with a reason. partly (refill history with a note display exists). F7
- "Last dried" date: exists. No drying log. F8
- QR or text spool labels: optional, low priority; print only, typed lookup still works. F10
- Do not build: NFC or RFID tags, AMS or live deduction, Spoolman connection, full filament database, closest
  colour matcher. F3 F10 F13
- Offer: keep saying free, no account, works offline, data exportable. partly (the app is free with no account
  and has a JSON backup; spool CSV export not verified). F11

Last run's calls, within this angle (Q5):
- NFC tags: still holds. Demand is louder (30 reactions on OpenPrintTag, S2) but several formats compete and a
  static browser app is poorly placed.
- QR labels: demand is real and repeated, but complaints show scanning fails often. Revisit as low priority.
- Bundled filament DB: holds for a full DB; a tare list is worth separate judgement.
- Spoolman connection: no evidence found that changes it.
- Material mismatch, resin, multi-plate 3MF, Etsy CSV: not covered by this angle.

## Detail

### Who is speaking
Mostly owners of Bambu and Klipper printers, many hobbyists with many spools. The invested users are the
self-hosters (Spoolman, FilaMan, Bambuddy): more technical than this product's customers and often connected to
printers. Small sellers and farms appear rarely: one 8-printer owner (S16), one bursty project printer (S12),
one student team (S14). App reviewers (S18) look closest to hobbyist sellers.

### Spoolman, by reactions (S1 S2 S3), opened 2026-12-23
- #217 Bambu integration, 31 reactions, 38 comments, open since 2023-12.
- #776 OpenPrintTag, 30 reactions, 2025-10. #723 NFC tags 9. #799 RFID 3. #828 NFC 4.
- #69 auto density 20. #156 Moonraker 15. #501 accounts/multi-user 12. #552 spool picture 11. #356 fuzzy search 11.
- Filter by colour #739 8, #109 7. Labels #685 8, #68 7, #713 5, #80 5 (much already shipped).
- #751 note on weight decrements, 7: one user keeps it "in a text document".
- #705 import from other managers 6. #789 scan maker barcode 6 (setting up 50+ spools is slow).
- #882 unopened spools 5. #571 adjust-weight button 5. #477 initial weight resets 4.
- #299 cannot enter a spool heavier than nominal 3 (a commenter had 1004 g). #307 vendor default tare.
- #207 storage vs active spools 3: spares not entered because it is too much trouble.
- #1026 (2026-08) new web UI complaints 5, 14 comments, mixed; one cannot sort by remaining weight.
- #1357 (2026-12-11, 0) wants purchase data and reorder hints: "digging through old order e-mails".
- #1320 (2026-11-08, 1) restock list: "A low spool does not always mean I need to reorder."
- #609 (2025-01) track moisture by weight. PR #711 drying tracking, draft since 2025-06, maintainer calls it
  niche, two commenters in favour (S20).

### FilaMan (S4) and Bambuddy (S12)
- FilaMan: few reactions (small community). #275 (2026-11) threshold on total per material and colour; #276
  unopened refills; #353 (2026-12) usage stats from manual weighing; #290 remaining value; label issues
  #12 #17 #60 #63 #92 #125.
- Bambuddy: #1267 QR/NFC labels 9; #1497 (2026-05, 4) pending demand vs stock, says burn-rate forecasts suit
  bursty printing badly ("Neither existing tool fits this pattern"); #3284 total per colour 4; #3333 location
  and weight history 3; #2863 drying stamp 3 ("lose track of whether it was one of the ones I just dried").

### Bambu Studio and Orca (S7 S8)
- Orca #2955 Spoolman integration 141 reactions, open since 2023-12. #1923 remaining filament 8, closed.
- BambuStudio #1186 inventory 29 reactions, 2023-01; a 2026-09 comment says most exists now but not automatic
  deduction. Studio's own Filament Manager arrived about 2026-04.
- Follow-on bugs: #10445 (36) pick AMS filament from manager; #10484 not subtracting; #10766 spools reset to
  1000 g; #13197 and #13010 non-RFID spool set to 0 g; #13777 (2026-12-19) at least five spools ran out in a
  week, errors of about 100 to 476 g. #10569 colour names, not only hex.

### Forums (S9 to S11, S13 to S17)
- S9 (2023-02, 6 posters): 3 want grams left on generic spools, 2 "enough for this print?", 3 use up leftovers,
  1 says niche.
- S10 (2023-11 to 2025-03, 7 posters): third-party spools untracked; scale plus Excel; one dropped an OctoPrint
  filament manager; one tapes a weight note to the spool.
- S11 (2024-12 to 2025-04, 8 users): three weigh (about 5 g accuracy); "I don't trust that thing when I get
  close to the end"; wants tare on the label.
- S14 (2024-08): entry "very very tedious"; the Spoolman user: "The trick is going to be keeping that up to date".
- S15 (2019 to 2023): Prusament empty spools about 200 to 250 g, many guess 250.
- S16 (2026-07 to 10): 8-printer owner fears "running out of a colour mid-order"; distrusts own spreadsheet;
  another holds three months of stock and says users forget to scan. Two replies are vendors, weighted low.
- S17: a free browser tracker posted 2026-04 got 1 reply.

### App reviews (S18 S19)
- Spoolstock: 131 ratings, 4.56 average; about 30 written reviews read, 2024-06 to 2026-11. Praise: know what
  they own, avoid rebuying, QR labels, locations, cost per print, web version. Complaints (approximate counts):
  crashes or blank screens 5, scanning 4, database gaps 3, paywall 2, offline 1, neglected 1, login 1, wants
  slicer import 1. One paywall quote (2025-11): "continue using my excel spreadsheet before I pay a monthly fee".
  One reviewer (2026-11) weighs every spool on arrival and on unload.
- 3D Print Filament Tracker: 3 reviews; one "Deleted all my data" (2025-12-10), one freezing, one wants barcode.

### Demand and competitors
- Search suggestions (S23): "filament inventory" adds tracker, app, spreadsheet, excel; "empty spool weight"
  adds database, catalog and brand names.
- Filamio (S24): QR, weighing, shelves, sharing, CSV; free for 50 spools, EUR 4.99/month or 49/year, business
  9.99/month.
- OpenSpool (S21): small; top issue Spoolman support 4; asks for many vendors' RFID formats.

## Not reached

- reddit.com (r/3Dprinting, r/BambuLab, r/klippers): complaints and farm voices; tool refuses the domain.
- https://suggestions.simplyprint.io/332 - SimplyPrint filament requests (HTTP 403).
- SimplyPrint filament manager help page: seen only as a search summary (estimates from G-code, cannot track
  SD or USB prints). Lead only. No independent SimplyPrint reviews found.
- "Spoolo" inventory and SpoolEase: no user feedback found.
- https://github.com/Niko11111/SpoolmanScale and Printables 1245406 (DIY scales): search summary only.
- HueForge / FilaScope colour matching: search summary only.
- G2, Capterra, Google Play reviews: not tried.

## Sources

All opened 2026-12-23. GitHub items read with gh.

- S1 https://github.com/Donkie/Spoolman/issues - top 60 by reactions - 2023 to 2026
- S2 https://github.com/Donkie/Spoolman/issues/1357 (also /1320 /751 /789 /609 /776) - issues - 2025 to 2026
- S3 https://github.com/Donkie/Spoolman/issues/207 - storage spools - open
- S4 https://github.com/Fire-Devils/filaman-system/issues - FilaMan issues - 2026
- S5 https://github.com/Donkie/Spoolman/issues/882 - unopened spools - 2026-03-14
- S6 https://github.com/Donkie/Spoolman/issues/299 (also /307 /571) - weights - 2024 on
- S7 https://github.com/OrcaSlicer/OrcaSlicer/issues/2955 - integration request - 2023-12-01
- S8 https://github.com/bambulab/BambuStudio/issues/1186 (also /10445 /13777) - inventory - 2023 to 2026
- S9 https://forum.bambulab.com/t/feature-request-virtual-spool-library/5405 - 2023-02
- S10 https://forum.bambulab.com/t/fr-see-how-much-is-still-on-a-roll/37260 - 2023-11 to 2025-03
- S11 https://forum.bambulab.com/t/calculating-the-remains-on-a-spool/123429 - 2024-12 to 2025-04
- S12 https://github.com/maziggy/bambuddy/issues/1497 (also /3168 /1267 /3284 /3333 /2863) - 2026
- S13 https://forum.bambulab.com/t/tracking-filament/186508 - question only - 2025-07
- S14 https://community.prusa3d.com/forum/english-forum-general-discussion-announcements-and-releases/tracking-filament-inventory/ - 2024-08
- S15 https://community.prusa3d.com/forum/english-forum-general-discussion-announcements-and-releases/weight-of-prusament-petg-spool/ - 2019 to 2023
- S16 https://forum.bambulab.com/t/we-need-better-tools-for-managing-our-print-farm/10484?page=2 - 2026-07 to 10
- S17 https://forum.bambulab.com/t/sharing-a-free-filament-tracker-i-built-for-makers/246460 - 2026-04
- S18 https://apps.apple.com/app/id6480470069 - Spoolstock reviews (iTunes feed) - 2024-06 to 2026-11
- S19 https://apps.apple.com/app/id6749328248 - tracker app reviews - 2025 to 2026
- S20 https://github.com/Donkie/Spoolman/pull/711 - drying tracking - 2025-06 on
- S21 https://github.com/spuder/OpenSpool/issues - tag formats - 2025 to 2026
- S22 https://dev.to/disane/spoolman-your-filament-reel-management-37ha - Spoolman praise, QR needs HTTPS - undated
- S23 https://suggestqueries.google.com/complete/search?client=firefox&q=empty+spool+weight - suggestions - live
- S24 https://filamio.com/en/ - competitor page and pricing - live
- S25 https://apps.apple.com - App Store search for filament inventory apps (iTunes search) - live
