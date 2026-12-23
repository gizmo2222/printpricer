# deep-job-log: a print outcome log and a measured failure rate
Claude Sonnet 5.6, 2026-12-23. About 30 pages and API records opened; about 40 searches (web, GitHub, forum, HN, app store).

## Findings
- F1 (some) Verdict: build small. The wish is for outcomes to be captured where the job already is. Evidence for a hand-kept per-print log as a habit is thin. S1 S4 S5 S7 S9
- F2 (single) The one long hand log found: a school-lab teacher's spreadsheet, about 1,000 jobs over about two years, started after the fifth spool. A reader replied they were not "this organized". S1
- F3 (some) Two others keep records by hand (one business "although time consuming", one in Airtable) and want them automatic; a third calls manual Excel "a huge amount of work" and wants a slicer log instead. S2 S3
- F4 (single) No account found of someone who started a print log and said when or why they stopped. The drift seen in round one is about spool stock, not print outcomes. (searches S24)
- F5 (single) No minimal hand log was shown to survive beyond F2. The one low-effort measurement that produced a rate: weigh the scrap bins every two weeks against spools used (research protocol, ten weeks, not a hobbyist). S6
- F6 (some) Data changed printer and filament choices: F2 used it for printer reliability, filament ordering and brand performance. Song used it to target waste causes. S1 S6
- F7 (single) No first-person account found where a measured failure rate changed a price. (searches S24)
- F8 (pattern) Rates people quote are mostly memory or guesses, and spread from about 1 in 30 to 1 in 5. S7 S8 S10 S11
- F9 (some) The measured rates with a sample: 19% of material by mass in an ABS open shop; under 7% in Prusa's 20-printer multi-material test. Neither is a hobby seller. S6 S12
- F10 (some) Products capture outcomes by prompting or one tap at the end of an automatically logged print: Bambuddy (opt-in "Ask for Outcome", released 2026-10-02), SimplyPrint ("Not good"). S4 S14 S15
- F11 (some) "Completed" is not "good": users want to mark a finished print as scrap; today it counts as success. S4 S5 S15
- F12 (single) A dialog after every print is unwelcome: a PrintJobHistory request asked to show the edit dialog only on failed prints, and it was built. S16
- F13 (some) Reason taxonomies are wanted by some, but the plugin's labels idea was planned, never scheduled, and auto-closed. S5 S4
- F14 (single) Print-history issues also complain that automatic history misses prints. S2 S16
- F15 (single) The app cannot see outcomes (no printer link). Stamping a quote deducts spool grams at once; nothing records a reprint. archive.js:563-578

## Candidates
- "Failed print" button on an archive entry: deducts the lost grams from the linked spools and counts the failure (F1, F11, F15): missing. **Strongest.**
- "Measured: N failed of M printed here" shown beside Failure rate markup, never auto-applied (F6, F8, F9): partly (rate is typed: index.html:513-515, calc.js:138-141; `printed` status exists: archive.js:21).
- Scrap-bin helper: type scrap grams and filament used, get a suggested Failure % (F5): partly (the % field exists). No stored field. No evidence hobbyists do this.
- Failure reason list (F13): missing. Leave out of the first version.
- Standalone print log, per-print form or post-print prompt (F3, F12): missing. Do not build.

### Smallest version of the strongest
- On each archive entry, one link "Failed print" next to Load / Clone / Print (archive.js:285-290).
- It opens one prompt, grams lost, pre-filled with one unit's grams (`e.grams`). Enter accepts. Cancel does nothing.
- Deduct from the entry's `filaments[].spoolId` in proportion to their grams; show the usual undo toast; add 1 to `fails`.
- Show "failed ×N" on the entry, and under Failure rate markup "3 of 44 attempts failed (7%)", only once attempts reach 20.
  - attempts = fails + the sum of `quantity` over entries marked printed or paid.
  - Say "of jobs archived here": unarchived prints are not counted.
- **New stored field: yes**, a number `fails` on the archive doc. Before any client writes it, firestore.rules needs it in the `hasOnly` list (firestore.rules:286-289), a validator, and `fails` added to the member `affectedKeys` list (firestore.rules:316-318). Without the last, only the group owner could press the button.
- Data-model change: needs a short design and approval first (project rules).
- Zero-field fallback: the same button only deducts spools. It fixes stock but gives no rate.

### What would show it had failed
- After three months of real printing, no or one or two archive entries carry `fails` while spool weights still need hand correction. The app has no telemetry, so this is checked in one's own data or from feedback.
- Entries rarely reach `printed`/`paid`, so the count never reaches 20 and the line never shows.

### Do not build
- A daily print log, a required outcome on every job, post-print reminders, printer integration for outcomes, or auto-changing Failure % from small counts. A preset rate by material or printer: no data supports one (F8, F9).

## Detail
### (a) Hand logs
- F2 log fields: not fully visible (page truncated); the writer names printer speed and reliability, filament use, brands, class usage, colours. Failure recording method is not stated. Still evolving it five months after first posting. S1
- "After tracking about 1,000 jobs I now have a clear picture" of speed and reliability, May 2014. S1
- A search summary claimed the same thread reports success rising 46% to 87%; the fetched text does not contain it. Not used.
- Count: 1 long hand log with duration, 2 ongoing hand records without duration (S2), 1 who wants one and never started (S3), 0 quitters.

### (c) Failure rates found
| Who | Material, printer | Figure | Sample | How known | Src |
|---|---|---|---|---|---|
| University open shop (study) | ABS, commercial FDM | 19% of material in failed prints; 11.9-20.7% per period | 106 kg, ten weeks tracked | weighed bins | S6 |
| Prusa (vendor test) | PLA, MK3 MMU2S | more than 93% success; ~19% needed attention | 478 blocks, 20 printers, ~2 months | vendor count | S12 |
| One owner | Bambu A1 | 1 of 30 | 900 hours | stated, method unknown (search blurb only) | S10 |
| One owner | resin, Form 3 | 81% success | 1.5 months | stated | S11 |
| One owner | resin, several printers | 98% success | 700+ prints | stated | S11 |
| One new owner | resin, Form 3 | 1 failed of 17 | 17 | stated | S11 |
| One owner | resin, Form1+ / Form2 | 1 of ~60; 0 of ~20 | ~80 | memory | S13 |
| One owner | resin, early machine | 20 of 25 failed | 25 | memory | S13 |
| One poster | FDM, 2013 | 1 in 20, down from 1 in 5 | none | guess | S7 |
| One commenter | Ender 3 era / modern | 20% / under 5% expected | none | opinion | S8 |
No figure by seller type, and none comparing materials with a real sample. Blog tables of PLA/PETG/ABS rates give no method and are not used.

### (d) Tools
- Bambuddy #1898 (6 reactions): reject/scrap verdict, closed as completed; release v1.2.5.7 adds an opt-in per-job outcome prompt, with Telegram reaction follow-up #3046. A commercial user argued a prompt beats "relying on someone remembering to edit the archive later". S4 S14
- PrintJobHistory: #193 record a print as failure (labels planned, stale-closed); #99 dialog only on failures (implemented); #211 failures shown as cancelled (open); #75 SpoolManager link is its most reacted history issue (8). S5 S16
- SimplyPrint: automatic history; "Not good" after a print removes it from successes and restores queue quantity; hand logging needs only start time and outcome. S15 S17
- Spoolman and Obico server: issue searches showed no real demand for failed-print records. S18
- A browser print-log page records result and failure reason among about ten fields; no users or story given. S19
- Bambu forum: printer history "is not accurate" for prints sent from the printer or SD card. S2
- Home Assistant SpoolTracker add-on (2026-03) offers manual deductions for failed prints (search hit only). S20

### (e) What the app knows when a job is archived
- Status: `draft, sent, accepted, printed, paid` (archive.js:21); absent reads as draft; no failed state. Changing it writes only `status` (archive.js:80, firestore.rules:316-318).
- Entry (archive.js:484-534 onwards): date, hours, `grams` per unit, printerId/Name, `filaments[]` with spoolId and grams, `breakdown.failure` (the money provision, archive.js:517), settings snapshot including failurePct (state.js:36), `quantity` when above 1.
- Spools: grams × quantity are deducted at stamp time, not when marked printed (archive.js:563-578). A quote never printed has already consumed stock; a failed print consumes stock nobody records.
- calc.js:138-141 applies one global `failurePct` as a markup on subtotal. filaments.js has no failure code.
- Extra click today to record a failure: none exists. Smallest addition: the button above at archive.js:285-290 plus one Enter. The workaround (Clone, then archive again) deducts grams but adds a duplicate quote with no failure mark (archive.js:367).

## Not reached
- https://www.reddit.com/ - hand-log and "stopped logging" accounts; refused from here, not tried.
- https://www.garagejournal.com/forum/threads/the-everything-3d-printer-thread.384990/page-133 - a 20-printer operation reporting 4-6% (search summary only); 403.
- https://community.ultimaker.com/ thread 11624 - 403.
- https://utw10945.utweb.utexas.edu/sites/default/files/2024/40%20Establishing%20a%20Crowdsourcing-Based%20Data%20Collect.pdf - fetched; no rate or logging-compliance figure located in a keyword scan.
- https://www.obico.io/blog/ai-failure-detection-in-3d-printing/ - detected failures against hours (no print total per search summary); not opened.
- App Store review feed for print-log apps - 403. The apps listed have 0-6 ratings.
- https://community.home-assistant.io/t/994230 - SpoolTracker add-on details.

## Sources
- S1 https://groups.google.com/g/k-12-fablabs/c/LILdEx-zNVA - teacher's job spreadsheet thread - 2014-05/10 - 2026-12-23
- S2 https://forum.bambulab.com/t/ability-to-read-log-of-completed-prints/74874 - forum thread, 13 posts - 2024-05 to 2025-09 - 2026-12-23
- S3 https://community.prusa3d.com/forum/english-forum-general-discussion-announcements-and-releases/feature-request-print-log-in-slic3r - feature request - 2018-08 - 2026-12-23
- S4 https://github.com/maziggy/bambuddy/issues/1898 - scrap verdict issue - closed 2026-09-26 - 2026-12-23
- S5 https://github.com/OllisGit/OctoPrint-PrintJobHistory/issues/193 - record a print as failure - closed 2022-01 - 2026-12-23
- S6 https://utw10945.utweb.utexas.edu/sites/default/files/2016/099-Song.pdf - Georgia Tech FDM waste study - 2016 - 2026-12-23
- S7 https://groups.google.com/g/3d604/c/fTe7Y4eZSD4 - club thread on failure rates - 2013-04 - 2026-12-23
- S8 https://news.ycombinator.com/item?id=49784054 - comment - 2026-09-21 - 2026-12-23
- S9 https://github.com/maziggy/bambuddy/issues/3046 - answering the outcome prompt - closed 2026-09-06 - 2026-12-23
- S10 https://forum.bambulab.com/t/170908 - owner's A1/H2D failure counts, search blurb - 2025-11-20 - 2026-12-23
- S11 https://forum.formlabs.com/t/28468 - "current success rate" thread - 2020-08 - 2026-12-23
- S12 https://community.prusa3d.com/forum/original-prusa-i3-mu2s-mu2-general-discussion-announcements-and-releases/thank-you-prusa-for-sharing-failure-statistics/ - Prusa test discussion - 2019-02 - 2026-12-23
- S13 https://forum.formlabs.com/t/8279 - success/fail statistics thread - 2016-05 - 2026-12-23
- S14 https://github.com/maziggy/bambuddy/releases/tag/v1.2.5.7 - release notes - 2026-10-02 - 2026-12-23
- S15 https://help.simplyprint.io/en/article/marking-a-print-as-failed-after-it-finished-qa2ap1/ - vendor help - updated 2026-06-26 - 2026-12-23
- S16 https://github.com/OllisGit/OctoPrint-PrintJobHistory/issues/99 (also #211, #75) - issues - 2020-2023 - 2026-12-23
- S17 https://help.simplyprint.io/en/article/how-to-log-a-print-by-hand-in-your-print-history-p978f5/ - vendor help - undated - 2026-12-23
- S18 https://github.com/Donkie/Spoolman/issues and https://github.com/TheSpaghettiDetective/obico-server/issues - issue searches - n/a - 2026-12-23
- S19 https://alexeysamosadov.github.io/printlog/3d-print-log-app.html - print-log web page - undated - 2026-12-23
- S20 https://community.home-assistant.io/t/994230 - add-on post, search result - 2026-03-09 - 2026-12-23
- S24 (not a page) web, forum and HN searches for abandoned logs and for rates that changed prices; none found - 2026-12-23
