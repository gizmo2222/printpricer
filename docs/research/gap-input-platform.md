# gap-input-platform: input, offline and storage behaviour
Claude Sonnet 5.6, 2026-12-23. About 40 pages and API results opened, about 15 searches, plus local browser tests (Google Chrome 158.0.8127.108 headless; the bundled Chromium was absent).

## Findings
- F1 (single: own test) In English-UI Chrome, typing or pasting `1,5` leaves `15` in 38 of 38 number fields bulk-tested; `0,25` becomes `025`. No warning, no `aria-invalid`. [S1]
- F2 (single: own test) `12,5` g at `22,50`/kg reads as 125 and 2250: price $281.25 instead of $0.28. Packaging `1,5`: $17.00 instead of $3.50. Settings `0,35` per kWh is saved as `035` with "Settings committed". [S1]
- F3 (single: own test) German or French browser UI reads `1,5` correctly, but `1.234,5` becomes `1.2345` there and in English. A German context locale with English UI behaves as English: page `lang="en"` and locale do not help. [S1]
- F4 (pattern) Parsing differs by browser and OS: an older four-browser test, Firefox following element `lang` (bug 1622221, inferred), and Safari/WebKit accepting both separators but no grouping. [S2 S3 S4]
- F5 (some) Safari 26.2+ with German or French: the typed comma shows as a period (Apple engineer reproduced). [S5]
- F6 (pattern) The standard fix is `type="text" inputmode="decimal"` plus own parsing: GOV.UK dropped `type=number`; Spoolman did the same after `1,75` came out blank or 100x too large. [S7 S8]
- F7 (pattern) Safari deletes script-writable storage, localStorage included, after seven days of Safari use without interaction on the site. Home Screen web apps count separately. [S9 S10]
- F8 (pattern) `persist()`: Firefox asks the user; Chrome and Safari decide silently (engagement, install/bookmark, notifications; Safari cites Home Screen). Manual clearing still deletes. Chrome says automatic clearing is very rare. [S10 S11 S12]
- F9 (some) First-person local loss is real but rare in what was searched: 3 accounts (Excalidraw, a task timer, Wordle stats). HN queries returned mostly nothing. [S13]
- F10 (single) A local-first inventory app filed that eviction boots as a silent empty install, with nothing to say data existed. [S14]
- F11 (some) Offline demand from sellers or print-cost users: none found. 40 App Store reviews of 11 calculator apps: 0 mention offline, 0 lost data, 0 comma. Demand seen is from general hobby tools (Excalidraw, 6 "offline" issues, several about collaboration). [S15 S16]
- F12 (single) Spoolman added PWA support, and two December 2026 PRs fix iOS safe areas, so some people run it installed. [S16]
- F13 (some) Sample data: a named pattern (NN/g's Loggly example) but no measured result found. NN/g says tutorials do not improve task performance. [S17 S18]
- F14 (single: own test) A keyboard-only user cannot choose a file: `.dropsheet input { display:none }` (css/styles.css:637), and the label has no tabindex. Tab never reaches it. [S1]
- F15 (single: own test) Spool and printer forms: fields have no accessible name. Opening a form leaves focus on the "+ New" button and Escape does not close it; deleting an archive entry drops focus to BODY. [S1]
- F16 (single: own test) The total (`#bd-total`) is not announced; text inputs lose the outline, only a 1px border colour changes; keys 1-6 switch tabs with no off switch (WCAG 2.1.4). [S1]
- F17 (some) No published figure found on makers using these tools on a phone. Apps exist on iPhone, which shows supply, not use. [S15 S19]

## Candidates
- C1 Accept comma and dot in every number field (F1-F6): **missing**. Strongest.
  - Smallest version: the 40 inputs (23 static plus dynamic ones) become `type="text" inputmode="decimal"`; one `parseDecimal` in `js/utils.js` behind `num()` (utils.js:3-6). One comma or one dot = decimal; both present = the last one is the decimal; anything else is flagged with `aria-invalid` and a message, not guessed. Replace native min/step checks. `1.234` stays 1.234, so show the parsed value or a note.
  - New stored field: no. No rules change. Values already saved wrong (`035`) are not repaired.
- C2 Keyboard drop zone (F14): **missing**. Visually hide the input instead of `display:none`, show focus on the label.
- C3 Name the spool/printer fields, move focus in, Escape closes, restore focus after delete (F15): **partly** (modals already do this).
- C4 Visible input focus, polite live region for the total, way to turn off 1-6 (F16): **partly** (tabs, modals and toast work).
- C5 Ask `navigator.storage.persist()` after the first save (F7, F8): **missing**. Cheap; not a guarantee. Firefox shows a prompt, so ask on a click. No stored field.
- C6 Backup reminder and "no backup yet / data may be erased in Safari" line (F7, F9, F10): **partly** (export/restore exists, js/storage.js:185-233; no reminder found). Last-backup time can live in localStorage only, so no rules change.
- C7 Manifest (Add to Home Screen) as the Safari mitigation (F7, F12): **missing**.
- C8 Offline service worker (F11): **missing**; low demand.
- C9 "Try an example" button (F13): **missing** (no match in js or index.html); evidence weak.

Not to build, on this evidence: a full offline/PWA caching layer first (no seller asked; it adds a stale-version risk next to the `?v=` scheme); a guided tutorial (F13); a phone-specific redesign justified by usage numbers (none exist); locale guessing from page `lang` (F3, F4).

## Detail
### Fix order (with sizes)
1. C1 comma/grouping parsing. M (40 inputs, one parser, tests).
2. C2 drop zone. S.
3. C3 form names and focus. S to M.
4. C4 focus style, live total, shortcut switch. S.
5. C5 persist() plus C6 backup reminder and Safari note. S.
6. C7 manifest. S. Then C9 sample file, S. C8 last, M, only if asked.

### Number-field test
Fields: print-target-price, time-h, time-m, quantity, filament grams and $/kg, addon-labor/packaging/shipping, BOM qty and unit cost, sf-cost, sf-spool-grams, sf-remaining, pf-watts/rate/gph/dep-price/dep-life/dep-repairs/dep-yearly/swap/maint/maint-last, s-filament-cost, s-kwh, s-labor-rate, s-failure, s-margin, s-overhead, s-overhead-hours, s-rush, s-vat, s-est-density, s-est-fill, s-mp-listing, s-mp-txn, s-mp-pay-pct, s-mp-pay-flat, s-quote-valid (40; 38 bulk-tested, two filament fields through the UI).
Variants: `--lang=en-US`, `de-DE`, `fr-FR`, and de-DE context locale only. Firefox and Safari not tested (not installed). `1.234,5` g priced $0.03 in all three locales (meant about $27.78). Output stays `$` with a dot.
The older test [S2] found Chrome on Linux/Windows accepting only a period, with Chrome 45; today's result for comma-locale UI differs, so trust S1.

### Keyboard test steps
1. Load, press Tab repeatedly: pill, tabs, help, onboarding, printer picker; the drop zone is skipped.
2. Spools > + New spool: seven `sf-*` fields have no label link; printer form `pf-*` likewise.
3. Open a form with Enter: focus stays on the button; Escape leaves it open.
4. History: Enter on Delete, confirm: focus on BODY; next Tab lands on the stamp toast's Undo.
5. Change grams: nothing announces the new total.
Also: press 5 with a button focused: jumps to Defaults. No `<main>` or skip link; `#print-details-toggle` lacks `aria-expanded`.
Working: tab arrows, focus trap/return in picker and modals, toast is polite with Alt+Z, no click-only controls found.

### Data-loss quotes
- "Suddenly, this morning, I found that all my diagrams were lost." 2025-01-02 https://github.com/excalidraw/excalidraw/issues/8968 (cause not established)
- "Lost all my app data!" (issue title) https://github.com/trivuz/simple-task-timer/issues/372
- "I lost my Wordle stats over a vacation this way" 2024-01-09 https://news.ycombinator.com/item?id=38927206

## Not reached
- Reddit (refused from here): maker phone use and loss accounts.
- Firefox and Safari live tests; WebKit bug 309725 (possibly related to F5), not opened; Chromium tracker on number-input locale.
- Clearing-browsing-data dialog wording per browser.
- Any published A/B result on sample data; any phone-share figure.

## Sources
- S1 local page served on 127.0.0.1:8123, Chrome 158 headless - own tests - 2026-12-23
- S2 https://www.ctrl.blog/entry/html5-input-number-localization.html - four-browser test - undated (Chrome 45 era) - 2026-12-23
- S3 https://bugzilla.mozilla.org/show_bug.cgi?id=1622221 - Firefox 74/75 separator regression - 2020 - 2026-12-23
- S4 https://bugs.webkit.org/show_bug.cgi?id=109160 - WebKit separator rule - 2013-02-07 - 2026-12-23
- S5 https://developer.apple.com/forums/thread/818268 - Safari 26.2 German comma - 2026-03 - 2026-12-23
- S7 https://technology.blog.gov.uk/2020/02/24/why-the-gov-uk-design-system-team-changed-the-input-type-for-numbers/ - 2020-02-24 - 2026-12-23
- S8 https://github.com/Donkie/Spoolman/issues/1046 and /948, /554 - fix notes - 2026-08, 2026-06, 2024-12 - 2026-12-23
- S9 https://webkit.org/blog/10218/full-third-party-cookie-blocking-and-more/ - 7-day cap - 2020-03 - 2026-12-23
- S10 https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria - undated - 2026-12-23
- S11 https://web.dev/articles/persistent-storage - undated - 2026-12-23
- S12 https://webkit.org/blog/14403/updates-to-storage-policy/ - Safari 17 policy - 2023 - 2026-12-23
- S13 the three links under Data-loss quotes; hn.algolia.com and api.github.com searches - 2026-12-23
- S14 https://github.com/BootBlock/Gubbins/issues/505 - 2026-07-25 - 2026-12-23
- S15 itunes.apple.com customer-review RSS, 11 app ids, 6 countries - 2026-12-23
- S16 api.github.com issue searches on Donkie/Spoolman and excalidraw/excalidraw - 2026-12-23
- S17 https://www.nngroup.com/articles/empty-state-interface-design/ - 2021-09-19 - 2026-12-23
- S18 https://www.nngroup.com/articles/onboarding-tutorials/ - 2023-02-12 - 2026-12-23
- S19 search results listing iPhone calculator apps (apps.apple.com), pages not opened - 2026-12-23
