# gap-slicer-formats
Claude Sonnet 5.6, 2026-12-23. About 50 tool calls: roughly 30 source files, issue lists and threads opened; about 15 searches.

## Findings
F1. A raw Bambu Studio .gcode gives time but no filament rows: it writes `; total filament weight [g] : a,b` with ":" and parser.js:117-118 needs "=" (the fallback needs no "total"). Run under Node: 0 rows. single (code plus Moonraker), S1 S2 S23
F2. On the same file, length takes only the first of a comma list (parser.js:144-148): 1000 mm read from "1000.00,500.00". single, S23
F3. .bgcode is refused (main.js:61-68, index.html:107). It can be read in plain JS with no library: grams per extruder, filament_type and normal-mode time sit in the printer metadata block, which PrusaSlicer writes uncompressed. No decompression is needed for these. pattern (spec, converter source, slicer source), S3 S4
F4. bgcode metadata keys are the G-code comment names ("filament used [g]", "estimated printing time (normal mode)"), so prefixing "; " and calling parseGcode should work. single, not tested on a real file, S4
F5. Binary G-code is the preset default on MINI/MINI+, MK3.5/3.5S, MK3.9/3.9S, MK4, MK4S, XL and CORE One; not MK3S. single, S5
F6. Users refused: one Prusa forum poster whose price calculator stopped working on .bgcode, and would lose previews by switching back. Round one had one MK4 owner with the same trade-off (may or may not be a different person). some, S6
F7. Other tools are adding bgcode reading: three unrelated repos in Nov-Dec 2026 (a cost calculator, a print-farm platform, a filament manager). pattern, S7
F8. PrusaSlicer 3.0.0-beta1 writes the same statistics comment names, so current patterns still match. Binary vs text is now chosen in the Save dialog. single, S8 S9
F9. OrcaSlicer can write plate_N.statistics.json (seconds, grams; per filament model, support, prime_tower, flush), beside the G-code or inside the 3MF, when "Export statistics with G-code" is on. The app does not read it and does not mistake it for plate_N.json. single, S10 S11
F10. Bambu slice_info.config per plate: index, prediction (s), weight, support_used and others; per filament: id, type, color, used_m, used_g, used_for_object, used_for_support. single, S12
F11. 3MF with several plates: only the heaviest plate is used, with no message (parser.js:242-250). Round one found the same. single, code
F12. Cura files read in part or not at all: "Filament used: 2880mm3" (volumetric) and UltiGCode ";MATERIAL:" give time but no grams; the UltiMaker Griffin header (";PRINT.TIME:", ";EXTRUDER_TRAIN.0.MATERIAL.VOLUME_USED:") gives nothing. single (engine source plus Node run), S13 S23
F13. Cura grams assume 1.75 mm unless the file states a diameter (parser.js:202-204), so a 2.85 mm printer's file would read about 2.65 times low. single, code and arithmetic; how often Cura files state it was not checked
F14. UltiMaker .ufp is a zip holding /3D/model.gcode; the app does not accept the extension. single, S14
F15. Simplify3D (";   Build time: 1 hour 23 minutes", "Plastic weight"/"Material Weight: 9.71 g") reads as 0 h and no rows. single (Moonraker plus Node run), S2 S23
F16. ideaMaker (";Print Time: 12345" seconds, ";Material#1 Used: <mm>") reads as 0 h and no rows: the time regex matches but parseTimeStr returns 0 for a bare number (utils.js:66-77). single, S2 S23
F17. Creality Print, ElegooSlicer and Anycubic Slicer Next are OrcaSlicer forks; Creality's source writes the "[g] =" lines the parser already matches. single for output, S15
F18. FlashPrint G-code carries no time or filament comments; a third-party reader says so. Any figures would be in the .gx binary header. single, S16
F19. Handled correctly in the Node run: comma lists with "=", wipe tower and total lines, "flush filament used" lines, "1d 2h" and "2 days, 3 hours", two-extruder Cura metres, Bambu's "total estimated time". single, S23
F20. No current survey of slicer shares among sellers or makers was found. single, see Not reached

## Candidates
- Read Bambu's ":" weight lines and sum its comma list of lengths (S). F1 F2: build, partly
- Read .bgcode metadata blocks (S-M). F3 F4 F5 F6 F7: build, missing
- Multi-plate 3MF: list the plates, let the user pick one or add them all (M). F10 F11: build, partly
- Cura variants: Griffin header, mm3 lengths, UltiGCode MATERIAL; then accept .ufp (S). F12 F14: build, partly
- 2.85 mm handling for Cura files with no stated diameter (S: warn or ask). F13: offer change, partly
- Simplify3D comment lines (S). F15: build, missing
- ideaMaker comment lines (S). F16: build, missing
- Read Orca statistics.json for a flush/support/tower breakdown. F9: not do yet, missing
- FlashPrint .gx binary header. F18: not do, missing
- Changes for PrusaSlicer 3.0 or for Creality/Elegoo/Anycubic. F8 F17: not do, exists
- Heatshrink or MeatPack decoder for bgcode G-code blocks. F3: not do (the metadata is enough)

Order: (1) Bambu ":" lines, S: the app already claims Bambu support and the fix is one pattern. (2) .bgcode, S-M: default on current Prusa machines. (3) Multi-plate, M: silently wrong price. (4) Cura variants and .ufp, S. (5) Simplify3D, ideaMaker, S each: older or smaller user bases (not measured). 

Strongest new format, smallest version worth building (.bgcode):
- In parser.js (no new file, so no deploy-list change): check magic "GCDE"; walk blocks; take type 3 (printer metadata) and type 4 (print metadata).
- Block size = header (8 bytes, or 12 if compressed) + 2 parameter bytes (6 for thumbnails, type 5) + data + 4 if the file's checksum type is 1.
- Compression 0: decode as text. Compression 1: DecompressionStream("deflate") (zlib-wrapped). Anything else: skip.
- Turn each "key=value" line into "; key = value" and pass the text to parseGcode.
- Add .bgcode to the accept list, the main.js branch (read as bytes) and the README table; test with a hand-built buffer.
- No new stored field, so no firestore.rules change. The same is true of every candidate above except storing a waste breakdown.

## Detail
bgcode layout (S3): file header 10 bytes: "GCDE", version u32, checksum type u16, little-endian. Block header: type u16, compression u16, uncompressed u32, compressed u32 (only if compressed). Types 0 file, 1 G-code, 2 slicer, 3 printer, 4 print metadata, 5 thumbnail. Compression 0 none, 1 deflate, 2/3 heatshrink. Metadata encoding 0 = INI.
PrusaSlicer 2.9.2 settings (S4): printer metadata uncompressed; print and slicer metadata deflate; G-code heatshrink 12/4 with MeatPack; CRC32.
Printer metadata keys (S4): printer_model, filament_type, nozzle_diameter, "filament used [mm]", "filament used [g]", "filament used [cm3]", "filament cost", "total filament used for wipe tower [g]", "estimated printing time (normal mode)". Print metadata adds "total filament used [g]", "total filament cost", silent-mode time.
Explicit `binary_gcode = 1` appears on 4 base presets of 207 printer presets; the named machines inherit it. CORE One L and newer were not checked.

Node run (S23), short samples written by me, not real slicer files. Result as hours / filament rows:
- Bambu ":" lines: 1.168 / none
- Cura volumetric, UltiGCode: 1.5 / none
- Cura Griffin, ideaMaker, Simplify3D v4 and v5 wording: 0 / none
- "[g] = 0.00" with length and cm3 present (no density in profile): 1 / none, length and volume kept
- PrusaSlicer two filaments with tower, flush line, "2 days" wording, two Cura extruders: correct
A "total filament used [g]" line placed before the per-filament list would win over the list; real PrusaSlicer order is list first, so this is not listed as a bug.

Cura source (S13): default flavors write ";TIME:<s>" and ";Filament used: <n>m, <n>m" (or "mm3"); Griffin writes VOLUME_USED in mm3.

First-person voices on .bgcode (S6, 2024-04-05): calculator "no longer does the price math for the filament cost". 3 posts, 2 people, 1 complaining.

## Not reached
- Real sample files from any slicer: none downloaded, so every format result rests on source code, third-party readers and my own samples.
- Slicer share surveys: Printables' 2026 survey page returned 403. A small MakerWorld poll appeared only in a search summary and was not opened, so it is not used.
- How many people complain about .bgcode refusals beyond the two threads; Reddit was not tried.
- Where PrusaSlicer 3.0 writes bgcode metadata; whether 3.0 changed the block layout.
- .gx header offsets (gitlab 403; only search summaries).
- Exact Simplify3D and ideaMaker output from a current version; FlashPrint's and Elegoo's and Anycubic's output from their own source.
- Whether Orca's export_statistics preference is off by default.
- Moonraker shows Cura profiles can write ";Filament weight = [..]"; that line was not tested.

## Sources
S1 https://raw.githubusercontent.com/bambulab/BambuStudio/v02.09.02.65/src/libslic3r/GCode/GCodeProcessor.cpp - Bambu comment writer - 2026-12-08 - 2026-12-23
S2 https://raw.githubusercontent.com/Arksine/moonraker/master/moonraker/components/file_manager/metadata.py - Klipper server's per-slicer readers - undated - 2026-12-23
S3 https://raw.githubusercontent.com/prusa3d/libbgcode/main/doc/specifications.md - bgcode spec (converter source also read) - undated - 2026-12-23
S4 https://github.com/prusa3d/PrusaSlicer/tree/version_2.9.2/src/libslic3r - GCodeProcessor.cpp, Print.cpp, GCode.cpp - 2025 - 2026-12-23
S5 https://github.com/prusa3d/PrusaSlicer/blob/version_2.9.2/resources/profiles/PrusaResearch.ini - printer presets - 2025 - 2026-12-23
S6 https://community.prusa3d.com/forum/english-forum-general-discussion-announcements-and-releases/prusa-3d-printing-price-calculator-does-not-calc-bgcode-files/ - forum thread (round one may hold it too) - 2024-04-05 - 2026-12-23
S7 https://api.github.com/search/issues?q=bgcode+in:title+-org:prusa3d - 3dPrintCostCalculatorSharp#315, Cambridge-Hackspace print-observation-platform#206, Marcel-B fil-o-mat#50 (titles only) - 2026-11/12 - 2026-12-23
S8 https://github.com/prusa3d/PrusaSlicer/releases - 2.9.x and 3.0.0 alpha/beta notes - to 2026-12-16 - 2026-12-23
S9 https://github.com/prusa3d/PrusaSlicer/blob/version_3.0.0-beta1/src/libslic3r/src/libslic3r/GCode/PostProcessor.cpp - statistics writer - 2026-12-16 - 2026-12-23
S10 https://raw.githubusercontent.com/OrcaSlicer/OrcaSlicer/v2.5.4/src/libslic3r/GCode/GCodeStatistics.cpp - JSON writer - 2026-12-14 - 2026-12-23
S11 https://github.com/OrcaSlicer/OrcaSlicer/tree/v2.5.4/src - bbs_3mf.cpp/.hpp, Plater.cpp, Preferences.cpp, PrintConfig.cpp - 2026-12-14 - 2026-12-23
S12 https://github.com/bambulab/BambuStudio/blob/v02.09.02.65/src/libslic3r/Format/bbs_3mf.cpp - slice_info writer - 2026-12-08 - 2026-12-23
S13 https://raw.githubusercontent.com/Ultimaker/CuraEngine/main/src/gcode/GCodeExport.cpp - header writer - undated - 2026-12-23
S14 https://raw.githubusercontent.com/Ultimaker/Cura/main/plugins/UFPWriter/UFPWriter.py - .ufp writer - undated - 2026-12-23
S15 https://github.com/CrealityOfficial/CrealityPrint , https://github.com/ELEGOO-3D/ElegooSlicer , https://github.com/ANYCUBIC-3D/AnycubicSlicerNext - READMEs and Creality's GCodeProcessor.cpp - undated - 2026-12-23
S16 https://github.com/Parallel-7/slicer-meta - third-party reader, FlashPrintParser.ts and GXParser.ts - undated (moved to GitLab) - 2026-12-23
S23 Local Node run of printpricer/js/parser.js on 14 hand-written samples - 2026-12-23
