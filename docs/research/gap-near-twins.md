# gap-near-twins: the closest free and cheap rivals

Model claude-sonnet-5-6 · 2026-12-23 · about 55 pages, files and API answers opened · about 17 searches (web, HN, GitHub).
"Not seen" means not found in the pages, READMEs or script strings read. No rival was run.

## Findings

Users
- F1 (pattern) Independent feedback is very thin. The only first-person voices found about any of these tools: 5 other people in BenchTare's forum thread, 3 GitHub users on 3DCoster (4 issues), 2 App Store reviews of SpoolPilot. print-price-bench, printcalc, printmetric, printpaca and bare-box have 0 user-filed issues. S1 S2 S3 S4
- F2 (some) BenchTare thread: asks for an offline or desktop version (1 person, repeatedly) and control of one's own data (2 people); one raised a legal notice, one doubted the offline claim. S1
- F3 (single each) 3DCoster users: filament dropdown empty and currency not changing (1), machine wear charged once per job instead of per copy (1), tooltip cut off (1). SpoolPilot reviewers, both 5 stars: inventory, print-next forecast, scanning the slicer screen. S2 S3

(a) At least two have it, this app does not
- F4 (pattern) All plates of a multi-plate file summed, or a plate choice: print-price-bench, printcalc, BenchTare, bare-box; 3D Print Calc has a picker. Here only the heaviest plate is read, with no notice (parser.js:241-253). S4 S5 S6 S7 S9
- F5 (pattern) Binary .bgcode: printcalc, bare-box, BenchTare. Not accepted here (index.html:107). S6 S7 S9
- F6 (pattern) One quote covering several different items or parts: 3D Print Calc ($19), printpaca, SlicerCost, MiniWebtool, BenchTare (whole build). Here the customer quote has one goods line (share.js:161). S5 S8 S9 S11 S12
- F7 (some) Minimum order price: printmetric, Plateprice. Not found here. Labour and shipping already count once per order (calc.js:80-82), so a setup charge is partly covered. S10 S13
- F8 (some) Parts per plate as an input: print-price-bench, 3D Print Calc. Not here. S4 S5
- F9 (some) Recording actual grams and time against the estimate: BenchTare (saved), 3D Print Calc (not saved). Not here. S5 S9
- F10 (pattern) Installable or offline: print-price-bench, bare-box, printpaca; 3DCoster ships desktop builds. No manifest or service worker found here. S4 S7 S8 S14
- F11 (pattern) A language besides English: BenchTare (de), SlicerCost (de), 3D Print Calc (zh), SpoolPilot (de, es), MiniWebtool (16). Here lang="en" only (index.html:2). S3 S5 S9 S11 S12

(b) Seen in none of the others
- F12 (some) Sharing spools, catalog and quotes with a group by join code, with no server to run. FilaMeter has device sync for spools only; printpaca needs a self-hosted server. Also not seen elsewhere: a quote as a link with no server storage, spool run-out forecast, printer maintenance reminders, warnings cross-checking the slicer's figures. S8 S15

(d) Edge
- F13 (pattern) Free + no account + in the browser + reads the sliced file is no edge: at least 6 do all four (print-price-bench, 3D Print Calc, BenchTare, 3DCoster, bare-box, SlicerCost). S4 S5 S7 S9 S11 S14
- F14 (some) A narrow edge remains: spool inventory with deduction, fee presets, quote archive with status, product catalog and group sync together. 3DCoster and BenchTare come closest and lack group sync (not seen). The weakest point against them is file reading (F4, F5). S9 S14

(e) Strongest rival
- F15 (single, judgement) 3DCoster: free, MIT, no account, local data, reads G-code and 3MF, stock that deducts per job, Etsy and other fees, customers, PDF quotes, sales reports, CSV and backup, desktop builds, and 3 outside users filing bugs. Weak side: last release 2026-07-03, last push 2026-10-22. S2 S14
- F16 (single, judgement) BenchTare is the one to watch: newer, reads bgcode and several plates, spool reservations, actuals, German; maker replies to users. No marketplace presets seen. S1 S9

## Candidates

- Read every plate of a multi-plate 3MF (F4): partly (parser.js reads one). Strongest; smallest version below.
- .bgcode import (F5): missing. Header metadata only; unsupported compression should say "export text G-code".
- Several items on one quote (F6): missing. Likely needs new archive fields, so firestore.rules first.
- Minimum order price (F7): missing. New settings field, so firestore.rules first.
- Parts per plate (F8): missing. Stored on a product or archive entry it needs a rules change.
- Actual grams and time on a finished quote (F9): missing. New archive fields, rules first.
- Offline install (F10, F2): missing. Small (manifest and service worker, both added to deploy.yml's list); weak demand.
- German or another language (F11): missing. No user ask seen; not now.
- Buyer-offer check (bare-box, 3D Quote Lab, 3D Print Calc): partly (brief lists target price). Not examined further.
- Not to do: a native or desktop build on one person's ask (F2).
- Not to do: camera scanning or reading real Etsy/eBay ledgers (SpoolPilot); needs accounts and a server.
- Not to do: customer upload and quote-request page (Plateprice), invoices and payment register (printpaca); matches the earlier do-not-build list.

Strongest candidate, smallest version: when a sliced 3MF holds more than one non-empty plate, add up hours and grams per filament across all plates and show "N plates added", with a choice to take one plate instead. This fills existing filament and time fields: no new stored field, no rules change. Check the parsed-file warnings (parser.js:160-183) against summed totals; the "over 500 hours" and "over 10 kg" limits could fire on large sets.

## Detail

### Matrix 1 (y = seen, - = not seen, ? = not checked)

| Feature | This app | 3DCoster | BenchTare | print-price-bench | 3D Print Calc | bare-box | printpaca |
|---|---|---|---|---|---|---|---|
| Price | free | free | free beta | free | free; $19 once | free | free, self-host |
| Account | optional | none | none | none | none | none | admin password |
| Data | browser + Firebase | browser / desktop | browser | browser | browser | browser | own server |
| G-code / sliced 3MF | y / y | y / y | y / y | y / y | y / y | y / y | y / weight only |
| bgcode | - | - | y | - | - | y | - |
| Several plates | heaviest only | ? | y | y | pick one | y (batch) | - |
| Spools | inventory | stock, deducts | stock, reserve | - | - | weigh check | via Spoolman |
| Marketplace fees | presets | presets | fee % | presets | own rates | presets | schedules |
| Customer quote | print, link | PDF | PDF | y | PDF | copy, PDF | print, email, invoice |
| Order tracking | Draft..Paid | jobs, declined | run status | saved jobs | history ($19) | - | history, payments |
| Sync | group | - | - | - (file move) | - | - | one server |
| Export | CSV, JSON | CSV, JSON | Excel, JSON, PDF | JSON | PDF | CSV (schedule) | JSON |
| Languages | en | en | en, de | en | en, zh | en | ? |
| Last update | 2026-12 | 2026-10-22 | 2026-10-12 page | 2026-12-07 | 2026-12-21 post | 2026-12-17 | 2026-12-17 |

### Matrix 2

| Tool | Price, account, data | Reads files | Spools / fees / quote | Orders, sync, export | Language, updated |
|---|---|---|---|---|---|
| SlicerCost | free, none, browser | gcode, 3MF | - / Etsy / PDF, multi-part | xlsx; no orders or sync seen | en, de; ? |
| printmetric | free MIT, none, localStorage | gcode, 3MF | - / - / PDF | profiles only | en; 2026-11-09 |
| printcalc | free, none, CLI + web demo | gcode, bgcode, 3MF, SL1 | - / - / - | job files | en; 2026-12-04 |
| Plateprice | 20 requests per 30 days free, $12/mo; server keeps sent files 60 days | STL, 3MF model, no gcode | - / - / request page | webhooks | en; 2026-12-07 post |
| SpoolPilot (iOS) | 10 synced orders + 3 scans free; $4.99; Pro $17.99/mo | camera scan of slicer screen | y / real Etsy, eBay / ? | orders, print-next | en, de, es; 2026-12-16 |
| 3D PrintForce | free calculator saves nothing; $12.50/mo billed yearly; $32.50 tier | sliced 3MF | filament colours / y / ? | Etsy orders (paid) | en; ? |
| FilaMeter | free open source, none, browser | - | inventory only | optional device sync, export | en; 2026-06-23 push |
| MiniWebtool | free with watermark, paid Pro | gcode, 3MF | - / fee % / PDF | - | 16 languages; 2026-12-23 |
| 3D Quote Lab | free, none, browser | - | - / - / copy, print | reverse quote, batch | en; 2026-12-17 post |
| SpoolQuote | free, affiliate-funded | - seen | 17 separate calculators | - | en; 2026-12-09 |
| KraftyQuote | free to try; plans seen at $150 and $490 a year | - seen | stock / 30 channels / y | hosted | en; ? |

### Tallies and notes
- GitHub stars: FilaMeter 28, 3DCoster 4, printpaca 2, printcalc 1, printmetric 1, bare-box 1, print-price-bench 0. Three of these repos were created between 2026-10 and 2026-12-16 (printcalc, print-price-bench, bare-box).
- BenchTare maker, 2026-09-24: "BenchTare remains free, with no account needed." (S1). The same post lists bgcode, multicolour, profiles, backups, Excel.
- 3DCoster 1.8.0 (2026-06-25) added stock that deducts when a job is logged.
- SpoolPilot: 3 App Store ratings, average 5. Sales and shop counts are the vendor's own.
- 3D Print Calc, Plateprice and the makeyourprice maker posted in one Bambu thread; none drew a reaction to the tool. 3D Quote Lab's post has no replies.
- HN search: no hits for BenchTare, 3DCoster, PrintMetric, SpoolPilot, SlicerCost, 3D PrintForce, printpaca. FilaMeter's Show HN (2026-01-26) has 1 point, no comments.
- Two web searches for reviews found no hands-on user review of 3DCoster, SpoolPilot or BenchTare.

## Not reached
- makeyourprice (.app did not resolve; .com refused in round one): everything about it.
- Reddit: refused, not tried.
- Paid or signed-in tiers of 3D Print Calc, PrintForce, Plateprice, SpoolPilot, KraftyQuote: actual behaviour.
- 3DCoster: whether several plates are summed; its features page was not read as rendered text.
- Product Hunt reviews and further near twins (LayerMath, PolyQuote, spoolmargin, PrintMargin, PrintProfit): not examined.

## Sources
- S1 https://forum.bambulab.com/t/259805 - BenchTare thread - 2026-09-15 to 09-24 - 2026-12-23
- S2 https://github.com/Waarangel/3dcoster/issues - 4 user issues - 2026-05-25 to 10-16 - 2026-12-23
- S3 https://apps.apple.com/us/app/id6796133961 (and iTunes lookup and review feed) - SpoolPilot - 2026-12-16 - 2026-12-23
- S4 https://jarvisakf.github.io/print-price-bench/ and https://github.com/JarvisAKF/print-price-bench - 2026-12-07 - 2026-12-23
- S5 https://3dprintcalc.app/ - 2026-12 - 2026-12-23
- S6 https://github.com/Gunderson3d/printcalc - 2026-12-04 - 2026-12-23
- S7 https://barebox.app/ , /tools/pricing and https://github.com/fatgeek/bare-box - 2026-12-17 - 2026-12-23
- S8 https://github.com/SkilledAlpaca/printpaca - 2026-12-17 - 2026-12-23
- S9 https://benchtare.com/ (page and script strings) - 2026-10-12 - 2026-12-23
- S10 https://theo79.github.io/printmetric/ and https://github.com/theo79/printmetric - 2026-11-09 - 2026-12-23
- S11 https://slicercost.com/ - undated - 2026-12-23
- S12 https://miniwebtool.com/3d-print-cost-calculator/ - 2026-12-23 - 2026-12-23
- S13 https://plateprice.app/ and https://forum.bambulab.com/t/256018 - 2026-12-07 - 2026-12-23
- S14 https://github.com/Waarangel/3dcoster (README, releases) and https://www.3dcoster.com/app (script strings) - 2026-10-22 - 2026-12-23
- S15 https://filameter.com/ , its README and https://news.ycombinator.com/item?id=46770410 - 2026-01-26 - 2026-12-23
- S16 https://spoolpilot.app/ , https://3dprintforce.com/ , https://3dquotelab.com/ , https://spoolquote.com/ , https://kraftyquote.com/ - vendor pages - 2026-12 - 2026-12-23
