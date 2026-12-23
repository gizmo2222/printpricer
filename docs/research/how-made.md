# how-made
Sonnet 5.6, 2026-12-23. About 30 pages, READMEs, issue lists and data endpoints opened; 7 web searches (one failed).

## Findings
- F1 Open-source drop-a-file cost calculators are common: six read parse sliced files in browser or locally; most have 0-2 stars. pattern S1 S2 S3 S4 S5 S6
- F2 Our 3MF import keeps only the heaviest plate; other plates' grams and hours are dropped with no warning (parser.js 219-250). single (code read) S22
- F3 Other tools handle several plates: per-plate rows plus total (printcalc), summed set or picker (print-price-bench), per-part quotes (printpaca), batch totals (bare-box). pattern S2 S4 S5 S6
- F4 slice_info.config holds per-plate index, seconds, grams and per-filament used_g/type/colour; unsliced plates have no figures and must not count as zero. pattern S5 S17 S18
- F5 Bambu Studio's "All Plates" total was reported at about double; per-plate sums were right. single (one thread, several users) S19
- F6 project_settings.config also carries filament cost, density, vendor, profile name and printer model; printcalc auto-fills from them. Arrays are 0-based, plate slot ids 1-based. some S5 S18
- F7 Binary .bgcode is accepted by Prusa's calculator, printcalc and bare-box; print metadata is its own block, possibly Deflate/Heatshrink compressed. We do not read it. pattern S2 S5 S23 S24
- F8 Cost models converge: material, power, wear, failure, setup once per plate/job versus labour per unit, packaging, shipping, fees. pattern S1 S2 S4 S6 S20 S23
- F9 Minimum order price or charge is a recurring extra (printmetric; Bambu forum request). some S1 S20
- F10 Bambu users asked for cost plus selling price inside the slicer (Oct-Dec 2026); several replies say slicer already costs filament, the rest belongs elsewhere. some S20 S21
- F11 Quotes that hide internal rates are done with print CSS, not a PDF library (printmetric; bare-box hides costs too). some S1 S2
- F12 PDF libraries cost 130-320 KB gzipped (jsPDF, pdf-lib, pdfmake). single (measured) S25
- F13 QR generation is now cheap: uqr about 8 KB gz (ESM, MIT), qrcode-generator about 12 KB gz (MIT). single (measured) S25
- F14 Spool-catalogue users want QR/barcode handling: Spoolman QR-as-URL +7, barcode scanning +6; SpoolmanDB EAN +8. some S9 S11
- F15 BarcodeDetector is experimental and not Baseline, so scanning needs a wasm/JS fallback; showing a QR for a phone camera does not. single S26
- F16 Three open, MIT filament databases exist with density, colour and (two of them) GTIN barcodes; none showed a price field, so price stays user-typed. pattern S10 S12 S13
- F17 Open Filament Database is a static JSON API with CORS *, fetchable per brand with no build step; spool sizes carry GTIN, weight, diameter, buy links. single (tested) S12
- F18 localStorage is 5 MiB per origin; Safari deletes script-written data after 7 days of browser use without interaction with the site. single (MDN) S27
- F19 idb-keyval is 1.5 KB gz (Apache-2.0) if photos outgrow localStorage; we already toast when storage is full. single S22 S25
- F20 Swapping JSZip (28 KB gz) for fflate (12 KB gz) saves too little to matter; JSZip is MIT-or-GPL, loaded with SRI. single S22 S25
- F21 Resin costing exists in printcalc (sl1), PolymagicPrice and 3dpcalc; supply exists, demand not measured here. pattern S5 S7 S8
- F22 For matching file profiles to saved spools/printers, printcalc's rule is that a wrong match is worse than none. single S5

## Candidates
- Sum all sliced plates on 3MF import, with a per-plate list to include/exclude (F2 F3 F4) - partly (3MF read; one plate kept).
- Until then, warn "file has N plates, used one" (F2) - partly (warnings exist for cross-checks).
- Per-plate setup time once per plate on multi-plate import (F3 F8) - partly (labour exists).
- Read project_settings.config to suggest price/kg, density, matching spool and printer (F6 F22) - partly (inventory and printers exist).
- Accept .bgcode (F7) - no; not listed in brief.md.
- Minimum order price (F9) - no; not in brief.md, and no match in js or index.html.
- QR spool labels: reopen; library cost is no longer the objection (F13 F14) - no (on do-not-build list).
- Barcode/GTIN lookup when adding a spool, filling name, colour, weight, density (F14-F17) - no; optional on-demand, not a bundled DB.
- Keep "no bundled filament DB" (F16) - exists as a do-not-build call; on-demand lookup is the narrower option.
- Keep print-to-PDF; add no PDF library (F11 F12) - exists.
- navigator.storage.persist() and a backup nudge against eviction (F18) - partly (JSON backup exists).

## Detail
### Repos (stars, licence, last push, as of 2026-12-23)
- theo79/printmetric 1*, MIT, 2026-11: vanilla JS, no deps, bounded chunk reads, G-code and 3MF header, localStorage profiles, single-file release, minimum order floor.
- fatgeek/bare-box 1*, MPL-2.0, 2026-12: static PWA; G-code, BGCODE, 3MF; break-even, buyer-offer check, empty-spool weights, leftover-filament finder, finish-by scheduler, purge comparison.
- noobpeter/gcode-print-estimator 0*, MIT, 2026-12: reads first and last 64 KB; quantity and parts per plate; hobby mode at zero labour.
- JarvisAKF/print-price-bench 0*, no licence (do not copy code), 2026-12: "Slice all" sets priced as one, several .gcode at once, plate picker, STL estimate stated 20-30% off and learns printer flow from sliced imports, PWA.
- Gunderson3d/printcalc 1*, Apache-2.0, 2026-12: Rust core plus web; gcode, bgcode, gcode.3mf, sl1; example with 9 plates.
- SkilledAlpaca/printpaca 2*, AGPL-3.0, 2026-12: self-hosted Docker; up to 20 parts per quote, fees once; shipping charged vs paid; optional Spoolman/Moonraker; invoices and public shop.
- RPHobbyist/PolymagicPrice 5*, AGPL-3.0, 2026-10: .gcode/.3mf/.cxdlpv4, FDM and resin. Issues seen: 3 (offline mode, decimal separator, currency sign).
- jkga/3dpcalc 23*, MIT, 2025-08: price per gram and hour, power from the bill, SLA.
- AndreasReitberger/3D-Print-Cost-Calculator 53*, GPL-3.0, C# Windows, archived; its closed issue #2 asked for multi-file calculation.
- MoneyNitch/3dpcc 0*, MIT, self-hosted, G-code import.
- Parsing approach across them: unzip 3MF, read slicer metadata; read head and tail of G-code. No third-party 3MF parser library was seen in the JS tools whose READMEs were read.

### Filament catalogues
- Spoolman 3217*, MIT. Most-reacted issues: Bambu integration +31, OpenPrintTag +30, auto density +20, multi-user auth +12, photo +11, fuzzy search +11, NFC +9, colour filter +8, price per spool +7, QR URL +7, weight history +7, import/export +6, barcode +6.
- SpoolmanDB 227*, MIT: compiled filaments.json 6.7 MB raw / 193 KB gz, 10,502 entries, 92 makers, CORS *; density, spool weight, colours, temps; no price (request closed).
- Open Filament Database 71*, MIT, version 2026.12.22: 192 brands, 2,324 filaments, 16,674 variants, 26,635 sizes, 94 stores; gtin-index.json has 7,342 codes, 4.6 MB raw / 501 KB gz. Path: /api/v1/brands/{brand}/materials/{M}/filaments/{f}/variants/{v}.json.
- OpenPrintTag database 39*, MIT, YAML: 146 brands, 16,775 materials, 19,382 packages with GTINs.
- Hyiger/filament-db 36*, AGPL-3.0: imports OpenPrintTag, NFC, QR and label printers, locations, drying log.
- The GTIN index is heavy for a phone; a per-brand fetch after the user picks a brand is the light path. Upkeep and CDN/host dependency are the remaining costs.

### Libraries (min size / gzip, bytes; licence)
- Zip: jszip 3.10.1 97,630/28,305 MIT or GPL-3.0; fflate 0.8.4 32,665/12,492 MIT.
- QR: uqr 0.1.3 ESM 27,482/7,824 MIT; qrcode-generator 1.4.4 56,694/11,659 (unminified) MIT.
- Barcode draw: JsBarcode 3.12.3 66,420/11,347 MIT. Barcode scan: barcode-detector 3.2.6 (ZXing wasm) MIT; html5-qrcode 2.3.9 Apache-2.0.
- PDF: jspdf 4.2.1 420,165/132,204; pdf-lib 1.17.1 525,099/206,651 (no release since 2021); pdfmake 0.3.16 896,120/317,812; all MIT.
- IndexedDB: idb-keyval 6.3.0 4,815/1,522 Apache-2.0; idb 8.0.4 3,672/1,451 ISC; dexie 4.4.7 96,272/30,818 Apache-2.0.
- CSV: papaparse 5.7.2 19,025/6,897 MIT (we have our own; no need).
- STL/3MF: our own geometry reader suffices; three.js is large, stl-parser has little use, @jscadui/3mf-export only writes.

### Do-not-build calls (Q5) from this angle
- Multi-plate 3MF: does not hold as "done"; current behaviour under-prices multi-plate projects (F2). Strongest item here.
- QR spool labels: the cost objection is weaker (F13); demand evidence is only from spool-manager users (F14), not pricing users.
- Bundled filament DB: holds; on-demand lookup is possible (F16 F17).
- Resin: nothing here changes the call (F21).
- Material mismatch, Etsy CSV order import: no new evidence from this angle.

### Voices
- Bambu forum, on the price request: "Costs don't set prices. Markets set prices." https://forum.bambulab.com/t/feature-request-integrated-print-cost-selling-price-calculator/260689
- Same thread raised how to price setup time on partial plates and margin-versus-markup confusion. Three replies promoted the writer's own calculator.

## Not reached
- https://makerworld.com/en/community/post/1834593 (403).
- Reddit: search refused the domain; no multi-plate complaints counted from makers there.
- Seen in search results only, not opened: print3dtools.com, SlicerCost (3dwithus.com), fdm-price-calc (PyPI).
- OFD price field: checked one variant and the GTIN index keys, not the schema.
- bgcode metadata key names and Deflate wrapping; needs a sample file.

## Sources
- S1 https://github.com/theo79/printmetric - repo README - pushed 2026-11-09 - 2026-12-23
- S2 https://github.com/fatgeek/bare-box - repo README - pushed 2026-12-17 - 2026-12-23
- S3 https://github.com/noobpeter/gcode-print-estimator - repo README - pushed 2026-12-14 - 2026-12-23
- S4 https://github.com/JarvisAKF/print-price-bench - repo README - pushed 2026-12-07 - 2026-12-23
- S5 https://github.com/Gunderson3d/printcalc - repo, README, docs, 3MF source - pushed 2026-12-04 - 2026-12-23
- S6 https://github.com/SkilledAlpaca/printpaca - repo README - pushed 2026-12-17 - 2026-12-23
- S7 https://github.com/RPHobbyist/PolymagicPrice - repo, issues - pushed 2026-10-11 - 2026-12-23
- S8 https://github.com/jkga/3dpcalc - repo, issues - pushed 2025-08-11 - 2026-12-23
- S9 https://github.com/Donkie/Spoolman - repo, issues by reactions - pushed 2026-12-23 - 2026-12-23
- S10 https://github.com/Donkie/SpoolmanDB - repo and compiled filaments.json - pushed 2026-12-21 - 2026-12-23
- S11 https://github.com/Donkie/SpoolmanDB/issues - issue list (#89, #198) - n/a - 2026-12-23
- S12 https://github.com/OpenFilamentCollective/open-filament-database and https://api.openfilamentdatabase.org/api/v1 - repo and API - 2026-12-22 - 2026-12-23
- S13 https://github.com/OpenPrintTag/openprinttag-database - repo README - pushed 2026-12-07 - 2026-12-23
- S14 https://github.com/Hyiger/filament-db - repo README - n/a - 2026-12-23
- S15 https://github.com/AndreasReitberger/3D-Print-Cost-Calculator - repo, issues - archived - 2026-12-23
- S16 https://github.com/MoneyNitch/3dpcc - repo README - n/a - 2026-12-23
- S17 https://dev.to/joyfunc/whats-actually-inside-a-bambuorca-3mf-24p0 - developer article - n/a - 2026-12-23
- S18 https://printago.io/blog/3mf-file-format - vendor format article - n/a - 2026-12-23
- S19 https://forum.bambulab.com/t/total-filament-not-calculating-correctly/106051 - user thread - 2024-10/11 - 2026-12-23
- S20 https://forum.bambulab.com/t/feature-request-integrated-print-cost-selling-price-calculator/260689 - user thread - 2026-10 to 12 - 2026-12-23
- S21 https://github.com/bambulab/BambuStudio/issues/12827 - open feature request (search listing) - n/a - 2026-12-23
- S22 F:\dev\printpricer\printpricer\js (parser.js, storage.js, state.js) and index.html - our code - n/a - 2026-12-23
- S23 https://blog.prusa3d.com/3d-printing-price-calculator_38905/ - maker's calculator page - undated - 2026-12-23
- S24 https://github.com/prusa3d/libbgcode/blob/main/doc/specifications.md - format spec - n/a - 2026-12-23
- S25 https://registry.npmjs.org and https://cdn.jsdelivr.net - package metadata and measured sizes - n/a - 2026-12-23
- S26 https://developer.mozilla.org/en-US/docs/Web/API/Barcode_Detection_API - docs - n/a - 2026-12-23
- S27 https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria - docs - n/a - 2026-12-23
