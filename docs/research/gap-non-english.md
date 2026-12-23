# gap-non-english

claude-sonnet-5-6, 2026-12-23. About 30 pages opened (about 19 forum or Q&A threads, 1 calculator, 3 listings, GitHub issues), about 28 searches.
Languages with opened first-person threads: German, French, Italian, Spanish, Polish. Dutch: listings only. Portuguese: one GitHub issue.
Page text fetched through WebFetch passes through a small model, so those quotes are as it reported them.

## Findings
F1 Per-order setup fee or minimum is charged or advised: IT minimum 15 € on top of 7.5 €/h; DE "Setup: 2 Euro" per order; ES at least 20 €. pattern (3 languages, but 2016-2020). S4 S8 S10
F2 Price bases are mixed: per machine hour (IT 7.5 €, DE 2.50-5 €, ES 7-8 €), per gram (IT 1-2 €/g), per cm³ (IT 0.60 €), or filament cost x a multiplier (FR x3, ES about x10). pattern. S2 S4 S5 S6 S9 S10 S11 S12
F3 All-in hour rates often fold in slicing, material, power and wear. Some separate labour or design: 10 €/h, 30 €/h, 45 €/h, 65 €/h. some. S9 S10 S12
F4 Electricity (about 20-28 ct/kWh assumed) is judged negligible by the people who calculate it. pattern. S3 S4 S12
F5 Failures are priced as a percentage surcharge (5-10%, 10%, scaled by part complexity). No opened thread mentions keeping a failure log. some. S3 S5 S14
F6 Tax status shapes the price: DE §19 threshold and Kleinunternehmer; FR auto-entrepreneur charges of about 25% on turnover; PL ZUS, VAT and income tax. Also DE LUCID packaging register and CE/product liability. pattern. S3 S7 S9 S13
F7 Marketplaces named: Etsy, eBay, Kleinanzeigen (DE), Allegro and InPost shipping (PL), Marktplaats (NL). DE: Etsy fees made selling unprofitable for one seller. some. S7 S12 S16 S17
F8 A spreadsheet is the usual substitute, for both pricing and remaining filament. pattern. S3 S4 S15 S18 S19
F9 Inventory pain: keeping "how much is left on the roll" current, and knowing whether the next print fits (never weighed, judged by eye). pattern. S18 S19 S20
F10 Wishes for tools: a simple self-contained program or Excel template, no slicer/Docker/Pi required; from an Android maker's testers: iOS, F-Droid, in-app update. some. S15 S18
F11 Comma and currency format: a Brazilian seller reports "7,85 R$" (should be "R$ 7,85") and ISO dates on a customer quote in another tool; Spoolman had 3 currency issues. some. No forum thread opened raised it. S21 S22
F12 No opened forum thread asked for a translation of an English tool. National threads mostly name own-language tools or spreadsheets, or Prusa's translated blog calculator. some (absence in a small sample). S12 S14 S15
F13 Localised calculator apps are plentiful: of 104 3D-print/filament apps returned by the store search, 49 list DE, 43 ES, 39 FR, 33 IT, 32 PT, 24 PL, 21 NL; 38 are English-only. single (store metadata, not usage). S23
F14 A free German web calculator has a Kleinunternehmer checkbox (else +19%), Etsy/Kleinanzeigen/eBay/own-shop channels and a 10% failure surcharge; no minimum price. single. S14
F15 Confirm per-order fee or minimum: confirmed (F1). pattern.
F16 Confirm multi-plate priced wrongly: neither; not raised in any opened non-English page.
F17 Confirm failure log wanted but not kept: neither; failures appear only as a percentage (F5).
F18 Confirm filament reserved for accepted orders: neither; people ask only whether enough is left (F9).
F19 Confirm deposits of about half: not found. One ES offer uses cash on delivery, one DE seller is paid only for a good result. single each. S8 S11
F20 Confirm spreadsheet is the main substitute: confirmed (F8). pattern.
F21 Confirm subscriptions draw the most complaints: could not test (App Store reviews refused); no forum complaint about subscriptions seen.

## Candidates
- C1 Per-order setup fee and minimum price on the quote. missing (no such setting in printpricer/; search for minPrice, setupFee, orderFee finds nothing). F1 F15. Strongest.
  Smallest version: two optional Defaults fields, "setup fee per order" and "minimum order price", applied once to the quote total (not per unit, so the 1/5/10/25 table spreads the fee), shown as their own line when they change the price. Needs new settings fields, so firestore.rules changes and deploys first; a local-only first version would need no rules change but would not sync.
- C2 Accept "1,5" in the number fields. partly: the spool CSV import converts commas (printpricer/js/spools.js:111), the form fields are type="number" with no inputmode or comma handling (printpricer/index.html; round one first-use F1-F2). No stored field. F11.
- C3 Money and date in the reader's format on printed and shared quotes. partly: dates use the browser locale (share.js:188), currency symbol is a setting, but fmt() always puts the symbol first with "." decimals (printpricer/js/utils.js:24). Could follow the browser locale with no stored field; an explicit setting would need a rules change. F11.
- C4 Charge on turnover (FR auto-entrepreneur about 25%) as a cost. partly: the custom marketplace percentage fields (index.html:643-652) can hold it, but it then competes with the marketplace preset. Wait for more voices. F6.
- C5 Tax-exempt note on the quote (§19, 293 B). partly, per round one craft-pricing-method: free text exists. F6. No new finding.
- C6 "Will this print fit the spool" answer. partly or exists (spool inventory and forecasts per brief.md; the estimate-time warning was not checked in code here). F9.
- Do not build: full UI translation (no forum demand seen; many localised apps already). F12 F13.
- Do not build: national invoice or tax engines (invoices are already on the do-not-build list) or an electricity price database (users judge the cost small). F4 F6.
- Do not add a deposit feature on the strength of non-English evidence: none found. F19.

## Detail
Weighting: most speakers are hobbyists considering or doing small side sales. Several threads are 3-10 years old; prices are not current market rates.
- DE: "Zum Jahresende muss ich immer auf die Freigrenze für §19 achten." (2023, S7). "Man zahlt nur wenn am Ende was vernünftiges rauskommt." (2018-19, S8 group). Craft-market seller with up to 12 printers: 2.50-3.50 €/h plus filament; lithophane about 75 € with 45 €/h labour (S12). One hobby seller charges 0.15 € per print hour plus material as break-even (S12).
- DE machine hour (2020, S9): own calculation about 33.7 ct/h; another charges 5 €/h all-in, design 65 €/h.
- DE inventory (S18): "immer aktuell zu halten wieviel noch auf der Rolle ist"; several use Excel; one worries Spoolman deducts from the wrong filament.
- DE 2026 thread (S13): asker is building a management app, so maker, not neutral.
- IT (2020, S4): "7.5 euro l'ora (solo per la stampa, pla), minimo fisso 15 euro". Another seller 1 €/g, honest minimum 1.2 €/g with VAT (S5). Older thread complains of price collapse (S6).
- FR (S1-S3): price check against competitors, "price high rather than low", add a modelling fee; new side business prices by feel then adjusts (disputed in thread); about 5 € machine charge for a 24 h print (one person; another says too low).
- PL (about 2021-22, S16): 45 g at 60-90 zł/kg plus 2 h at about 0.80 zł/h; "kosztu eksploatacyjnego nigdy nie liczyłem"; Allegro commission, VAT, income tax, packing, InPost.
- ES (S10 S11): per-gram price list by material, 30 €/h design, 20 € extra colour, 9 € cash-on-delivery; shops about x10 filament, at least 20 €.
- NL (S17): three live Marktplaats service listings opened, none states a price; pricing is by message after a file check.
- F1 tally: 3 opened independent speakers (IT, DE, ES). The ES figure is a forum answer about shops, not a seller's own rule.
- F8 tally: 5 threads (FR, IT, DE x3).

## Not reached
- App Store customer reviews, all non-English storefronts: itunes.apple.com/<cc>/rss/customerreviews returned 403 to curl and WebFetch. No review complaints counted in any of these languages; (b) rests on forums only.
- gathering.tweakers.net 403, circuitsonline.net 418, forbot.pl 403, mediavida 403, usinages.com/threads/gestion-des-bobines.156409 403. Not worked around.
- foro3d.com rate thread 410. Older Marktplaats price listings 410 (search snippets showed 0.04-0.10 €/g, 2-5 € start fee, 5 € minimum: unverified, not counted).
- German YouTube calculator videos (h3x2MZk8QFI, KyH6W1aCOKM, 1TELov_6y9s): titles seen in search only.
- Portuguese and Dutch forum discussion: none opened.

## Sources
S1 https://www.lesimprimantes3d.fr/forum/topic/3330-prix-impression-3d/ - FR forum, charging print time - 2016-05 - 2026-12-23
S2 https://www.lesimprimantes3d.fr/forum/topic/32157-comment-calculer-le-co%C3%BBt-dune-impression/ - FR forum, cost of a print - about 2020 - 2026-12-23
S3 https://www.lesimprimantes3d.fr/forum/topic/51420-entrepreneuriat/ - FR forum, starting a side business - 2023-01 - 2026-12-23
S4 https://www.stampa3d-forum.it/forums/topic/10520-costo-orario-stampata/ - IT forum, hourly rate - 2020 - 2026-12-23
S5 https://www.stampa3d-forum.it/forums/topic/12559-prezzi-adeguati/ - IT forum, fair prices - 2020-11 - 2026-12-23
S6 https://www.stampa3d-forum.it/forums/topic/1069-prezzi-medi-stampa-3d-fdm/ - IT forum, average prices - 2015 on - 2026-12-23
S7 https://www.mikrocontroller.net/topic/556868 - DE forum, selling prints - 2023-07 - 2026-12-23
S8 https://www.mikrocontroller.net/topic/402108 (offer with setup fee, 2016-07) and /topic/462881 (rate per hour, 2018-19) - DE forum - 2026-12-23
S9 https://forum.drucktipps3d.de/forum/thread/5241-kosten-druckerstunde/ - DE forum, machine hour - 2020-01 - 2026-12-23
S10 https://forocoches.com/foro/showthread.php?t=9440101 - ES forum, what shops charge - undated - 2026-12-23
S11 https://www.spainlabs.com/foros/tema-Impresion-de-piezas-3D - ES service offer - undated, old - 2026-12-23
S12 https://forum.drucktipps3d.de/forum/thread/24234-3d-drucke-verkaufen/ - DE forum, selling prints - about 2021-22 - 2026-12-23
S13 https://forum.drucktipps3d.de/forum/thread/48157-was-braucht-man-wirklich-f%C3%BCr-eine-korrekte-kalkulation/ - DE forum, correct costing - 2026 - 2026-12-23
S14 https://printtosell.de/preisrechner - DE free calculator - undated - 2026-12-23
S15 https://forum.drucktipps3d.de/forum/thread/47838-open-source-tool-von-mir-3d-kostenrechner-app-f%C3%BCr-android-realistische-druckkost/ - DE maker post, Android calculator - 2026 - 2026-12-23
S16 https://wykop.pl/wpis/67961399/jaki-moze-byc-orientacyjny-koszt-wydrukowania-taki - PL thread, print cost - about 2021-22 - 2026-12-23
S17 https://www.marktplaats.nl (listings m2467798372, m2424471590, m2430594852) - NL service listings - 2026 - 2026-12-23
S18 https://forum.drucktipps3d.de/forum/thread/30593-software-f%C3%BCr-filamentverwaltung/ - DE forum, filament management - undated - 2026-12-23
S19 https://forum.prusa3d.com/forum/deutsches-forum-allgemeine-diskussion-ankuendigungen-und-veroeffentlichungen/restfilament-berechnen/ - DE forum, remaining filament - 2025-03-26 - 2026-12-23
S20 https://www.stampa3d-forum.it/forums/topic/8100-calcolo-filamento-residuo/ - IT forum, remaining filament - undated - 2026-12-23
S21 https://github.com/Bitrute/print-calculator/issues/4 - pt-BR quote format - 2026-12-10 - 2026-12-23
S22 https://github.com/Donkie/Spoolman/issues/31 , /436 , /611 - currency issues - 2023-07 to 2025-01 - 2026-12-23
S23 https://itunes.apple.com/search (storefronts de, fr, es, it, nl, pl, br, pt, at, mx) - store metadata - 2026-12-23
