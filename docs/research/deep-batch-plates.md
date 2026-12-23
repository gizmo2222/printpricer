# deep-batch-plates

Model: Claude Sonnet 5.6. Date: 2026-12-23. Pages opened: about 35 (forum threads, GitHub issues, READMEs, calculator pages).
Searches: about 15 (web, Discourse search.json, gh issue search). Reddit not tried.

## Findings

- F1 (code) A sliced 3MF with several plates loads the heaviest plate only; the others are dropped. parser.js:233-251. (single; S1)
- F2 (code) Round one's "silently" is partly wrong: in-app help says it (index.html:922). The load toast says nothing about plates (main.js:88-99). (single; S1)
- F3 (code) Without slice_info data, the plate_N.json and embedded .gcode fallbacks take the FIRST file, not the heaviest (parser.js:224-227, 254-256, 278-280). (single; S1)
- F4 (code) The sheet treats loaded time and grams as ONE unit and multiplies by quantity; labour is once per order (calc.js:112-126). No pieces-per-plate, part-filled plate or per-plate handling. (single; S1)
- F5 Plates most often mean parts of one product or project, often grouped by settings or material: 5 of 6 people who showed what their plates hold. (some; S2 S3 S4)
- F6 Plates can also be variants to choose from, or used only when an option is on: 2 people, 2 threads. Summing all is wrong there. (some; S2 S5)
- F7 Unrelated jobs sharing one file, or copies spread over plates: no first-person case found in what was opened. Not proof of absence. (single; S2-S6)
- F8 Slicer users want totals across plates so they need not add by hand: BambuStudio #1166 (2023, open), one forum ask, #12827 cost request. (some; S8 S9 S10)
- F9 The doubled "All Plates" total was a support-column bug: per-plate rows added to the real weighed 957 g, the total said 1914 g. Staff said fixed, Oct 2024. (pattern; S11 S12)
- F10 All-plates totals keep having faults (instances across plates, unprintable or unsupported plates): 3 issues 2026. Per-plate figures are the safer input. (some; S13 S14)
- F11 Batch pricers count runs = ceil(pieces / per plate) and notice the part-filled last run; the worked whistle case is from a calculator maker, not an independent seller. (some; S7 S15)
- F12 Sellers price handling and setup mostly per order, with a minimum fee; per-plate change time is raised mainly by tool makers. (some; S7 S9 S15 S16)
- F13 Five rivals keep plates separate then total them (sum, or pick); none found that keeps only the heaviest. (pattern; S15 S17 S18 S19 S20)

## Candidates

- C1 Read every sliced plate, sum by default, list plates with a tick each: **partly** (all parsed, heaviest kept). F1 F5 F6 F13. No new stored field. Strongest.
- C2 Toast says "N plates in file, using ...": **missing** (help text only). F2. No field.
- C3 "This load makes N pieces" divisor, so quantity means pieces: **missing**. F4 F11. Session-only needs no field; saving N on a product or archive entry needs a firestore.rules change first.
- C4 Batch of M from N per plate: runs rounded up, last run charged honestly: **missing**. F11. Depends on C3. No field if session-only.
- C5 Handling minutes per plate run: **missing** (labour is per order). F12. Low; a new settings field needs a rules change.
- C6 Price each plate as its own line or product: **missing**. F6. Low; one rival does it by default, evidence of demand not found.

### Strongest: C1, smallest version
1. Parser returns `plates: [{index, hours, filaments}]`; hours and filament rows = sum of sliced plates; rows merged by type + colour.
2. Plates with no slice figures are shown as "not sliced", never counted as zero.
3. More than one plate: a short list by the drop zone, all ticked, each with time and grams; unticking recalculates. Toast says "N plates summed".
4. Do the same, or at least say the count, in the two fallbacks (F3).
5. Update index.html:922, the README parser row and tests/parser.test.js:143.
No new stored field: the sum lands in the existing time and filament inputs. The list is session-only, so a saved quote does not remember which plates were ticked.
Say on screen that quantity then means sets of the ticked plates.

### Do not build
- Guessing what plates mean (from names or similarity) and silently picking or dropping: F5 F6.
- Multiplying a plate by the plate count, or reading any slicer "All Plates" total: F9 F10.
- One saved product per plate by default: F5 (plates are mostly parts of one thing).
- A plate nester, object-skip handling or print queue: outside pricing.

## Detail

### What plates hold (distinct people, threads opened)
| Meaning | People | Where |
|---|---|---|
| Parts of one product or project | 5 | S2 (1), S3 (3: over 20 plates by settings; 7 by material; 6 multi-part), S4 (1: 12 plates, a shoe in pieces) |
| Variants or option-dependent | 2 | S2 (same person as above), S5 (plate 3 used only for some options) |
| Unrelated jobs | 0 | - |
| Unclear | 2+ | S6 customiser with 3 plates; S11 5- and 6-plate projects, contents unstated |
- S2 also shows one person doing both parts and variants in one upload.
- The sample is small and from one slicer's forum, weighted to model designers rather than sellers.

### Sum errors
- S11 (2024-10-20 to 11-11, 6 posters, no staff reply): 5 plates 957.00 g by rows, 1914.01 g total; another, 6 plates about 600 g vs 1300 g. Support column equalled Model.
- S12: BambuStudio #4879 (2024-09-23, staff 10-16 "latest version has been fixed"), #4999 (09-27), #5071 (10-24, closed 10-25), #4931 (10-03, closed stale 2026-12-15).
- S13: OrcaSlicer #14419 instances across plates (2.5.0-dev, closed 2026-06-26). S14: BambuStudio #12699 (open, 2026-10-21), #11371 (open, 2026-07-01).
- The bug was in the slicer's on-screen total. Whether it reached the exported per-plate slice_info was not checked; per-plate values matched real weight in S11.

### Batches
- S7 post 17 (2026-12-21, maker of a calculator): 24 per plate, 150 ordered, a seventh run for six; at $0.50 each those six leave $2.64, $1.64 after 3 min handling at $20/h.
- S7 post 18 (2026-12-22, the asking seller): "i can do 100 to 150 per plate" but a 64-object skip cap makes failures costly.
- S7 post 16 and S9 post 5 (2026-12-07, one person in both): printer time cheap, own time "mostly per order"; fixed fee plus minimum. https://forum.bambulab.com/t/256018
- S9 post 16 (the S7 maker again) asks how to factor setup time on a partial plate; nobody had answered by 12-19.
- S15 goodprints3d: runs = ceil(planned / per plate), full plate time and material even for a part-filled last run; separate order setup minutes and unload minutes per plate.

### Rivals
| Tool | Multi-plate | Copies / batch | Reaction seen |
|---|---|---|---|
| LayerWorth (S16) | 3MF import paid; free is one layout by hand; up to 20 layouts | plate runs and finished units; setup once, labour per plate | none found |
| print-price-bench (S17) | sums as one set, or single-plate picker; several .gcode files too | reads parts per plate; per set or per part; setup per plate | none found |
| printcalc (S18) | per-plate rows plus total (9-plate example) | not mentioned | none found |
| 3dprintcalc.no (S19) | one product per plate, quantity 1 | per product | none found |
| Hark Tech (S20) | card with tick box per plate, price updates | not mentioned | none found |
| fdm-price-calc 1.0.0 (S21) | per-plate records | quantity multiplier only | none found |
| goodprints3d (S15) | manual entry, no file | runs rounded up | none found |
- Summary only, not opened: MakerWorld "3D Print Cost" charges startup per plate; SimplyPrint splits a multi-plate 3MF into files; Printago added per-plate selection (April 2025).
- S22 emanueletech/3d-print-cost README and 5 issues: nothing on plates in the lines matched.

### Code today (S1)
- parser.js:233-239 parses every `<plate>`; 241-251 keeps the one with most grams (`plateMassG`, 355-357); equal grams keep the first. Plates with neither time nor filament are skipped.
- `parsePlateBody` (334-354) keeps only `prediction` and each filament's used_g, type, colour. Thrown away: every other plate, the plate count and index, and any other per-plate metadata or object entries (so also pieces per plate).
- Time-only and filament-only values come from the chosen plate; nothing is returned that would let the caller know there were others.
- main.js:76-86 writes the values into the time fields and replaces the filament rows; 88-99 toast is "Loaded · time · N filament(s)" plus any "Check:" warnings.
- calc.js:112-123 multiplies grams, power, machine time and overhead by quantity; 126 labour once per order.

## Not reached
- https://forum.prusa3d.com/forum/prusaslicer/multiple-build-plates-in-one-project/ - page gave no post text; wanted Prusa users' meaning of beds.
- https://help.prusa3d.com/article/multiple-build-plates-on-prusaslicer_823894 - seen in search summary only.
- https://makerworld.com/en/community/post/1834593 - 403.
- A real multi-plate slice_info.config was not opened this round; object entries and pieces-per-plate rest on S17's claim.
- Reddit: not tried, refuses.

## Sources
All opened 2026-12-23.
- S1 F:\dev\printpricer\printpricer (parser.js, main.js, calc.js, index.html) - this app's code - current
- S2 https://forum.bambulab.com/t/239021 - "Stop uploading separate profiles for parts of a model" - 2026
- S3 https://forum.bambulab.com/t/28091 - users describing many-plate projects - date not noted
- S4 https://forum.bambulab.com/t/254626 - 12-plate shoe project - 2026
- S5 https://forum.bambulab.com/t/229351 - multi-plate generator upload errors - 2026-01-29
- S6 https://forum.bambulab.com/t/258388 - customiser with 3 plates - 2026
- S7 https://forum.bambulab.com/t/256018 - pricing a print job - 2026-07-02 to 12-22
- S8 https://forum.bambulab.com/t/59443 - ask for a grand total in All Plates - 2024-02-18
- S9 https://forum.bambulab.com/t/260689 - cost and price calculator request - 2026-10-06 to 12-19
- S10 https://github.com/bambulab/BambuStudio/issues/1166 and /12827 - 2023-01-24, 2026-10-30
- S11 https://forum.bambulab.com/t/106051 - total filament wrong - 2024-10-20
- S12 https://github.com/bambulab/BambuStudio/issues/4879 /4999 /5071 /4931 - 2024
- S13 https://github.com/OrcaSlicer/OrcaSlicer/issues/14419 - 2026
- S14 https://github.com/bambulab/BambuStudio/issues/12699 /11371 - 2026
- S15 https://www.goodprints3d.com/pages/3d-print-client-quote-calculator - calculator (maker page) - undated
- S16 https://layerworth.com/calculator - calculator (maker page) - undated
- S17 https://github.com/JarvisAKF/print-price-bench - README (maker) - undated
- S18 https://github.com/Gunderson3d/printcalc - README (maker) - undated
- S19 https://3dprintcalc.no/guides/how-to-use - maker guide - undated
- S20 https://harktech.co.uk/help/sliced-3mf-instant-quote - print service help - undated
- S21 https://pypi.org/pypi/fdm-price-calc/json - package description (maker) - 2026-05-17
- S22 https://github.com/emanueletech/3d-print-cost - README and issues (maker) - 2026
