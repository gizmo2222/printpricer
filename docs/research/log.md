# Research log

One entry per run, newest first. Codes such as "A8" are sections of `check.md`; the other names are files in this folder.

## 2026-12-23 - full run

45 workers: 40 searched in three rounds (17, 19 and 4), 4 checked the claims, 1 wrote the report. About 1,500 pages opened before the check, plus store review feeds.

### Before this run

Last full run 2026-11-08, 45 days earlier. 18 ranked rows: 18 in the backlog, all marked done, none fallen through. Two were built without one part: R5 without its wrong-material warning, R11 without Etsy's $100 cap on ads fees. This rests on the backlog's own marks, not on a new look at the code.

### Found

1. **Reading files is the weakest point.** A raw `.gcode` from Bambu Studio gives hours but no grams (7 of 7 real file headers), and the previous file's rows and price stay on the sheet. A real two-plate 3MF counts 51.56 of its 91.06 g. Strong, reproduced: B2, B1.
2. **Paper and screen disagree.** With a quantity and rush set, $31.77 on screen prints as $10.18. A quote for 5 pieces shows one piece's time and grams, and a product saved at 5 prints the price of 5 without saying so. Strong, reproduced: A8 and part E.
3. **Fees and margin look better than they are.** eBay's fee is $0.19 too low on a $25 sale and $0.98 on a $250 one. Ten keychains at $2.60 on Etsy show $2.92 in fees where the real figure is $4.72. A 30% "margin" is 23.1% of the price. Strong: A2, A3, A4.
4. **Small orders and orders of many small pieces come out too cheap.** Seven people use or want a minimum price (A1, strong). Labour counts once per order, so 25 pieces are offered for $32.72 where the cost alone is $66.09 (A7: the fault is certain, the demand thin).
5. **Stock and revenue drift.** Deleting an archive entry does not give its grams back, and drafts count as revenue. Reproduced, but nobody was found asking for it: C2.
6. **Two spool imports the README promises fail on real files.** Spoolman rows come in with wrong grams and prices; SpoolManager files are refused. Strong, reproduced: D2a.
7. **Why people leave pricing tools** (144 voices, mostly store reviews): price is behind 19 of 39 cancellations, and being locked out of one's own records draws the harshest complaints. The real rival is the seller's own spreadsheet. Medium: `deep-pay-leave.md`.
8. **"Free, no account, in the browser, reads the sliced file" is no longer special.** At least six tools do all four; 3DCoster is the strongest, BenchTare the one to watch. Sharing with a group by join code is still found nowhere else. Medium: `r3-who-has-it.md`.
9. **"Custom orders are the worst-served kind of work" was not proven**: `gap-custom-adjacent.md`.

The surprise: most of the top rows are faults in what the app already does, not features that rivals have.

Changed since the last report: two "only here" claims fell and one shrank. Bambuddy and SpoolPilot forecast when a spool runs out, 3DCoster and FoxTrack remind about maintenance, and PrintFarm Pricer carries a calculation in a link, though none found sends a customer a quote that way.

### Added to the backlog (no L rows)

| B id | R id | Item | Value | Size | Why |
|---|---|---|---|---|---|
| B35 | R19 | Bambu Studio's weight lines in raw `.gcode`; clear the last file's rows | 3 | S | 7 of 7 real file headers without grams; reproduced |
| B36 | R20 | Printed estimate and quote match the sheet | 3 | S | $31.77 prints as $10.18; reproduced |
| B37 | R21 | Correct, dated US fee presets; Etsy's listing fee per item | 3 | S | Official pages re-opened; sums under finding 3 |
| B38 | R22 | Minimum order price (approved by Nick) | 3 | S | 7 people use or want one; the check cut it to sheet and quote |
| B39 | R23 | Call markup a markup; show what a typed price earns | 3 | S | "+$0.27" shown on an Etsy sale that loses $0.15; reproduced |
| B40 | R24 | Finishing minutes per piece (approved by Nick) | 3 | M | $32.72 against a cost of $66.09; two people at most asked |
| B41 | R25 | Give grams back on delete; keep drafts out of revenue | 3 | M | Both reproduced; the check cut "stock follows the status" |
| B42 | R26 | Working Spoolman and SpoolManager imports | 2 | S | README promises both; both fail on real exports |
| B43 | R27 | Customer copy without printer, grams and time | 2 | S | Two people in one 2024 thread; reproduced |
| B44 | R28 | Private Notes off the printed catalog; name a licence fee | 2 | S | The notes print today; reproduced |
| B45 | R29 | Read `.bgcode` (time and weight) | 2 | S | Default export of current Prusa printers; one owner and four tool makers on record |
| B46 | R30 | Warn about a decimal comma | 2 | S | Fault reproduced by this session; demand not checked |
| B47 | R31 | Choose a file from the keyboard; name 13 form fields | 2 | S | Same |
| B48 | R32 | Page title, description and link tags | 2 | S | Same |
| B49 | R33 | Count every plate of a 3MF | 2 | M | 51.56 of 91.06 g; no seller complaint found |
| B50 | R34 | Weigh a spool to correct what is left | 2 | M | About 15 people subtract by hand; none says they sell prints |

### Not added

- Weakened by the check: R35 invoice or receipt (the demand is real but mostly from 2016-2017, and rules per country are unchecked); R36 saved products follow today's filament price (worth $0.52 on a 100 g print, no print seller asked); R37 deposit and balance (four people take money up front, none wants it calculated).
- Not checked, because three of the four checkers stopped at the budget guard's 80 calls: R38 backup reminder, R39 open jobs with a due date, R40 several items on one quote, R41 failed-print button, R42 small list jobs, R43 estimate against actual, R44 worked example, R45 other slicers' lines.
- Already in the backlog, already built, or struck by Nick earlier: none of the new rows.

### Do not build

- Printer control, monitoring or print queues (D1).
- A bundled filament database, a live Spoolman link, a spool tare that fills itself in (D2).
- A wrong-material warning per printer (D3).
- Price advice, "sell it for $X" (D4).
- A marketplace link or order CSV that creates quotes or takes off stock (D6).
- A customer database or production planning (D7); a payment ledger and job stages too, on the notes' word.
- Not now: closest-colour match, printed spool labels, a general wrong-material warning (D2, D3).

### Outside the repo

- The parent site links to the app only from its projects page, and its sitemap.xml leaves the app out: add it, and link it from the home page (`gap-distribution.md` F3).
- Only Google Search Console can say whether the page is indexed. People search for "3d print cost calculator" (25 completions), hardly for gcode or 3mf wording (2 each) (F5).
- No evidence for a subscription or paid features: 97 of 106 App Store cost and filament apps have five or fewer ratings (`dead.md` F1). A donation link is harmless, but expect little (`gap-distribution.md` F14).
- Launch posts bring almost nothing; answering pricing threads, saying who made the tool, is tolerated (F7, F8, F13).

### Not reached

- Reddit refused every route, and the archives failed. It is the largest hole. Etsy's forum replies, listings and legal pages, Capterra and two UK forums did not open either.
- Nobody tried a real `.bgcode` file, or Firefox and Safari. Question 2 of `brief.md`, which group of sellers is worst served, has no proven answer.

### Next

- `/backlog` builds the `todo` rows, B35 first.
- Decided: on 2026-12-23 Nick approved two new optional stored fields, the minimum order (B38) and the finishing minutes per piece (B40). Both go in one rules change, deployed once by hand before the client.
- Nick decides: should a price typed as "Target sell price" reach the quote? Today $12 typed is quoted as $7.23 (A8).
- Optional: about three more Opus workers would check R38-R45 and the "do not build" groups nobody re-opened.
