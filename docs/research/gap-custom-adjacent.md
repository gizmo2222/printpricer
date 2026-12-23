# gap-custom-adjacent: custom one-off work, seen from neighbouring trades
Model claude-sonnet-5-6. 2026-12-23. Pages opened: 19. Searches: 36. Reddit not tried. Quotes are as the page fetcher returned them.

## Findings
- F1 No design or proof before money: signs, wood and cake makers repeat it. pattern. S1 S3 S4 S7 S8 S9
- F2 50% down is the usual deposit (some add a $50-100 floor; one wood shop 50/40/10; one signmaker takes none). pattern. S2 S3 S4 S7 S9
- F3 Design is charged apart from making: $65-75/h, $30-75 fixed starts, $1000 on large wood jobs. pattern. S3 S4 S7 S8
- F4 The design fee is often credited against the job and kept if the customer walks. some. S7 S8
- F5 Revisions: 1-2 rounds or a time cap (15-45 min) included, then charged. pattern. S3 S4 S7
- F6 Rush: mostly +25-50%, up to +100% or a $40-100 flat/minimum. pattern. S5 S6
- F7 Unpaid drawings get shopped around; one reports a 34-email exchange with no payment. some. S8
- F8 Follow-up is by hand: daily calls (one), email after 3-4 days (one), drop after about a week (one). some. S2
- F9 Silence after a quote is treated as a lost job, not an error. some. S1 S2 S9
- F10 Stated win rates are not comparable: 30% phone, 80% in person, 90% of "good" jobs; "99%" after a paid design fee. some. S1 S7
- F11 3D print customer: over 2 weeks just for a quote, almost a month to get the parts. single. S12
- F12 3D makers: quoting a simple job takes 10-15 min, file prep 20-80 min; one under-quotes to win work. single. S10
- F13 3D strangers expect custom items to be near free; design time and licence are the real cost. some (one thread). S11
- F14 3D commission advice: minimum or hourly fee, agreed deadline, state quality limits, send progress photos. single. S13
- F15 First-time 3D and laser sellers misjudge what was ordered or how long it takes (modelling from an AI image; 11 h for 25 coasters). some. S14 S15 S16
- F16 No first-person praise or complaint about software follow-up was found on any opened page. Evidence gap, not proof. S1-S16
- F17 This app, customer copy (print and share link): printer name, filament names, grams and print time all show. Code, confirmed.
- F18 This app's quote has one "3D printed item" line; job notes, deposit amount, balance and ready-by date are not on it. Code, confirmed.

## Candidates
- C1 Deposit % setting; quote prints "Deposit due X / balance Y". Partly (free-text payment terms only). F1 F2. BUILD (strongest).
- C2 Choice to hide printer, grams, print time on the customer copy. Missing. F17; evidence is round one's, nothing new this round. Build, small.
- C3 Description/scope text on the customer quote (what is made, revisions, quality limits). Partly (notes stored, not printed). F5 F14 F18. Build.
- C4 Design/CAD as its own hours, rate and quote line. Partly (folds into labour minutes). F3 F4. Build after C1.
- C5 Age on unanswered quotes ("Sent, 6 days") in the archive. Missing; status exists. F8 F9. Build, cheap, weak demand.
- C6 Ready-by date on the quote. Partly (notes placeholder says "deadline"; not printed). F11 F14.
- C7 Minimum charge / setup fee. Missing. F2 F14.
- Rush surcharge: exists. Quote validity: exists. Revision wording: exists through payment terms.
- Do not: automated follow-up email or SMS (needs a server; no user praise, F16); win-rate analytics (F10); online approval or card deposits (checkout already ruled out in brief.md).

### Smallest version of C1
One Defaults number, "Deposit %" (blank = off), stamped in settingsSnapshot like paymentTerms. quotePayload carries it, decodeQuote validates 0-100, quoteBodyHtml prints two rows under Total.
New stored field: yes, on the settings doc. `firestore.rules:327-331` uses hasOnly, so deploy the rules change first. The archive entry needs none (settingsSnapshot is an unchecked map, `firestore.rules:303`). Old links without the field print as now.

### C5 needs no new field
The entry date and status already exist. The age is since stamping, not since sending; a real "sent on" date would need a rules change (`firestore.rules:288-289`, and members may update only `status`, `:316-318`).

## Detail
### (a)/(b) How neighbours quote
- Signs: in one thread "we close 80%" in person vs about 30% by phone (S1, 2016). "if I dont hear back its pretty normal we didnt get it" (S1). Three posters there refuse design without a deposit: "I absolutely NEVER give out a sketch... without a deposit".
- Signs volume: 2-3 quotes a day (one), 20-30 (another); the daily caller credits follow-up calls for most wins (S2, 2012).
- Signs design: about $50 setup + $50 design; 30 min then hourly plus one revision; edits $20/h; concept capped 30-45 min (S3, 2022). $75/h, $65/h, "$30 (non-refundable) project fee" for 15-20 min (S4, 2019).
- Signs rush: next day $50 + 30%, same day $100 min + 50% (S5, 2024). 25% 3-day, 50% 2-day, 100% next day; one lost a customer at 25% (S6, 2012).
- Wood: "99% of the time they proceed" after a design fee; two revision rounds (S7, 2015). "I do not make any drawings until I have received a deposit"; 2-4 h design fee credited; "Sometimes you have to meet 27 times"; one never charged in 27 years (S8, 2009).
- Cake: customers vanish after the quote; 50% deposit, $50-100 minimum, not booked until paid; tracks in a spreadsheet (S9).
- Embroidery, CNC, vinyl software: search summaries only (see leads). No props or repair page opened.
- Quote length and message counts: only S8's 34 emails and S10's minutes. No reliable average.

### (c) Software
Nothing opened gave user praise or complaints. Leads only (not read): HoneyBook reviews like automated reminders; a CakeBoss reviewer uses other software for billing and contracts; shopVOX advertises quote-viewed and approve (vendor, 2017).

### (d)/(e) 3D voices and customer complaints
- S12, one buyer: "I won't get a response for a week". No price complaint.
- S11, Feb 2026, 11 posters: "think that anything that can be 3d printed is free"; scam messages; no ghosting reported.
- S10: "I under quote to try and get a job"; 1-3 orders a fortnight.
- S13, one maker: agree a deadline to stop "when will it be done?"; no mention of deposits.
- S14, first modelling order 2025: hardest part was making AI data printable.
- Surprise price from a small local seller: none found. Facebook and Etsy buyer voices: none opened.

### (f) Compared with the app's quote (paths under printpricer/)
- `js/share.js:61-75` payload: printer, filaments with grams, hours, grams, validity, terms. No notes, deposit or date needed by.
- `js/share.js:188` printer name in the header; `:192` filament/grams table; `:195` print time and total grams. So the customer sees all three. `js/archive.js:673-682` prints the same body with the customer block added.
- `js/share.js:161` single "3D printed item" line (labour and design hidden inside it).
- `index.html:137-138` notes field ("deadline, special instructions"), absent from the payload. `index.html:696-697` terms free text.
- `index.html:173-176` and `js/calc.js:143-146` rush surcharge. `js/share.js:25-31` validity days.
- `js/archive.js:21` statuses draft, sent, accepted, printed, paid; `:484-541` entry has no sent date, due date, deposit or paid amount.
- grep of js/ for minimum charge, deposit and ready-by found no feature.
- A custom seller would miss: deposit and balance, what exactly is being made, design line, ready-by date, control over what the customer sees, and which quotes are going stale.

### (g) Verdict
Not proven to be the worst-served segment. This angle did not compare segments, and the software evidence is empty. What it does show: the app covers the price sum, rush and validity, and lacks the order steps (deposit, scope, date, follow-up) that neighbouring trades rely on. Strength of "custom is under-served in the order flow": moderate. Order: C1, C3, C2, C4, C5, C6, C7.

## Leads (search summaries only, do not cite as findings)
- Practical Machinist: repair and repeat work wins far more often than new tooling; winning over a third suggests prices are low.
- CakeCentral: 30 minutes per quote that may never sell; sticker shock.
- Etsy community: seller follows up after about 2 days, "9 times out of 10 I don't get a follow up".
- Signs quote validity 15 or 30 days. Embroidery digitizing $25-75 once, minimums 12-48 pieces, 50% deposit.
- Prop commission shops: 30-50% non-refundable deposit, 6-12+ week turnaround, progress photos.
- Trustpilot Fictiv 1-star: told to keep waiting for a quote.

## Not reached
- practicalmachinist.com/forum/threads/what-percentage-of-quotes-do-you-win.210474 and quote-tracking.441736 - 403; win rates, tracking tools.
- cakecentral.com/forum/t/831231 and /776890 - DNS failure; time per quote, ghosting.
- grassrootsmotorsports.com thread 258727, 405th.com commission-questions.55934, therpf.com looking-for-3d-printing-services.329237, capterra.com shopVOX reviews - 403.
- community.etsy.com threads 26792100, 17316257, 24738707 - 404; follow-up, custom orders.

## Sources
- S1 https://www.signs101.com/threads/need-help-closing-a-job.130298 - sign forum - Feb 2016 - 2026-12-23
- S2 https://www.signs101.com/threads/lots-of-fishin-but-no-bites.95041/ - sign forum, page 1 of 2 - May 2012 - 2026-12-23
- S3 https://www.signs101.com/threads/design-fees-and-payment-upfront.167616 - sign forum - Feb 2022 - 2026-12-23
- S4 https://www.signs101.com/threads/artwork-design-pricing-and-deposit-procedures.152363 - sign forum - Mar-Oct 2019 - 2026-12-23
- S5 https://www.signs101.com/threads/rush-fees.177869/ - sign forum - Aug-Sep 2024 - 2026-12-23
- S6 https://www.signs101.com/threads/rush-charges.97875/ - sign forum - Aug 2012 - 2026-12-23
- S7 https://woodweb.com/cgi-bin/forums/business.pl?read=783955 - woodworking business forum - Aug-Sep 2015 - 2026-12-23
- S8 https://www.finewoodworking.com/forum/to-design-fee-or-not-to-design-fee - woodworking forum - May-Jun 2009 - 2026-12-23
- S9 https://rosebakes.com/take-deposits-cake-orders/ - cake maker blog and comments - undated - 2026-12-23
- S10 https://www.useful3dprints.com.au/post/a-bit-of-a-different-one-a-3d-printing-business-review - 3D maker review - undated - 2026-12-23
- S11 https://forum.bambulab.com/t/users-asking-for-models-to-sell-laughable/237271 - 3D forum - Feb 2026 - 2026-12-23
- S12 https://intofpv.com/archive/index.php/thread-14399.html - customer forum thread - undated - 2026-12-23
- S13 https://crazmadsci.com/2023/07/24/top-10-things-to-consider-when-3d-printing-on-commission/ - 3D maker blog - 2023-07-24 - 2026-12-23
- S14 https://note.com/kicrea_20251026/n/n8d048fab4df0?hl=en - 3D first-order write-up - 2025 - 2026-12-23
- S15 https://community.glowforge.com/t/my-first-commission/22828 - laser forum - undated - 2026-12-23
- S16 https://forum.lightburnsoftware.com/t/starting-a-small-laser-cutting-business/186775.md - laser forum - Jan 2026 - 2026-12-23
- Opened, nothing useful: ericmurray.org 2025/3/28 side-hustle post, a Prusa "let's talk business" thread (2019), forum.bambulab.com/t/no-response-from-inquiry/7122 (vendor support).
