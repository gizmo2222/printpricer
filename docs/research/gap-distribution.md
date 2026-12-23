# gap-distribution: how a small free maker tool gets found, and money (brief question 6)
Model: Sonnet 5.6. Date: 2026-12-23. About 35 pages opened, about 20 searches plus 30 search-suggestion queries.
Reddit was not used (refuses every route). No browser was driven. Web search is US-only and is not Google's ranking.

## Findings
- F1 pattern: this app's page gives a search engine almost nothing to match. The title is "Print Pricer · DWG-001" (printpricer/index.html:7). There is no meta description, canonical, Open Graph, JSON-LD or favicon link in the head. [S1]
- F2 pattern: the pages that show up for the main terms have a title naming "3D print(ing) cost/price calculator" or "what to charge", about 1,100-2,800 words of static text, social tags, and mostly a FAQ; several add a worked example. [S5-S14]
- F3 single: the parent site links /printpricer/ from /projects/, but its sitemap.xml lists only /, /about/, /projects/, /contact/, /privacy/, /terms/. [S3 S4]
- F4 pattern: people type "calculator" plus a modifier (free, app, spreadsheet/Excel, Bambu, from STL, Etsy, a country), and "how much to charge for 3d print" (per hour, for 1/3/5/10 hours, keychain, earrings). [S2]
- F5 some: file-based wording is rare in suggestions: "gcode cost calculator" and "3mf cost calculator" gave 2 completions each, against 25 for "3d print cost calculator". The drop-a-file feature is a reason to stay, not the search term. [S2]
- F6 some: demand is visible in German, Spanish and French completions. [S2]
- F7 pattern: a launch post brings almost nothing. The one pricing-calculator Show HN found got 1 point; about 12 "no signup calculator" Show HNs got mostly 1-3 points; Product Hunt calculator pages found showed 2-6 followers (snippets only). [S15 S16]
- F8 some: forum promotion gets little but is tolerated. In one Bambu thread 4 tools were posted: at most 1 like and 3 link clicks each, none visibly removed. A separate Bambu post of a sliced-.3mf tool had 92 views, 5 posts, 6 likes. [S17 S18]
- F9 some: in that second thread two people would not or could not run the downloadable program (install block, company policy). A browser app avoids this. [S17]
- F10 some: organic search is slow for new calculator sites: one maker reports 4,140 impressions and 3 clicks in 3 months; another reports that narrow single-question pages did better than elaborate tools (no counts). [S25 S26]
- F11 pattern: the field is new and crowded. Small GitHub calculators have 0-53 stars; a browser-local 3mf/gcode calculator with client quote PDF was announced 2026-12-15; several rankers are recent static sites. [S12 S19 S20]
- F12 some: directories are a weak route. AlternativeTo says it declines simple single-purpose online tools; awesome-3d-printing requires 4 months of age plus 100 stars or independent coverage. [S21 S22]
- F13 some: communities allow your own tool with context and disclosure, not bare links or spam (3DWithUs also bans affiliate links; Prusa bans spam). [S23 S24]
- F14 some: donations are small. A much larger free tool (a pixel-art site) raised about $532 on Ko-fi in a two-week appeal, about $1,500 in all, and called that 10% of its goal. No numbers for any print calculator were found. [S27]
- F15 pattern: several ranking calculator pages carry ads or affiliate marks. No user comment for or against affiliate links in calculators was found. [S8-S13]
- F16 single: a static page can count visits without cookies or stored identifiers (GoatCounter, free for reasonable use). Its script sends path plus query, not the URL fragment, so `#quote=` share data would stay private. [S28 S29 S30]
- F17 some: Google stopped showing FAQ rich results on 2026-05-07, and the app rich result needs a rating or review. Schema markup would not buy a richer listing here. [S31 S32]

## Candidates
Build in the repo, strongest evidence first:
1. Search-worded title, meta description, canonical and Open Graph text tags: missing (F1 F2 F4). Strongest.
   Smallest version: in printpricer/index.html change line 7 to something like "Print Pricer: free 3D print cost and price calculator", and add a description, canonical, og:title, og:description and og:url. No new file, no deploy.yml change, no new stored field, no rules change.
2. Static explanatory text with a worked example and answers to "how much to charge per hour / for a 5-hour print": partly (F2 F4 F10). A "Cost Formula" block is static HTML at index.html:721-741, inside a tab; no prose, example or questions. No new stored field. Example rates must be labelled as examples.
3. "Try an example" that fills the estimate with sample numbers: missing (F5 F10); onboarding.js has only jump links to set up printers and spools. Weakest evidence for discovery. No new stored field if the sample is never saved.
4. Social preview image and favicon: missing (F1). New files need entries in .github/workflows/deploy.yml. No search evidence.
5. Separate landing pages (Etsy pricing, Bambu cost): missing (F4 F11). Needs deploy.yml entries. Only after 1 and 2 show traffic.
6. Cookieless visit counter: missing (F16). Nick's decision: it is a third-party script on a privacy-worded app. Server logs are the no-code alternative.

Nick does outside the repo, strongest evidence first:
1. Add https://www.metacrystal.com/printpricer/ to the parent site's sitemap.xml (F3). The /projects/ link already exists.
2. Register the site in Google Search Console and watch the queries (F10; this option was not checked against a source page).
3. Answer pricing threads on Bambu, Prusa or 3DWithUs, saying who made the tool (F8 F13). Expect a handful of clicks.
4. Optional: a donation link, with low expectations (F14).
5. Submit to AlternativeTo (may be declined) or, after 100 stars or outside coverage, to awesome-3d-printing (F12).

Do not build or do:
- FAQ or app schema in the hope of rich results, and never invented ratings (F17).
- Ads or affiliate links now: no traffic to earn from, forum friction, no user evidence either way (F13 F15).
- A Show HN or Product Hunt launch counted on for users (F7).
- A downloadable desktop build for distribution (F9).
- Translations yet: demand is visible (F6) but English discovery is not fixed.

## Detail
### Page anatomy of rankers (title / description / words / JSON-LD)
- Prusa blog: "3D Printing Price Calculator", description, 1392 words, BreadcrumbList, canonical, hreflang.
- Omni: "3D Printing Cost Calculator", no description, 1311, FAQPage + Article.
- miniwebtool: "Free 3D Print Cost Calculator - Price & Quote Any Print", 1765, WebApplication, FAQPage, HowTo, Video; ads.
- calc3dprint: "3D Print Cost Calculator & Quote Generator (Free 2026 Tool)", 2818, FAQPage; 20-hour worked example.
- 3dprintingcostcalculator.com: 1976 words, FAQPage, worked example, affiliate mark.
- printpal Etsy tool: 1259, fee breakdown and FAQ, no JSON-LD.
- print-calc.com: 2413, FAQPage, HowTo, hreflang, ads, blog.
- 3dprintcost.site: 1173, SoftwareApplication, FAQPage, ads.
- creative3dptools: 2717, FAQPage, ads, affiliate, long guide.
- layermath: 1588, SoftwareApplication, FAQPage, HowTo, ads, affiliate, analytics.
- makeroo: keyword title, description, SoftwareApplication (words not counted).
- Meshy's calculator returned 403.
- This app: keyword absent from title; only h1 "Print Pricer" (index.html:46), subtitle line 47, privacy line 105; other headings are UI block names.

### Suggestion completions by intent (hl=en, gl=us)
- Calculator (25-26 completions each for "cost calculator" and "price calculator"): free, free online, app, app free, google sheets, excel, apk, from stl, for selling, filament cost, spreadsheet free; bambu, anycubic; uk, south africa, australia, philippines.
- Pricing advice (24 + 15 + 20 for "how much to charge", "how much should i charge", "how to price"): per hour, print time, keychain, earrings, small print, 1/3/5/10 hour print, printing service, farms, to sell.
- Quote: quote calculator/generator/software/template, uk, nz, canada.
- Slicer: bambu studio cost calculator, orca slicer cost setting/estimate.
- File: stl cost calculator/estimator (7), gcode (2), 3mf (2).
- Business: selling on etsy/ebay/facebook marketplace, profit calculator/margin, is it profitable.
- Inventory: filament inventory tracker/app/spreadsheet, spool tracker.
- Running cost: electricity cost calculator, per hour, per gram, filament per gram/kg.
- Other languages: "3d druck kosten rechner", "calculadora de costos impresion 3d", "calcul cout impression 3d".
- "etsy fee calculator 3d": none.

### Communities
- Bambu forum: no posting rule found (the /faq address redirects to product support).
- 3DWithUs topic 21: own projects allowed if relevant and explained; no bare links, no affiliate links, no AI-generated posts.
- Prusa community guidelines: no spam, no cross-posting.
- Discords (round one): "3D Print Farms" 2.6k, "3DMeltdown" 12.9k; their rules were not read.
- AlternativeTo: free submissions wait in a long queue, paid ones jump it; links are generally nofollow.

### Money and self-reported figures
- One calculator-site author claims 65,000+ monthly sessions and $8,000-10,000 a month from ads across 200+ calculators (2026-02). The same page calls parts of it estimates and projections; treat as unreliable and not comparable.
- Bambu has affiliate and MakerWorld creator programmes; current 2026 rates were not confirmed (search snippets only).
- "Removed as spam": no case found for a print calculator. Absence of evidence only.

### Analytics
- GoatCounter: no cookies; IP and User-Agent are not stored; says a GDPR notice is probably not needed; also a no-script pixel and server-log import. Its script skips localhost.
- A counter must not receive file names or quote data. Keep index.html:105 ("never uploaded") true, and say that visits are counted if a counter is added.

## Not reached
- Reddit (r/3Dprinting rules, maker posts): not attempted by rule.
- indiehackers.com calculator posts (CalcFlow, a no-login tools site): 403. Their snippet numbers are left out.
- producthunt.com calc3dprint launches: 403. makerworld.com community post 1834593: 403. meshy.ai calculator: 403.
- tsetsobg.github.io calculator: the address retried returned "Site not found".
- MakerWorld, Printables and Thingiverse rules for tool promotion: not read.
- Google Search Console help, Cloudflare Web Analytics terms, Discord rules: not read.
- Whether /printpricer/ is indexed by Google today, and its current traffic: cannot be seen from here.
- searchengineland.com on FAQ results: 403 (Google's own page used instead).

## Sources
All opened 2026-12-23. "undated" = no publish date seen.
- S1 https://metacrystal.com/printpricer/ and printpricer/index.html - this app - last modified 2026-12-21
- S2 https://suggestqueries.google.com/complete/search (client=firefox) - completions for 30 seeds - live
- S3 https://metacrystal.com/sitemap.xml - parent sitemap - lastmod 2026-11-25
- S4 https://metacrystal.com/projects/ - parent project list - undated
- S5 https://blog.prusa3d.com/3d-printing-price-calculator_38905/ - calculator - undated
- S6 https://www.omnicalculator.com/other/3d-printing - calculator - undated
- S7 https://www.calc3dprint.com/ - calculator - titled 2026
- S8 https://miniwebtool.com/3d-print-cost-calculator/ - calculator - undated
- S9 https://3dprintingcostcalculator.com/ - calculator - undated
- S10 https://printpal.io/tools/etsy-profit-calculator - calculator - undated
- S11 https://print-calc.com/en and https://3dprintcost.site/ - calculators - undated
- S12 https://creative3dptools.pages.dev/tools/pricing-calculator - calculator - undated
- S13 https://layermath.com/ - seller tool - undated
- S14 https://makeroo.app/p/3d-print-calc - calculator - undated
- S15 https://news.ycombinator.com/item?id=46064652 and hn.algolia.com searches - 2025-11-27 and later
- S16 https://www.producthunt.com/products/3d-print-cost-estimator/launches - search snippet only, not opened
- S17 https://forum.bambulab.com/t/263921 - maker's tool post - 2026-12-06
- S18 https://forum.bambulab.com/t/260689 - pricing thread with tool posts - 2026-11 to 2026-12
- S19 https://3dwithus.com/forum/topic/1879-slicercost-free-browser-local-3mf-gcode-3d-print-cost-calculator-client-quote-pdf-walkthrough-examples/ - 2026-12-15
- S20 GitHub repository search (gh) - stars and creation dates - live
- S21 https://alternativeto.net/faq/ - directory rules - undated
- S22 https://github.com/ad-si/awesome-3d-printing (contributing.md, readme) - list rules - undated
- S23 https://3dwithus.com/forum/topic/21-self-promo-external-links - forum rule - undated
- S24 https://community.prusa3d.com/faq/ - forum guidelines - undated
- S25 https://dev.to/canghun13/i-built-a-free-insurance-calculator-site-to-rank-on-google-heres-what-3-months-of-data-looks-like-2ld - 2026-06-01
- S26 https://dev.to/isfahaanali5/what-i-learned-building-a-free-online-calculator-site-the-hard-way-3k1b - 2026-05-07
- S27 https://lospec.com/articles/lospec-fundraiser-results-and-future-development - 2024-12-14
- S28 https://www.goatcounter.com/ and /help/gdpr - service terms and privacy - undated
- S29 https://www.goatcounter.com/help/sessions - how visits are counted - undated
- S30 https://github.com/arp242/goatcounter/blob/HEAD/public/count.js (lines 89-100) - script source - live
- S31 https://developers.google.com/search/docs/appearance/structured-data/faqpage - deprecation notice - 2026
- S32 https://developers.google.com/search/docs/appearance/structured-data/software-app - requirements - undated
