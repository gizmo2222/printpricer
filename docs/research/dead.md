# The dead: shut, abandoned and flopped 3D-print pricing, marketplace and inventory products
Model: claude-sonnet-5-6. Date: 2026-12-23. Pages opened: about 45 (plus GitHub, HN, Wayback and App Store endpoint calls). Searches run: about 24.

## Findings
F1 Calculator-only tools are a flood with no traction: 97 of 106 App Store 3D cost/filament apps have <=5 ratings, none >=50; 81 released 2026. pattern (S29, S30)
F2 Many GitHub calculators are throwaways: 30 of 42 repos have 0 stars, 32 stopped within 30 days of creation (28 are from 2026, so partly age). single (S30)
F3 Small calculator sites vanish or get parked; calcumake.com (Show HN Nov 2025) no longer resolves 13 months later. pattern (S31, S32, S33)
F4 Volunteer tools die when the maintainer runs out of time; volunteers offer but handover fizzles. pattern (S16, S17, S19, S20)
F5 A lapsed domain turns into a redirect to scam or junk pages, still linked from the old project. single (S18); acquired quoting SaaS MakerOS's domain now serves an unrelated personal site (S21, S35)
F6 Platform drift kills unmaintained tools: new OS or Python 3 breaks installs, browser change blanks a web calculator. pattern (S19, S20, S34)
F7 Platform death destroys sellers' catalogs, accounts and income, with little notice. pattern (S6, S7, S8)
F8 Marketplaces and hobbyist-facing features are dropped first when the company narrows to business customers. pattern (S9, S11, S13, S14)
F9 Price rises and a changed pricing algorithm drive seller anger and exit; sellers wanted to preview old vs new cost. pattern (S4, S5, S6, S36)
F10 Shapeways failed on losses and debt after SPAC-era expansion (FY2023 guidance 77% under projection); relaunch did not restore the marketplace. pattern (S1, S3, S24)
F11 When a platform removes its cost tools, users build their own external calculator. single (S12)
F12 Indie-maker SaaS tends to move upmarket: Craftybase prices went $19/$29/$49 (2022) to $24/$39/$79 (2023), renamed Stocksmith 2026 for teams and wholesale. some (S27, S28)
F13 Thingiverse was not closed: sold to MyMiniFactory after years of neglect while Printables and MakerWorld took its users. single (S25)
F14 2025-2026 shutdowns found are mostly industrial hardware and B2B software (Castor, via search only); no small-user pricing service announced a closure. single (S26)
F15 No page opened gave a user's own account of why they stopped using a pricing calculator: Q3 abandonment is unanswered by this angle. single (S29: only 5 of 39 recent app reviews were <=3 stars)

## Candidates
- build: "what changed" view, re-cost saved catalog products at today's material/power/fee settings and show old vs new price and margin. F9. partly (catalog exists; bulk re-cost not confirmed in brief.md)
- change to offer: make JSON backup prominent and nudge it (date of last backup). F7, F8. exists (JSON backup/restore); nudge not listed
- change to offer: say the app keeps working without the cloud and data can leave with you, in the page copy. F4, F7. partly (localStorage, optional sync, "files never uploaded" line)
- change to offer: show a visible version or "last updated" date and a changelog so visitors can tell it is maintained. F1, F4. not listed in brief.md
- change to offer: state in the README how to self-host or keep a copy of the static app, as a bus-factor answer. F4, F5. partly (public static app)
- thing not to do: marketplace, customer upload portal, checkout. F7, F8, F10. exists on last run's do-not-build list
- thing not to do: plan revenue around the calculator itself or a paid tier; supply is crowded and ratings near zero. F1, F2. brief.md already says free, no revenue
- thing not to do: let the domain, Firebase project or deploy secrets lapse; never leave links to a domain you no longer own. F5. not a product feature
- thing not to do: depend on a third-party host platform's API or cost data for core pricing. F6, F11. exists (self-contained)

## Detail
### Positioning and revenue (Q6)
- Inference, not a finding: "free, no account, local-first" answers the failures in F7 to F9 (lost accounts, price rises), but no user was seen asking for it in those words.
- Inference: distribution is the constraint, not features (F1). A calculator that only computes has many near-identical rivals. No revenue angle was found among the dead; donation at most.

### Shapeways
- 2014 petition (S36, created 30 Sep 2014, 182 supporters): "I will have to close my shop down entirely."
- 3 Oct 2018 CEO letter (S4), effective 22 Oct 2018: new algorithm, per-part labour minimum, material, finish and shipping increases; parts of the model "not profitable, sustainable, or competitive". A comment asked for a way to compare old and new cost to adjust markups.
- Jul 2024 reactions, price or shipping complaints: Hackaday about 8 comments (S5), kitmaker about 3-4 posters (S6). Hackaday: "Shapeways charged far too much for their parts." About 7 comments there named alternatives (JLCPCB, PCBWay).
- kitmaker: "Low resolution printers, high prices, and expensive shipping." (S6)
- A seller who had cleared about $15k lost the whole product line: "we're kind of just done for now" (S7, 28 Jul 2024); Dec 2024 the relaunch was B2B only.
- Shapeways email 3 Dec 2024, quoted by a seller: "all marketplace accounts and accompanying data were deleted in the bankruptcy." (S8; 7 posts by 3 users)
- Numbers (S1): stock $83.60 (Jan 2021) to $1.94 (Feb 2024); Q3 2023 revenue $8.4M, net loss $19.4M; Chapter 7 filed 2 Jul 2024; $5M rescue bid rejected.
- Vendor blog (S3): expansion costs outgrew revenue, outsourcing weakened quality. Wikipedia (S24): Manuevo BV took the profitable Dutch arm Aug 2024, bought US IP and Thangs Dec 2024.

### Other marketplaces and quoting
- 3D Hubs: peer-to-peer ended 1 Oct 2018 (S9). A host was closed "in spite of four years of nearly perfect reviews" (S10). Company reasons: professional customers, order values doubled, two models were too complex (S11, company claim). A user wrote "So I created a pricing tool for your prints." (S12, 4 Nov 2018).
- i.materialise shop: active until 31 Oct 2025, no shop after the merge; sellers sent to Etsy/Shopify with manual orders (S13). Sculpteo marketplace ended 4 Nov 2023, under 1% of business, kept "only passively" (S14).
- MakerOS (quoting SaaS): acquired by Shapeways after Q1 2022, services stopped (S21, vendor blog).
- Thingiverse: 2M files, 8M accounts at sale (S25, 12 Feb 2026).

### Open-source and inventory tools
- OctoFarm (S16, S17): last push 19 May 2023, 63 open issues, 358 stars, README still says maintained. Apr 2023 issue: stopping "due to life and lack of disposable time"; 5+ offered to help; Jun 2024 "Seems this project is dead now". S18: Dec 2024 and Apr 2025 reports that octofarm.net redirects to junk.
- SpoolManager issue 333 "Is this dead?" (22 Jun 2023): untouched since Mar 2022, install failures; 3+ forks; official repo later moved to a fork (S19).
- FilamentManager: last push Nov 2021, 78 open issues, 132 stars; top-reacted issue is Python 3 support, 16 reactions, plus 6 on a related one (S20).

### Craftybase
- Launched 2011 for solo Etsy makers, renamed 1 Jul 2026 as users became multi-channel teams; same price and data (S27). Not a death.
- Wayback pricing: 2022 capture $19 Pro, $29 Studio, $49 Indie; 2023 capture $24, $39, $79 with order-line caps (S28). Churn from this not verified.

### Calculators (checked 2026-12-23)
- Live: 3dprintingcostcalculator.com, 3dprintcostcalculator.com, 3dprintpricecalculator.com, 3dcostcalculator.com, printcostcalculator.com (HTTP 200; contents not reviewed).
- Parked or unreachable: 3dprintcalculator.com (parked at Dec 2024 and Jul 2026 captures), 3dprintingcalculator.com (captures to Jan 2026, fetch failed), printpricecalculator.com, 3dpcalc.com (S31, S32). Parked domains were not confirmed to have hosted a calculator.
- Show HN: calcumake.com (27 Nov 2025, 1 point) and zprint.live (Jun 2024) do not resolve from here; filameter.com (Jan 2026) live (S33).
- App Store search us/gb/de, 4 terms: 106 apps; released 81 in 2026, 18 in 2025, 3 in 2024, 4 earlier. Most-rated: 48, 33, 14, 12, 10. Low reviews: 2 crashes, 2 spool limits, 1 broken on iPhone. The search shows only live apps, so dead ones are invisible (S29).

## Not reached
- support.shapeways.com article on why Shapeways went bankrupt: 403.
- shapeways.com/forum old threads (99417, 98232, 98712): now serve the new company's blog post, so 2018-19 seller threads are gone.
- therpf.com/forums/threads/shapeways-price-increase.298413: 403. rmweb.co.uk thread: 403.
- fabbaloo.com Castor shutdown article: 403 (Castor claims rest on search summaries).
- capterra.com Craftybase reviews: 403. all3dp.com calculator list: 403, no Wayback copy.
- community.octoprint.org: bot wall. Reddit: no threads surfaced. Google Play reviews: not tried.

## Sources
S1 https://3dprintingindustry.com/news/shapeways-bankrupt-5m-rescue-bid-rejected-231387/ - news; 2024; 2026-12-23
S3 https://cadmore.com/blog/what-happened-to-shapeways - vendor blog; date not noted; 2026-12-23
S4 https://www.shapeways.com/blog/letter-from-the-ceo-changes-to-shapeways-pricing - company letter and comments; 2018-10-03; 2026-12-23
S5 https://hackaday.com/2024/07/04/shapeways-files-for-bankruptcy/ - article and comments; 2024-07-04; 2026-12-23
S6 https://forums.kitmaker.net/t/shapeways-is-dead/41875 - forum; 2024-07; 2026-12-23
S7 https://www.mcarterbrown.com/forum/custom/custom-projects-custom-questions/3d-printing/562555-shapeways-out-of-business - forum; 2024-07 to 2024-12; 2026-12-23
S8 https://www.starshipmodeler.net/talk/viewtopic.php?t=131106 - forum; 2024-10 to 2024-12; 2026-12-23
S9 https://3dprint.com/224758/3dhubs-killing-off-its-community-3d-printing-company-commits-suicide-for-no-reason/ - news; 2018-09-12; 2026-12-23
S10 https://community.glowforge.com/t/3d-hubs-changes/29394 - forum; 2018; 2026-12-23
S11 https://3dprintingindustry.com/news/interview-brian-garret-3d-hubs-restructures-as-b2b-manufacturing-platform-139689/ - interview; 2018; 2026-12-23
S12 https://www.hubs.com/talk/t/3d-printing-cost-calculator/16617 - forum; 2018-11-04; 2026-12-23
S13 https://onsite.helpjuice.com/en_US/what-will-happen-to-my-imaterialise-shop - help article; 2025; 2026-12-23
S14 https://3dprint.com/304058/basf-to-shut-down-sculpteos-online-3d-printing-marketplace/ - news; 2023; 2026-12-23
S16 https://github.com/NotExpectedYet/OctoFarm - repo; last push 2023-05; 2026-12-23
S17 https://github.com/NotExpectedYet/OctoFarm/issues/1389 - issue; 2023-04-11; 2026-12-23
S18 https://github.com/NotExpectedYet/OctoFarm/issues/1399 and /1401 - issues; 2024-12, 2025-04; 2026-12-23
S19 https://github.com/OllisGit/OctoPrint-SpoolManager/issues/333 - issue; 2023-06-22; 2026-12-23
S20 https://github.com/malnvenshorn/OctoPrint-FilamentManager/issues/226 - repo and issues; 2020-2021; 2026-12-23
S21 https://layers.app/blog/3d-printing-quoting-software-2021/ - vendor blog; updated after 2022; 2026-12-23
S24 https://en.wikipedia.org/wiki/Shapeways - encyclopedia; 2026; 2026-12-23
S25 https://3dprint.com/323741/d-embargo-february-12th-2026-at-1200-est-thingiverse-bought-by-myminifactory/ - news; 2026-02-12; 2026-12-23
S26 https://3dprint.com/338650/3d-printing-in-2026-closures-restructuring-and-second-chances/ - 2026 closures list; 2026; 2026-12-23
S27 https://craftybase.com/blog/craftybase-is-becoming-stocksmith - company post; 2026; 2026-12-23
S28 https://web.archive.org/web/2022/https://craftybase.com/pricing and https://web.archive.org/web/2023/https://craftybase.com/pricing - Wayback captures; 2022, 2023; 2026-12-23
S29 https://itunes.apple.com/search (and customer-review RSS) - App Store data; live; 2026-12-23
S30 https://github.com/search?q=3d+print+cost+calculator&type=repositories - repo search; live; 2026-12-23
S31 https://web.archive.org/cdx/search/cdx - Wayback index for the calculator domains; live; 2026-12-23
S32 live HTTP/DNS checks of the domains listed under Calculators; 2026-12-23
S33 https://hn.algolia.com/api - Show HN posts; 2024-2026; 2026-12-23
S34 https://community.prusa3d.com/forum/english-forum-general-discussion-announcements-and-releases/3d-printing-price-calculator-page-fault - forum; 2021-10; 2026-12-23
S35 https://makeros.com - redirects to michaelmoceri.com; 2026-12-23
S36 https://www.change.org/p/shapeways-stop-raising-3d-printing-costs - petition; 2014-09-30; 2026-12-23
