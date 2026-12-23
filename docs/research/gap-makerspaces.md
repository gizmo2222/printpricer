# gap-makerspaces: makerspaces, libraries, schools, university labs, shared printer groups
Model: Claude Sonnet 5.6. Date: 2026-12-23. Pages opened: about 55. Searches: about 30 (WebSearch, HN Algolia, gh).

## Findings
F1 pattern. They charge by weight: 31 of 34 published price lists quote per gram; 1 per metre, 1 per time block, 1 shows only a gram allowance. S1-S34
F2 pattern. Time, power and wear almost never appear: 4 of 34 price any time (printer or staff). No list shows a margin; some say cost recovery. S4 S25 S29 S30; S17 S31
F3 pattern. Fixed extras are common: minimum charge in 6 (S7 S10 S27 S12 S34 S37), base or setup fee in 5 (S8 S11 S12 S13 S28).
F4 pattern. Price differs by who prints (student/staff/community/external) in 6. S7 S12 S14 S21 S29 S18
F5 some. Free allowances and free own filament exist: 100 g a month at one space; 200 g proposed at a hackerspace. S34 S39
F6 pattern. Larger sites take jobs, payment and identity through institution tools: in-house system, 3DPrinterOS, PaperCut, campus card. S2 S26 S35 S36
F7 pattern. Small spaces run on self-report: weigh or read the slicer, pay yourself. No central job log at one; a kiosk or card machine at two. S31 S33 S37 S39
F8 some. Where staff track by hand it is Google Forms and Sheets: one teacher logged about 1,000 jobs plus inventory to plan orders. S40 S41 S42
F9 single. One member of a hackerspace objected to logging their own filament. S39
F10 some. Who decides: chief librarian, library committee, makerspace manager (libraries); member discussion (hackerspace). S43 S39
F11 single. No source shows such a site choosing a free third-party browser calculator. Payment sits in campus or shop systems. S2 S26 S38 (absence is weak evidence)
F12 some. Small groups do share: "my friend and I share spools all the time"; a dorm owner wants per-print cost and requester name to be repaid. S44 S45
F13 single. Friends also want separation: one runs two Spoolman instances, one for a friend. S44
F14 some. Shared inventory users ask for sign-in and roles: Spoolman #501 (12 thumbs-up, 9 comments), #852 (5 thumbs-up). Mostly about network security, not makerspaces. S44 S46
F15 verdict: SERVE BY ACCIDENT. Flat per-gram cost recovery needs little of the app's cost model; queues and billing are held by other tools. F1 F2 F6
F16 Friends and households are the group the existing join-code sync already fits. Evidence of demand is thin (2 people). F12

## Candidates
C1 Minimum order charge. MISSING (no match in printpricer/js; computeCost, calc.js:104-165). Build. Helps sellers too (craft-pricing-method F4). F3
C2 Base or setup fee per order. PARTLY: shipping or labour minutes add once per order (calc.js:126,128), under the wrong label. Offer change only if C1 is built and someone asks. F3
C3 Price-per-gram mode. PARTLY: zero kWh, failure and labour, no printer rate, margin % to reach the rate. Not do yet; a one-line help recipe is enough. F1 F2
C4 Who printed what, how many grams. EXISTS: Customer field (index.html:150-151), archive filter by it (archive.js:35), CSV with customer, hours, grams (archive.js:663-665). Offer change: wording for shared printers at most. F7 F12
C5 Shared spool inventory for friends. EXISTS: group sync, join code. Not do more. F12
C6 User tiers, free allowances, member balances. Not do. F4 F5
C7 Member roles / read-only members. MISSING. Not do for this audience. F14
C8 Request form, approval queue, payments, printer queue. Not do; overlaps the ruled-out portal and queue. F6 F8

## Strongest candidate: C1, smallest version
- One Defaults input, "Minimum price" (blank = off). If the pre-VAT total is below it, raise it to the minimum and put the difference in the existing rounding line (calc.js:156-159).
- Decide whether the figure includes VAT and shipping before building. Label the line "Minimum / rounding" on quote and breakdown.
- New stored field: YES. A settings key (e.g. minPrice) needs adding to defaultSettings (state.js) and to validSettings' hasOnly list in firestore.rules (about lines 327-331), rules deployed first. No archive field needed if the amount stays in `rounding`.

## Do not build (from this evidence)
- Accounts per member, billing, balances, allowances, campus-card or payment links.
- Request/approval queue or public submission form.
- A makerspace mode or role system. Revisit only if real groups ask.

## Detail
### Price tally (34 lists; FDM PLA, per gram unless said)
- $0.02-0.05: UMass .05, UHV .05 member/.10 community, Baylor .02 + $2 online slicing, Montana .02 + $0.40/h, Kentucky .03, WCLS .05, St Tammany .05, Tamucc .07/.10.
- $0.10: Portsmouth NH, Utah, FGCU, Arizona, UTC, Westminster (min $1), Greene, Cincinnati, Steubenville, Dallas MS, Illinois library ($4 + .10).
- Higher: IU Indianapolis .20; UF .15 ($3 min); Toronto Met .15 (.03 own material); Illinois MakerLab $4 + .10/.25/.35 by user type, $10 minimum on campus accounts; Boise State $1.00 + $10 setup + tax (external service).
- Other currency: Bath 4p; Cambridge Dyson 3p, rounded up to the next pound, failed prints included; Maker Space UK 1.2p; Gamer Club wiki about 22p per 10 g, a suggested donation.
- Other bases: Manitoba per metre (.40 academic/.60 personal, staff $25/h); Utah Tech 12-hour printer blocks, material extra; Open Workshops 100 g free a month, under 20 g charged as 20 g.
- Other: Ole Miss $0.039/g + $0.014/min + 7% tax; UMT by material and user, $1 minimum, rounded to 5c; Northeastern PLA free in-space.
- Failed prints: charged at Ole Miss (design errors), Dyson, South London (S38).
- ARL SPEC Kit 348 (about 2015), 39 charging-question libraries: 11 yes, 12 no, 5 planned, 11 undetermined (S47).

### Tracking and complaints
- Utah library built its own submit-pay-queue system; SD cards and manual handling were the pain (S35).
- RIT: staff quote, user accepts or rejects in 3DPrinterOS, charged to campus account (S36).
- Lawrence University: clipboard log sheet per printer, then Google Forms and Calendars (search summary only, not used).
- MakerBot post (vendor-hosted teacher account, undated): students submit a Google Form, teacher approves and prints (S41).
- Formlabs forum, UK teacher, 2017: wanted a staff-only approval queue; spreadsheet and whiteboard suggested (S42).
- South London Makerspace removed its cash box in 2024 so money goes back into stock; card-wallet faults reported (S38).
- Complaints found are few and old. Nothing found where a site complains about pricing arithmetic itself.

### Households and friends
- Spoolman #501: 9 comments; 2 distinct people mention friends (one shares spools, one hosts a second instance); the rest ask for authentication (S44).
- Prusa forum 2025-03-02, one post, dorm floor; also suggests families, classrooms, offices (S45).
- Searches for roommates/two friends sharing inventory found nothing else. HN search: nothing.

### What the app's sync does today
- Email/password account needed per person (firebase.js:275, 360); join by code (firebase.js:337-387); members' emails are in the group doc every member can read (firestore.rules:121).
- Any member can create, edit and delete spools, printers, products (firestore.rules:213-261) and write settings, so prices (361-364).
- Any member can delete an archive entry (312); editing one beyond status is owner-only (316-319). No read-only role.
- So it suits people who trust each other (friends, a small committee), not a lab with students as members.

## Not reached
- https://forum.bambulab.com/t/filament-usage-tracking-for-students-at-a-college/43137 - college tracking thread (404)
- https://groups.google.com/g/k-12-fablabs/c/LkAa7FmSeEQ - teachers' tracking (timeout)
- https://lists.hackerspaces.org/pipermail/discuss/2015-May/010530.html - honour-system thread (expired certificate)
- https://maha-haji.github.io (MakerSpace purchases paper) - (404)
- Price pages at Mississippi State, Kapiti Coast, Glendale, UNCW, Brock, UTSA, UC Irvine, Georgia Tech, MakeHaven, London Hackspace, Toronto Met house rules, Texas State PDF - (403/404/unreadable)
- ALA guidance on third-party tools and patron privacy - not opened; matters for whether libraries may use it
- No direct statement from a librarian or lab manager about adopting a free web tool
- Reddit - refused, not tried

## Sources
All opened 2026-12-23; dates published given where the page showed one.
S1 https://www.portsmouthnh.gov/node/7146 - public library price
S2 https://library.umass.edu/locations/dml/3d-printing/policies - university library
S3 https://library.indianapolis.iu.edu/tech/3D-printing - university library
S4 https://libraries.olemiss.edu/technology/idealab/3d-printing/ - university library
S5 https://lib.utah.edu/services/3d-printing-policy.php - university library
S6 https://library.fgcu.edu/3dprint/pricing - university library
S7 https://www.umt.edu/library/tech-spaces/printing/3d.php - university library
S8 https://lib.arizona.edu/study/print/3d-printing - university library
S9 https://www.utc.edu/library/services/studio/3d-printing - university library
S10 https://westminsteru.edu/academics/giovale-library/3d-printing - university library
S11 https://www.library.illinois.edu/enx/idea-lab/3d/ - university library
S12 https://makerlab.illinois.edu/pricingservices - university lab
S13 https://libguides.baylor.edu/makerspace/3d-printing-services - university library
S14 https://www.tamucc.edu/library/visit-study/icreate-lab/prices/index.php - university lab
S15 https://greenelibrary.info/makerspace/prices - public library
S16 https://chpl.org/services/makerspace/3d-printers/ - public library
S17 https://www.thesubath.com/makerspace/getting-started/ - students' union makerspace
S18 https://dysoncentre.eng.cam.ac.uk/buy-materials - university lab
S19 https://www.sttammanylibrary.org/makerspace-fees/ - public library
S20 https://www.steubenvillelibrary.org/content/makerspace-prices - public library
S21 https://uhv.libanswers.com - university library
S22 https://www.torontomu.ca/design-technology-lab/services/3d-printing/ - university lab
S23 https://wclibrary.info CCPriceList - public library, updated 2026-11-09
S24 https://makerspaces.northeastern.edu/?p=1527 - university makerspace
S25 https://ougfc.montana.edu makerspace page - university makerspace
S26 https://codwiki.uky.edu/3d_printing - university college wiki (PaperCut)
S27 https://makerspace.uflib.ufl.edu/3dprocess - university library
S28 https://www.boisestate.edu/library-makerlab/makerlab/use-the-makerlab/services/fee-based-services/ - university lab
S29 https://www.umanitoba.ca/science/research/maker-space - university
S30 https://innovation.utahtech.edu/pricing - university
S31 https://dallasmakerspace.org/wiki/Additional_Costs - makerspace
S32 https://wiki.thegamerclub.co.uk/3d_printing - club wiki
S33 https://wiki.makerspace.org.uk/using_the_space/3d_printer_filament - makerspace wiki
S34 https://www.open-workshops.com/services/3d-printing - shared workshop
S35 https://blog.lib.utah.edu/?p=21027 - library blog on its print system
S36 https://docs.make.rit.edu/%E2%80%8B%E2%80%8BResources%20%26%20Workshops/3D%20Printing/Paying%20for%203D%20Prints/ - university lab docs
S37 https://web.makespace.org/member-faqs/ - makerspace FAQ
S38 https://discourse.southlondonmakerspace.org/t/filament-shop-is-now-cashless/36218 - members' thread, 2024-08-26
S39 https://discourse.hive13.org/t/3d-printing-logs-use-guide/1969 - members' thread, 2014
S40 https://groups.google.com/g/k-12-fablabs/c/LILdEx-zNVA - teachers' thread, 2014
S41 https://makerbot.com/?p=86745 - teacher account on a vendor blog, undated
S42 https://forum.formlabs.com/t/advice-on-authorising-managing-scheduling-prints-within-a-school/15365 - teacher thread, 2017-10
S43 https://publications.arl.org/Rapid-Fabrication-Makerspace-Services-SPEC-Kit-348/30 - library survey
S44 https://github.com/Donkie/Spoolman/issues/501 - feature request, 2024-10-01 onward
S45 https://community.prusa3d.com/forum/general-discussion-user-experience-ideas/prusa-connect-print-cost-and-username-display-features/ - forum post, 2025-03-02
S46 https://github.com/Donkie/Spoolman/issues/852 - feature request, 2026-02-17
S47 https://publications.arl.org/Rapid-Fabrication-Makerspace-Services-SPEC-Kit-348/37 - library survey, about 2015
