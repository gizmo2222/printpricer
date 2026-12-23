# Keeping spool weights true (deep-spool-upkeep, round two)
Model: Sonnet 5.6 (claude-sonnet-5-6). Date: 2026-12-23. Pages and API records opened: about 40. Searches: about 10.

## Findings
- F1 pattern: people weigh the spool and subtract the empty weight, mostly when it looks low or before a long print, not on a schedule. About a dozen people, two forums. A minority weigh on arrival, at every unload, or keep a spreadsheet. S1 S2 S3 S6 S7
- F2 pattern: the empty weight is the sticking point. People weigh an empty, note it on the spool or a slip, or derive it from a new spool; they ask for it on the sticker or in the app. S1 S2 S3 S4 S6 S7
- F3 some: deriving tare as "new gross minus 1000 g" is shaky. Reports differ: spools usually a little over 1 kg, refills 750-900 g, or never more than a couple of grams off. S2 S10(#299)
- F4 single (data): tare is not one number per brand. 24 of 79 brands in SpoolmanDB list more than one empty weight for 1 kg spools; 13 differ by 50 g or more. S8
- F5 some: cardboard is lighter than plastic (median 140 g against 189 g in SpoolmanDB), but both ranges are wide (75-260 and 107-400 g). S8 S9
- F6 some: published tare lists are either stale forum posts with no reuse licence, or small repos. SpoolmanDB is the maintained one found (MIT, pushed 2026-12-21). S8 S9
- F7 some: no shared gram threshold for "low". Forum users compare the remainder with the job's slicer grams; one judges by about an inch of coil. S6 S7 S14
- F8 single: the only stated default found is SimplyPrint's: near-empty below 50 g or 10%, auto-empty below 10 g or 2%. S11
- F9 pattern: established trackers treat weigh-in as a first-class action (scale reading, stored empty weight, computed remainder). SimplyPrint, Spoolman, OctoPrint SpoolManager. S11 S12 S13
- F10 some: people want a history of decreases with a note, not only refills. Spoolman #751 (open, 7 reactions); SimplyPrint ships a history timeline. S10 S11
- F11 pattern: remaining filament that updates and can be trusted is the loudest ask. Bambu Studio #2386 has 94 reactions; several 2026 bugs report weights not deducting or resetting. S15
- F12 some: moving data in and out matters to those with many spools: Spoolman #705 (6 reactions, one has 100+ spools), #566, #212; SimplyPrint sells CSV export on business plans only. S10 S11
- F13 some: totals across part-used spools are wanted: Spoolman #572 (users copy to a spreadsheet to add up), #688 show quantity (6 reactions). S10
- F14 some: several identical spools and copying one are standard in SimplyPrint (Quantity, Duplicate), Spoolman (Clone) and SpoolManager (Copy). Demand for it was not counted. S11 S12 S13

## Candidates
Code today: tare, weigh-in, spool CSV export, colour name, roll count, duplicate, per-spool low threshold and decrease history are all absent.
1. partly - Weigh-in: scale reading minus empty spool sets Remaining (F1 F2 F9). Today only a hand-typed Remaining. No new field (see below).
2. partly - Log every change, down as well as up, with how it happened (F10 F11). Only increases over 1 g are logged (spools.js:486-495); archive deductions write nothing (archive.js:572). No new field.
3. missing - Remember the empty weight per spool (F2 F4). Via the weigh-in history note: no new field. As `tareGrams`: new field, rules first.
4. missing - Spool CSV export (F12). JSON backup already holds spools (storage.js:168-240). No new field.
5. missing - Duplicate spool / "add N of these" (F14). Creates ordinary spool documents. No new field.
6. missing - Totals by material and colour (F13; round one inventory-voice F5). Only an all-spool total (spools.js, about 213). No field if grouped on material + hex.
7. partly - Low threshold editable (F7 F8). Fixed 50 g global (state.js:9). A setting needs a settings-doc rules change; per spool needs a new spool field.
8. missing - Colour name (round one voice-app-reviews F12). New spool field, rules first; users can put it in the name today.
9. missing - Labels. No new evidence of demand here; last run's QR verdict stands. Low priority.

Smallest weigh-in worth building (candidate 1 with 2):
- In the edit form beside Remaining: "Scale reading (g)" and "Empty spool (g)". Show reading − empty and put it in Remaining; the person still presses Save.
- Refuse a reading below the empty weight. Warn, but allow, a result above the spool's capacity (Spoolman #299: real spools run heavy).
- On save, push `{date, grams: delta, afterGrams, op: 'weigh', note: 'scale 612 − empty 190'}` to refillHistory, instead of 'refill'. Prefill Empty from this spool's last weigh entry (keep the number in the entry, e.g. `tare: 190`).
- No new stored field: validSpool checks only the length of refillHistory (firestore.rules:231), not its entries.
- Trim the oldest entries: the list is capped at 1000, and past that the rules reject the write.
- Rename the panel "History"; it already renders signed grams and notes (spools.js:439-445).

Ordered small builds: (1) weigh-in; (2) log archive deductions, and remove the entry on archive undo (archive.js:587); (3) duplicate / add N; (4) spool CSV export; (5) totals by material and colour; (6) editable low threshold (rules deploy); (7) colour name (same rules deploy as 6 if both are wanted).

Do not build:
- A brand tare table that silently fills the empty weight (F4). At most an editable hint, and SpoolmanDB (MIT, keep the notice) would be the source.
- Deriving tare automatically as gross minus 1000 g (F3).
- A blanket percentage or per-job "low" engine: the existing shortage warning already compares with the job (F7).
- Live printer or AMS deduction, NFC, barcodes, a Spoolman connection: nothing here reopens the last run's verdicts.

## Detail
### Weighing behaviour
- S1 (Dec 2024-Apr 2025, 8 posters): several weigh when low because they distrust the estimate; about 5 g accuracy reported; one finds Bambu tare consistent within 1-2 g; one has a 195 g tare and wants it printed on the sticker.
- S2 (2025, 11 posters): one lost a 200 g print after miscalculating the remainder; one weighs each new spool and tapes the derived tare on; one lists Bambu reusable spool plus core at 245/255/253 g; one who buys hundreds a year weighs before and after drying.
- S3 (Jun-Nov 2026, 2 people): wants the new spool's gross weight stored so later only the total is typed; lent spools force remembering tare.
- S4 (Jan 2025, 1 poster, 2 likes): asks for an empty-spool weight field.
- S5 (Sep 2024, 1 poster, 4 likes): wants to set remaining weight by hand for third-party filament.
- S6 (Jan 2024, 8 posters): weighing when new and on demand; a paper slip with the tare; marker on the spool at every unload (one each). Others prefer software deduction; one objects it fails with more than one printer.
- S7 (Mar 2026 and undated): weigh empty of the same type and subtract; one keeps a spreadsheet of new rolls; one says results are within about 25 g (from a search snippet of the Prusa forum, lead only).
- No gross-versus-net mistake was described first-hand beyond S2. The code risk: CSV alias 'spool weight' means filament capacity here (spools.js:102), while Spoolman uses "spool weight" for the empty spool. Its real export headers were not checked.

### Tare data (S8, own count over filaments.json: 10502 entries, 92 makers)
- 79 makers have a tare for a 1 kg spool; 55 have one value, 24 several.
- Examples (g): Bambu Lab 250; Prusament 186/193/278; Polymaker 140/145/250; eSun 153-240 (seven values); Overture 132/147/155/174; Sunlu 130/189; ELEGOO 154/165/169; Hatchbox 251; Creality 120/188; AmazonBasics 232-390; Protopasta 75.
- Across entries: median about 169 g, 30% more than 50 g from the median (entries, not distinct spools, so weighted by colour count).
- Other lists: andersevenrud/filament-spools CC-BY-4.0, last push 2024-04-21; pcboy/spools_weights two brands, one commit, no licence shown; 3dprintingspace thread Feb-May 2021, about 36 entries, "All rights reserved".

### Comparables
- SimplyPrint: colour name and hex, preset empty weight, Quantity, Duplicate, adjust weight by scale with "Subtract empty spool weight" ticked, also grams / amount used / length / %; history timeline; near-empty 50 g or 10%; CSV export on Print Farm, School, Enterprise; CSV/JSON import; basic QR labels on all plans.
- Spoolman: "Measured Weight" entry, empty weight falling back spool, filament, manufacturer (S12 code); "Clone"; label printing; no history of decrements yet (#751). #571 adjust-weight button closed (5 reactions); #567 different tare per spool type (4); #1357 purchase data and reorder suggestions, opened Dec 2026, 0 reactions.
- OctoPrint SpoolManager: README lists colour name, CSV export and import, Copy spool, Template spool, QR scan; labels unticked. #202 compute remaining from a gross reading, closed (5 reactions).
- Bambu Studio: #2386 open since Aug 2023, 94 reactions; #10484 filament manager not subtracting, 8. Bambu forum inventory request (Oct-Nov 2026, about 7 posters): tare by brand, register by measured weight, low warning; one says manual entry is a burden, one says running out is harmless as the printer pauses.
- FilaMeter: listing describes inventory by material, brand, colour, remaining; says nothing on weigh-in, tare, export or history.
- 3DFilamentProfiles: not read (429).

### Repo (read only)
- spools.js: CSV import from line 69; low count 200 and card tag 242; form about 336-410, "Spool weight" label 369 (means filament capacity, worth relabelling "Filament on a full spool"); save and history 480-501.
- filaments.js: shortage warning from line 39; picker low tag line 195.
- archive.js:565-590 deducts, flags newly low, and undo restores.
- firestore.rules:217-235 validSpool uses hasOnly; settings writes go through validSettings (line 363).

## Not reached
- Counted demand for labels, duplicate and colour name in GitHub issues: the search calls timed out.
- Comments on Spoolman #751 and #705 (filtered fetch returned nothing before timing out).
- 3DFilamentProfiles (429 twice), filameter.com (did not render in round one), Printables 464663 tare catalog (403), Reddit (refused).
- atoomnetmarc/empty-3d-filament-spool-weight licence; Ultimaker tare thread; Open Filament Database.
- Any first-person statement of a gram or percent threshold for "low".

## Sources
All opened 2026-12-23.
- S1 https://forum.bambulab.com/t/calculating-the-remains-on-a-spool/123429 - forum thread - 2024-12 to 2025-04
- S2 https://forum.bambulab.com/t/why-dont-you-put-the-weight-of-the-spool-on-each-roll/134917 - forum thread - 2025
- S3 https://forum.bambulab.com/t/tare-function-for-filament-manager-needed/255043 - forum thread - 2026-06 to 2026-11
- S4 https://forum.bambulab.com/t/feature-request-add-empty-spool-weight/135671 - request - 2025-01
- S5 https://forum.bambulab.com/t/manually-enter-non-bambu-filament-remaining-weight/100152 - request - 2024-09
- S6 https://community.prusa3d.com/forum/english-forum-general-discussion-announcements-and-releases/automatic-filament-weight-record-keeping - forum thread - 2024-01
- S7 https://community.prusa3d.com/forum/prusa-core-one-general-discussion-announcements-and-releases/silly-question-re-remaining-filament-on-roll-before-printing/ - thread - 2026-03 ; https://community.prusa3d.com/forum/english-forum-general-discussion-announcements-and-releases/what-do-you-do-with-the-remaining-filament-on-the-spool - thread - undated
- S8 https://github.com/Donkie/SpoolmanDB and https://donkie.github.io/SpoolmanDB/filaments.json - database, MIT - pushed 2026-12-21
- S9 https://3dprintingspace.com/t/empty-spool-weights/1514 (2021) ; https://github.com/andersevenrud/filament-spools (2024) ; https://github.com/pcboy/spools_weights (undated) - tare lists
- S10 https://github.com/Donkie/Spoolman/issues - #139 #212 #299 #566 #567 #571 #572 #688 #705 #751 #1357 - various dates
- S11 https://help.simplyprint.io/en/article/the-filament-manager-feature-bpy529/ - vendor help (marketing) - undated
- S12 https://github.com/Donkie/Spoolman - spoolman/database/spool.py and client/public/locales/en/common.json - current master
- S13 https://github.com/OllisGit/OctoPrint-SpoolManager - README and issues #202 and others
- S14 https://forum.bambulab.com/t/add-basic-inventory-functions/260943 - request thread - 2026-10 to 2026-11
- S15 https://github.com/bambulab/BambuStudio/issues/2386 and /10484 - issues - 2023-08 to 2026
