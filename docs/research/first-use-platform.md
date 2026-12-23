# first-use-platform
Model: Claude Sonnet 5.6. Date: 2026-12-23. About 30 pages/endpoints opened, about 14 searches. Reddit is closed to
the fetch tool, so maker voice comes from app-store reviews, maker forums, HN and GitHub issues.

## Findings
F1 [local test, single] Headless Chromium (en-US): typing "1,5" into `<input type=number>` gives value "15", "0,25" gives "025"
(= 25), with no invalid flag. The app has 23 such fields, so a comma habit can price 10-100x wrong. (T1, T2)
F2 [pattern] Comma decimals and number entry break maker tools: Spoolman fixed it three times ("1,24" became "124"),
one app review could not type ".25". (S1, S2, S3, S4)
F3 [pattern] Safari deletes script-written storage, localStorage included, after 7 days of Safari use without a visit;
Home Screen web apps count their own use and are not expected to lose it. (S5, S6). persist() is best-effort only (S7).
F4 [some] Silent data loss destroys trust: "all my data I had recorded has been erased" (S8). A paid calculator warns
uninstall deletes data, so export (S9). Direct web calculators advertise JSON backup as the answer (S10, S11).
F5 [some] Local tools that need the network or a login get punished: "totally useless without" internet (S12, two reviews);
broken Apple login locks out a payer; a password field that refuses paste. All one app, Spoolstock (S12).
F6 [pattern] Users want to keep and re-use work: free web calculators are faulted for not saving (S13); "Adding presets,
set it and forget it" (S4); paid tiers gate saving, printers and history (S9, S10, S14).
F7 [pattern] "No account, offline, on-device" is now common category copy, not a differentiator by itself
(S9, S10, S11, S15, S16).
F8 [some] Sign-in/paywall friction: login-only first screen deleted on sight (S17, 2021); "As soon as I saw only a paid
subscription I uninstalled" and back to Excel (S12); "Requires a subscription for almost all features" (S4).
F9 [some] Competitors onboard with a sample: 3D PrintForce "Try a sample" loads a sliced 3MF (S14); 3DCoster advertises
guided setup and sample data (S18, claim not seen working); PrintCost README has a walkthrough with sample entries (S19).
F10 [some] Languages are table stakes in apps: PMate 25 (S20), Free42/Calculator HD 38, Spoolman uses Weblate and gets
requests (S21); German reviewers ask for full translation, object to half-translated (S12). Search completions show
German, Spanish, French demand for calculators (S22).
F11 [some] Spreadsheets stay the fallback and break on sharing: dead download links, >24 h print times shown as dates
(S23); "spreadsheet I created is better" than a rigid app that will not delete a default device (S24).
F12 [single] Mobile-at-printer: complaints are about number pad that cannot be dismissed, tiny weight field, text cut off
(S25, S12). Demand for phone scanning of spools exists (S12, S21). No direct review of a web calculator on a phone found.
F13 [some] WCAG 2.2: dragging needs a non-drag alternative (S26); type=number has screen-reader and silent-input
problems, GOV.UK uses text + inputmode (S27). No maker complaint about accessibility found at all.
F14 [code check] Drop zone's file input is `display:none` inside a non-focusable label (css/styles.css:637), so a
keyboard user cannot open a file. Tabs, toast aria-live, photo arrow buttons already fine. (T2)
F15 [code check] No manifest, service worker, storage.persist() or backup reminder; `<html lang="en">`; money is fixed
"symbol + 0.00" with "." decimals; no sample file. (T2)

## Candidates
- Build: accept comma decimals (text + inputmode="decimal", parse "," as ".", reject ambiguous) on every number field;
  first confirm in a real browser. F1 F2 F13. brief: partly (spool CSV import only handles commas).
- Build: protect local data: call navigator.storage.persist(), show "last backup N days ago" nudge, warn Safari/iOS users
  to Add to Home Screen or back up. F3 F4. brief: partly (JSON backup/restore exists).
- Build: make the drop zone keyboard-operable (visually hidden input or tabindex + Enter). F14. brief: no.
- Build: installable PWA with offline cache (manifest + service worker; new files go in deploy.yml). F3 F5. brief: no.
  Also a reason: home-screen app escapes the 7-day wipe.
- Build: "Try a sample print" button that fills a full quote before any setup. F9. brief: partly (onboarding card asks
  for printer and spool first; no sample).
- Build (later, lower): locale number/money formatting (Intl: symbol position, decimal comma on quotes). F1 F10.
  brief: partly (currency symbol, VAT).
- Offer: keep "no account, never gated" and say what is free forever and where data lives; do not lead on "no account"
  alone. F7 F8. brief: exists (no account), partly (positioning).
- Do not (yet): full UI translation; no evidence it blocks this product's users and it is large for one maintainer. F10.
- Do not: require sign-in or network for anything already local; keep it that way. F5 F8. brief: exists.
- Check: save/presets already covered (printers, catalog, spools) - make them visible on first run. F6. brief: exists.

## Detail
Local test (T1): Playwright headless Chromium, navigator.language en-US, two `type=number step=any` inputs, typed with
keyboard. Results a="15", badInput=false; b="025". Not tested: German-locale Chrome (expected to accept comma), Firefox,
Safari, Android/iOS keypads. `utils.num` uses parseFloat on the value, so it would take 15.
Code (T2): index.html 23 `type="number"`, one `inputmode`; grep for manifest/serviceWorker/storage.persist: none;
onboarding.js shows a three-step card (printer, spool, file) until dismissed or printer+spool exist.

App Store review pull (US/GB/CA/AU/DE/FR RSS, newest page): Spoolstock 39, SimplyPrint 14, filament tracker 6, PMate 3,
others 0-2. Themes in Spoolstock's negatives (about 14 of 39 are 1-3 stars): crashes/bugs 4, NFC/scan failing 4,
needs internet 2, database missing filaments 3, subscription/limit 3 (some reviews count twice). One 2025-12 review:
data erased (other app, "3DFilTrack"). Google Play: 12 reviews read for one calculator (S4), 8 for PrintCost (mostly praise).
PrintCost review notes a 36-printer farm using desktop-to-phone live update (S28).
Audience match: reviewers are mostly hobbyists and beginner sellers, US/DE; it carries.

Onboarding/pricing seen: codeensis PrintCost free 1 printer/10 filaments/5 jobs, Pro $3.99/mo or $29.99 lifetime (S9);
printcostcalc.app free 5 materials/2 printers/7 history (S10); 3D PrintForce free saves nothing, $12.50/mo (S14);
3DCoster free, MIT, no account, data in browser, but its app opens to a long empty form with "No printers set up" (S18).
Free spool apps with no login and local data are many on iOS (S22).
Bambu forum pricing thread (S29, 2026-12): a poster argues markets set prices, not costs; several people promote own
free calculators, so the space is crowded; no one asks for language or mobile there.
Prusa calculator: web, gcode upload, pre-filled defaults, currency picker, share/print (S30); one 2021 "not working" post.
HN maker (2025-11) built own because OmniCalculator and Prusa could not save calculations (S13).

Disagreement: vendors claim "offline, private" as a selling point; users only raise it after something breaks (S12, S8).
I trust the latter: treat durability and offline as hygiene, not marketing.

## Not reached
Reddit (search tool refuses reddit.com; wanted r/3Dprinting and r/3Dprintmemes calculator threads).
Trustpilot/G2/Capterra: not tried. Google Play reviews beyond the few embedded in the page.
3DCoster guided setup / sample data: not observed in the app. printtosell.de, 3d-druck-kalkulator.de: not opened.
Real-device test of comma entry and Safari eviction.

## Sources
S1 https://github.com/Donkie/Spoolman/issues/102 - issue - 2023-09 - 2026-12-23
S2 https://github.com/Donkie/Spoolman/issues/554 - issue - 2024-12 - 2026-12-23
S3 https://github.com/Donkie/Spoolman/issues/15 - issue - 2023-06 - 2026-12-23
S4 https://play.google.com/store/apps/details?id=com.threed_print_calculator - reviews - undated - 2026-12-23
S5 https://webkit.org/blog/10218/full-third-party-cookie-blocking-and-more/ - WebKit - 2020 - 2026-12-23
S6 https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria - MDN - 2026-12-23
S7 https://webkit.org/blog/14403/updates-to-storage-policy/ - WebKit - 2023 - 2026-12-23
S8 https://itunes.apple.com/us/rss/customerreviews/page=1/id=6749328248/sortby=mostrecent/json - review - 2025-12 - 2026-12-23
S9 https://codeensis.com/printcost - vendor page - undated - 2026-12-23
S10 https://printcostcalc.app/ - vendor page - undated - 2026-12-23
S11 https://github.com/8bits1beard-io/PrintCost - README (localStorage, JSON export) - 2026-12-23
S12 https://itunes.apple.com/us/rss/customerreviews/page=1/id=6480470069/sortby=mostrecent/json (and /de /fr) - reviews - 2024-2026
S13 https://news.ycombinator.com/item?id=46064652 - maker post - 2025-11 - 2026-12-23
S14 https://3dprintforce.com/3d-printing-calculator - vendor - 2026-12-23
S15 https://apps.apple.com/us/app/-/id6758672926 - listing (search result only, lead) - 2026-12-23
S16 https://www.meltingplot.de/3d-druck-kostenrechner/ - (search result only, lead) - 2026-12-23
S17 https://itunes.apple.com/de/rss/customerreviews/page=1/id=1519749400/sortby=mostrecent/json - review - 2021-12
S18 https://www.3dcoster.com/ and /app and /features - vendor, opened in browser - 2026-12-23
S19 https://github.com/8bits1beard-io/PrintCost - README walkthrough - 2026-12-23
S20 https://apps.apple.com/us/app/3d-print-cost-calculator-pmate/id6743996044 - listing - 2026-12-23
S21 https://github.com/Donkie/Spoolman/issues - #576, #106, #721, #411, #214 titles - 2026-12-23
S22 https://suggestqueries.google.com/complete/search (and itunes.apple.com/search) - completions/listings - 2026-12-23
S23 https://forum.bambulab.com/t/filament-calculator-excel-template-job-calculation/131530 - thread - 2025-01..2026-05
S24 https://itunes.apple.com/us/rss/customerreviews/page=1/id=6757280580/sortby=mostrecent/json - review - 2026-05
S25 https://itunes.apple.com/us/rss/customerreviews/page=1/id=6743485278/sortby=mostrecent/json - review - 2025-12
S26 https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements.html - standard - 2026-12-23
S27 https://technology.blog.gov.uk/2020/02/24/why-the-gov-uk-design-system-team-changed-the-input-type-for-numbers/ - 2020
S28 https://play.google.com/store/apps/details?id=com.codeensis.printcost - reviews - 2026-12-23
S29 https://forum.bambulab.com/t/feature-request-integrated-print-cost-selling-price-calculator/260689 - thread - 2026-10..12
S30 https://blog.prusa3d.com/3d-printing-price-calculator_38905/ - tool page - 2026-12-23
T1 local Playwright test, 2026-12-23. T2 F:\dev\printpricer\printpricer (index.html, css, js), read-only.
