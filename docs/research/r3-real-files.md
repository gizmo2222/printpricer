# r3-real-files: does the file reader get real files right?

Claude Sonnet 5.6. 2026-12-23. About 100 pages and source files opened (approximate: slicer sources, issues, fixtures, forum threads); searches: GitHub issue and code search plus a few web searches (not counted exactly).

## Answer
- (a) The colon-line fault is **real** for Bambu Studio raw `.gcode`: hours read, grams missing. Sure: high (writer source plus real files).
- The Orca-family forks and, by source, QIDIStudio are **not** affected: they write an `=` grams line the parser matches.
- (b) Unsliced plates are **absent** from `slice_info.config`, not zero. The app keeps only the heaviest plate. Sure: high.
- (c) `.bgcode` key names are the same as PrusaSlicer's `=` comments. Sure: high on names, one real output line per claim.
- (e) How many people this touches: the evidence does **not** settle it. Reports are thin and mostly from tool authors.

## Findings
F1. Bambu Studio v02.09.02.65 has the `; filament used [mm]/[cm3]/[g]` and `; filament cost` writers commented out. Raw `.gcode` carries only the colon header `; total filament weight [g] : a,b`, and no cost. pattern [S1]
F2. Real Bambu 02.08.02.61, 02.09.01.70 and 02.02.02.56 files and headers: our parser reads hours and no grams on every one (9 of 9). pattern [S10, S11, S12]
F3. Bambu lists only the filaments used, compacted. `; filament: 1,4` gives the 1-based slots, so a value's position is not its slot. A one-filament file can say `; filament: 4`. pattern [S1, S11]
F4. Bambu's `total filament volume [cm^3]` holds mm^3. Do not read it. some [S12, S14]
F5. The `total filament length [mm]` list is comma-separated; the parser takes the first value only. pattern [S1, S10; parser.js:144]
F6. OrcaSlicer 2.5.4, CrealityPrint 7.3.3, ElegooSlicer 1.5.3.5 and AnycubicSlicerNext (main) write `; filament used [g] = a, b`, slot-aligned with zeros. Real Orca files parse right. pattern for Orca; single (source only) for the last three [S2-S5, S10, S11]
F7. QIDIStudio 2.07.02.73 writes a colon header and also `; total filament used [g] = a, b`, which parser.js:117 matches. Source only: no real file end seen. single [S6, S13]
F8. `slice_info.config` gets a `<plate>` only for a validly sliced plate. `index` keeps the plate's own number; `weight` is empty if zero; `prediction` is integer seconds. `plate_N.gcode` is written per sliced plate. pattern (source, Bambu and Orca) [S7]
F9. "Export plate sliced file" writes one plate; "Export all sliced file" writes all and is enabled only when every non-empty printable plate is sliced. pattern (source) [S7]
F10. Default Bambu export is `.gcode.3mf` (Ctrl+G), which the app reads through `slice_info`. A raw `.gcode` needs File > Export > Export G-code. So F1 misses Bambu's default path. pattern (source), single user [S7, S19]
F11. Of 17 real `slice_info` files (10 owners) 1 had two or more plates; none had empty weight or time. The two-plate file: 51.56 g and 39.50 g, so the app would show 51.56 of 91.06 g. single [S8]
F12. `.bgcode` printer and print metadata blocks carry `filament used [g]`, `filament used [mm]`, `filament used [cm3]`, `filament cost`, `estimated printing time (normal mode)`; print metadata adds `total filament used [g]` and `total filament cost`. Per tool: `a,b` lists. pattern [S9, S15, S16]
F13. Cura "Griffin" files (UltiMaker) give neither hours (`;PRINT.TIME:`) nor grams. single slicer, 2 files [S10]
F14. User reports by cause: colon lines, 3 outside reporters plus tool authors; `.bgcode`, 1 forum user; multi-plate, none opened; unsliced, tools show a message. some (colon), single (bgcode) [S17-S21]

## Candidates
1. Read Bambu colon weight lines: **partly** (reads `=` styles and `slice_info`, not colon lines; parser.js:117-118). F1-F5, F10.
2. Read every sliced plate: **partly** (parses all plates, keeps the heaviest; parser.js:240-251, 355; help index.html:922). F8, F9, F11.
3. Read `.bgcode`: **missing** (main.js:60-68 rejects it; index.html:107 accept list). F12, F14.

## Order of value
1. **Colon lines.** Cheapest, proven on real files, and a silent miss. Reach is limited to people who export raw G-code from Bambu Studio (F10).
2. **All plates.** Silent under-pricing, which costs a seller money. It only hits "Export all sliced file" users. Close to first; I would not defend the order strongly.
3. **`.bgcode`.** Most work, PrusaSlicer and Prusa printers only, one user report. The app already refuses the file openly, so no wrong price results.

## Smallest fix per candidate
None needs a new stored field, so no `firestore.rules` change.

**1. Colon lines** (strongest; smallest version worth building)
- parser.js:117-118: add a fallback matching `;\s*total filament weight \[g\]\s*:\s*([\d.,]+)`.
- parser.js:114-134: when `; filament: 1,4` is present, take each value's material from `filament_type[slot-1]`, not by position.
- parser.js:144: sum the whole length list.
- Do not read `[cm^3]` (F4); it would trip the density warning.
- Fixtures: the 1- and 4-filament Bambu headers (S11) and one PLA+PETG file (S10).

**2. All plates**
- parser.js:240-251: sum hours and grams over plates that have data, merging rows by filament id, and say how many plates were added (toast, main.js ~88-99). If one plate is wanted instead, offer a choice; do not pick silently.
- index.html:922: update the help line.
- No handling needed for empty or unsliced plate blocks (F8).

**3. `.bgcode`**
- main.js:60-68 and index.html:107: accept the extension.
- A small block walker in parser.js that reads the uncompressed printer and print metadata blocks and feeds the same key names to the existing parsing. Check the block layout against libbgcode's specification first; I did not verify it this round.

## Do not build
- Bambu `[cm^3]` volume reading.
- Special cases per Orca fork (F6): they already work.
- Handling for zero-weight unsliced plate blocks: they do not occur.

## Detail

### What each slicer writes
| Slicer (version) | Time | Grams | Length | Cost | Condition |
|---|---|---|---|---|---|
| Bambu Studio 02.09.02.65 | `; model printing time: A; total estimated time: B` (BBL) or `; estimated printing time (normal mode) =` | `; total filament weight [g] : a,b` | `; total filament length [mm] : a,b` | none | header; used filaments only |
| OrcaSlicer 2.5.4 | BBL header as Bambu; non-BBL `estimated printing time (normal mode) =` | `; filament used [g] =` (if weight > 0); `total filament used [g]` non-BBL only | `; filament used [mm] =` | `; filament cost =` (if > 0) | per-slot lines written for all printers |
| CrealityPrint 7.3.3 | as Orca, plus `;TIME:` | as Orca | as Orca, `;Filament used:…m` | as Orca | source only |
| ElegooSlicer 1.5.3.5 | as Orca | as Orca | as Orca | as Orca | source only |
| AnycubicSlicerNext (main, pushed 2026-02-03) | as Orca | as Orca | as Orca | as Orca | no release published |
| QIDIStudio 2.07.02.73 | colon header total time | header colon, and `; total filament used [g] =` | header colon, and `; filament used [mm] =` | `; filament cost =` (if > 0) | source only |

### Parser run on real text
Run through `parser.js` from a scratch copy of bambu-check.mjs. Truth from the source's manifest or the header itself.
| Slicer, version | Source | Hours right? | Grams right? | Every filament? |
|---|---|---|---|---|
| Bambu 02.08.02.61, cube / supports / two plate files | S10 | yes (4/4) | no, none (truth 3.74, 7.26, 3.24, 3.72) | none |
| Bambu 02.08.02.61, PLA+PETG | S10 | yes | no, none (16.27+12.07) | none; length first only |
| Bambu 02.09.01.70, 1 filament | S11 | yes | no, none (18.73) | none |
| Bambu 02.09.01.70, 4 filaments | S11 | yes | no, none (98.33, 10.09, 9.70, 6.60) | none; length first only |
| Bambu 02.02.02.56 header | S12 | yes | no, none (0.95) | none |
| Bambu 02.08 H2C header | S17 | yes | no, none (566.97) | none |
| QIDIStudio 01.10.01.51, quoted header only | S13 | no time line quoted | none in header (11.76); end line not quoted | not testable |
| OrcaSlicer 2.4.2, cube; two PLA | S10 | yes | yes (3.62; 3.50+3.58) | yes |
| OrcaSlicer 2.5.0-rc, Klipper | S11 | yes | yes (0.99) | yes |
| PrusaSlicer 2.9.6, cube; XL PLA+PETG | S10 | yes | yes (3.78; 3.88+4.4) | yes |
| PrusaSlicer 2.9.7, Klipper | S11 | yes | yes (1.2) | yes |
| CuraEngine 5.13.0, Marlin | S10 | yes | estimate from length (4.07) | yes |
| CuraEngine 5.13.0, UltiMaker S5 single and dual | S10 | no | no | no |

The S10 corpus says it was written by an AI agent; its files come from installed slicers, and its two-plate project was edited by script.

### What sellers hold, and unsliced projects
- Bambu's default button gives `.gcode.3mf`. A user expected plain G-code: "it saves it as 3MF" (S19, Nov 2024). I found no count of which file type small sellers keep.
- Unsliced project: this app first estimates from geometry and marks it estimated (parser.js:302-311). Only if that yields nothing does it say to slice or export (parser.js:314-327).
- Another tool refuses and tells the user to slice, or use "Export plate sliced file" (S10, case B07).

### Reports counted
- Colon lines: PrintStash#281 (outside contributor), bambuddy#3764 (contributor; API route, first filament only), one outside report of a wrong material in PrintStash#445. Tool owners or AI-written repos: PrintStash#453, print-handy#444, print-cost-calculator PR 64, onix312/ai PR 39. They show the fault recurs across tools, not how many sellers meet it.
- Weight 0.00 from the headless Bambu CLI (BambuStudio#12651): a slicer edge, not a reading fault.
- `.bgcode`: one Prusa forum user (April 2024) whose calculator stopped pricing filament after moving to the MK4 (S18).
- GitHub search `"total filament weight [g]" bambu` gave 25 hits; `bambu gcode weight not detected calculator` gave 0.

## Not reached
- A real QIDIStudio, CrealityPrint, ElegooSlicer or AnycubicSlicerNext file end.
- A real `.bgcode` or `.3mf` binary (not downloaded, by instruction); `.bgcode` block layout not verified.
- A real `slice_info.config` from a project with an unsliced middle plate (behavior rests on source).
- 48 of 65 code-search hits for `slice_info.config` (rate limit).
- Reddit (refused); slicer forum counts of missing weights.
- A forum thread on All Plates Stats totals (snippet only, not used).

## Sources
All opened 2026-12-23. Dates are publish or release dates where known.

S1 github.com/bambulab/BambuStudio tag v02.09.02.65, src/libslic3r/GCode.cpp and GCode/GCodeProcessor.cpp - writer source - 2026-12-08
S2 github.com/OrcaSlicer/OrcaSlicer v2.5.4, same files - writer source - 2026-12-14
S3 github.com/CrealityOfficial/CrealityPrint v7.3.3 - writer source - 2026-11-25
S4 github.com/ELEGOO-3D/ElegooSlicer v1.5.3.5 - writer source - 2026-09-03
S5 github.com/ANYCUBIC-3D/AnycubicSlicerNext main - writer source - pushed 2026-02-03
S6 github.com/QIDITECH/QIDIStudio v2.07.02.73 and main - writer source - 2026-10-19
S7 BambuStudio bbs_3mf.cpp, PartPlate.cpp, Plater.cpp, MainFrame.cpp; OrcaSlicer bbs_3mf.cpp - export source - same tags
S8 github.com/gilsheps/Printlog test/unit/fixtures/slice/p1s-studio1-2plates/Metadata/slice_info.config - real two-plate file, Bambu Studio 01.09.05.53 - undated
S9 github.com/prusa3d/libbgcode src/LibBGCode/convert/convert.cpp; PrusaSlicer 2.9.6 GCode.cpp - source - undated here
S10 github.com/smallhours-tools/print-cost-calculator/tree/main/test-corpus/slicer-matrix - real slicer outputs with manifest; PR 64 - 2026-10-10
S11 github.com/emanuelmoniz/3d-maker-suite packages/3mf/fixtures/job-headers - real headers, SOURCE.md - sliced 2026-11-14
S12 github.com/bambulab/BambuStudio/issues/8524 - real header - 2025-10-23
S13 github.com/Arksine/moonraker/issues/955 - real QIDIStudio header - 2025-02-07
S14 github.com/Helio-Additive/slicer-cli/issues/86 - [cm^3] report - 2026-12-09
S15 github.com/prusa3d/prusa-connect internal/printfile/printfile_test.go - bgcode output values - undated
S16 github.com/sargonas/filabridge prusalink.go, bambu_test.go - bgcode and Bambu comments/fixtures - undated
S17 github.com/xiao-villamor/PrintStash/pull/281, /issues/445, /issues/453 - tool reports - 2026-09-28 to 2026-10-14
S18 community.prusa3d.com, thread "prusa 3d printing price calculator does not calc bgcode files" - forum - April 2024
S19 forum.bambulab.com/t/export-plate-sliced-file-3mf/110095 - forum - November 2024
S20 github.com/maziggy/bambuddy/issues/3764 - first-filament-only report - 2026-11-27
S21 github.com/catduckgnaf/print-handy/issues/444; github.com/onix312/ai/pull/39; github.com/bambulab/BambuStudio/issues/12651 - tool and slicer reports - 2026-08-21 to 2026-10-27
