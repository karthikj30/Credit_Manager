# Improving a credit score: what exists, what research offers, and what is missing

India first (CIBIL, Experian, Equifax, CRIF High Mark), with global products and research. Written 23 December 2026.

**How to read the evidence tags**

| Tag | Meaning |
|---|---|
| **[Read]** | The source was opened and the relevant part read |
| **[Full text]** | The whole main text was read, from introduction to conclusion. Appendices were mostly skipped |
| **[Abstract]** | Only the abstract was read |
| **[Earlier]** | Taken from the four earlier research files and not opened again for this report. Treat as less certain |
| **Not verified** | Could not be confirmed |

**Terms used**

- **Bureau:** a company that collects your loan history from lenders and turns it into a score.
- **Enquiry:** a record that a lender checked your report because you applied for credit.
- **Card use (utilisation):** card balance divided by card limit.
- **Settled:** you paid less than you owed and the lender accepted it. It looks bad to other lenders. "Closed" means paid in full.
- **Days past due:** how many days late a payment was.
- **Recourse:** the changes a person can make to turn an automated "no" into a "yes".
- **Randomised trial:** people are split by chance into those who get help and those who do not. It is the strongest evidence that something works.

---

# 1. One-page summary

## A. Which solutions exist, and which is best?

Most apps **show** a score and earn money by selling loans. Few of them change anything on your report. For the 24 products below, no independent proof was found that the app itself raises scores.

| Award | Winner | Why | What it still does badly |
|---|---|---|---|
| Best overall | **Equifax Optimal Path** (US) | The only large live product found that turns a target score into monthly steps, and it is free in the myEquifax app | US only. No independent proof. Nothing found on its pages about income or bills |
| Best in India | **CIBIL's own service** | Holds the actual record, is free for the yearly report and disputes, and must fix errors under RBI rules | Shows only its own data. You must spot mistakes yourself. RBI fined it in August 2026 for paying late-correction compensation late |
| Best free | **The free yearly report from each of the four Indian bureaus** | No cost, no loan offers, and the only way to see all four records | Four sites, four layouts, and no help comparing them |

**The gap:** a mistake on a report can cost many points and is free to fix, yet people must find it, prove it and chase it alone.

## B. Which research ideas are worth studying or building?

1. **GAM Coach:** let the borrower set limits, then recalculate the plan. Open code, tested with 41 people.
2. **Action sequences:** some steps only make sense after others.
3. **Recourse under uncertainty:** plan well even when the scoring formula is unknown.
4. **Paycheck optimisation:** split income between competing goals.
5. **ReVise:** show the steps in between, not only the goal.

**Outside that list, the most useful finding is about mistakes.** In a US government study, [129 of 1,001 people had a score change after disputing errors](https://ago.vermont.gov/sites/ago/files/wp-content/uploads/2018/02/2012-12-FTC-FACTA-report.pdf) **[Read: summary]**. That is stronger evidence than any score app offers.

**Recommendation:** find mistakes by comparing reports, get them corrected using RBI's deadline, and only then plan payments.

---

# 2. Part A: existing solutions

## 2.1 Rules in India that shape every product

| Rule | Source |
|---|---|
| Since 1 July 2026 banks report as of the 9th, 16th, 23rd and month end. Many websites, and one of the earlier research files, still say every 15 days | [RBI directions](https://www.rbi.org.in/Scripts/NotificationUser.aspx?Id=13154&Mode=0) **[Read]** |
| A correction must be done in 30 days: 21 for the lender, the rest for the bureau. After that you are owed ₹100 a day | [RBI/2023-24/72](https://www.rbi.org.in/Scripts/NotificationUser.aspx?Id=12554) **[Read]** |
| Compensation does not cover arguments about how a score is calculated | Same circular **[Read]** |
| Lenders must report to all four bureaus | [RBI directions](https://www.rbi.org.in/Scripts/NotificationUser.aspx?Id=13154&Mode=0) **[Read]** |
| RBI fined CIBIL ₹26,82,800 for not crediting that compensation in time | [RBI press release](https://www.rbi.org.in/scripts/BS_PressReleaseDisplay.aspx?prid=63520) **[Read]** |
| CIBIL names the factors in a score but does not publish exact weights | [CIBIL](https://www.cibil.com/freecibilscore) **[Earlier]** |

## 2.2 Solutions by approach

| Approach | India | Elsewhere |
|---|---|---|
| Score tracking | OneScore, Google Pay, CRED, Paisabazaar, Experian India | Credit Karma, ClearScore |
| Score simulator | CIBIL simulator | myFICO |
| Personal action plan | GoodScore | Equifax Optimal Path |
| Credit-builder loan or secured card | IDFC FIRST deposit card | Self, Kikoff, Loqbox, Chime |
| Debt repayment | CheQ, FREED | Tally (closed) |
| Error dispute | The four bureaus, Paisabazaar Credit+, SahiSujhav | Credit Sesame |
| Human advice | Paisabazaar Credit+, FREED | NFCC |
| Alternative data (rent, bills) | None found | Experian Boost, CreditLadder |
| AI assistant | GoodScore, GoCredit | None examined in depth |

## 2.3 Profiles

"Marketing" is the company's own claim. "Independent" is evidence from someone else. Where a technology is not listed, it is not publicly stated on the pages read.

### India

**1. CIBIL (TransUnion CIBIL).** [Free report](https://www.cibil.com/freecibilscore), [simulator](https://www.cibil.com/score-simulator) **[Earlier: the site refuses automated reading]**
- *How it works:* one free full report a year, a free dispute form, and a paid simulator that shows what an action might do.
- *Improves the score by:* correcting wrong entries. The simulator only informs.
- *Price:* report and disputes free. Simulator from ₹550 or ₹699 a month; the same page showed both prices. *Users:* Not verified.
- *Complaints:* slow disputes. One Indian writer describes [a wrong birth date that merged another person's loans into their file](https://mrkaran.dev/posts/fixing-cibil-with-ai/), and says that dispute was closed twice before being fixed **[Read]**.
- *Marketing:* helps you decide. *Independent:* RBI's fine above is evidence of poor complaint handling.

**2. Experian India.** [Consumer services](https://www.experian.in/consumer/consumer-services/) **[Read]**
- *How it works:* free report and score, with disputes online or by phone. *Improves the score by:* correcting wrong entries.
- *Price:* free yearly. *Users and complaints:* Not verified. *Independent:* none found.

**3. Equifax India.** [Grievance page](https://www.equifax.co.in/en/support/consumer-grievance-redressal) **[Read]**
- *How it works:* disputes by form, email, phone or post, with a published 30-day target, contacts for each escalation level and a compensation link.
- *Price:* free. *Users and complaints:* Not verified. *Independent:* RBI fined it ₹1,19,400 in 2026 (secondary sources only).

**4. CRIF High Mark.** [Dispute page](https://cir.crifhighmark.com/Inquiry/B2C/disputeMain.action) **[The site refused automated reading]**
- *How it works:* disputes using your report number. *Price:* free yearly report. *Users and complaints:* Not verified. *Independent:* RBI fined it ₹6,89,600 in 2026 (secondary sources only).

**5. OneScore.** [onescore.app](https://www.onescore.app/) **[Read]**
- *How it works:* free Experian score and report with tips. Markets an "AI Score Planner" **[Earlier]**. *Improves the score by:* advice only.
- *Price:* free; users report a paid CIBIL tier **[Earlier]**. *Users:* "over 35 million Indians".
- *Complaints:* loan messages and calls **[Earlier]**. *Marketing:* data "never shared". *Independent:* none found.

**6. GoodScore.** [goodscore.app](https://goodscore.app/) **[Read]**
- *How it works:* explains your report through AI chat and calls. Also sells loans and debt settlement. *Improves the score by:* finding overdue accounts to clear.
- *Price:* ₹99 to ₹199 a month in user reviews **[Earlier]**. *Users:* "8M+" on its site; its Play Store page says 5 crore **[Earlier]**. The two do not agree.
- *Complaints:* unexpected auto-debits **[Earlier]**. *Independent:* none found. Settlement usually harms a record.

**7. Paisabazaar, including Credit+.** [Scores](https://www.paisabazaar.com/credit-score/), [Credit+](https://www.paisabazaar.com/credit-score/credit-rectification-service/) **[Read]**
- *How it works:* free scores from all four bureaus. Credit+ is a paid expert who helps you raise disputes. *Improves the score by:* correcting errors with human help.
- *Price:* scores free; Credit+ about ₹1,650 for three months **[Earlier]**. *Users:* "6.3Cr+" customers.
- *Complaints:* sales calls **[Earlier]**. *Marketing:* "1Cr+ improved credit score", with no method given. *Independent:* none found. CIBIL says nobody needs to pay to fix an error **[Earlier]**.

**8. SahiSujhav.** [Dispute letters](https://www.sahisujhav.com/cibil/dispute), [recovery hub](https://www.sahisujhav.com/cibil) **[Read]**
- *How it works:* a free letter generator for all four bureaus, plus settle-or-pay advice and a general 12-month roadmap. You choose the error type and type in the details. *Improves the score by:* making disputes easier.
- *Price:* free, no sign-up. *Users:* Not verified. *Independent:* none found. On the pages read, it does not read your report or find errors for you.

**9. GoCredit.** [gocredit.money](https://gocredit.money/) **[Read]**
- *How it works:* an AI assistant that analyses your report and shows loan offers. *Improves the score by:* tips and claimed "auto dispute detection".
- *Price:* Not verified. *Users:* "40 Lakh+" and "50L+" on the same site.
- *Marketing:* "92% prediction accuracy", with no method given. *Independent:* none found.

**10. Google Pay score.** [Help page](https://support.google.com/pay/india/answer/13017211) **[Read]**
- *How it works:* free CIBIL report inside the payment app, refreshed monthly, with tips. *Improves the score by:* awareness only. *Price:* free. *Users and complaints:* Not verified. *Independent:* none found.

**11. CRED.** [cred.club](https://cred.club/) **[Earlier]**
- *How it works:* card bill payment and reminders for people with 750 or more. *Improves the score by:* preventing late payments. *Price:* free. *Users:* 15 or 25 million, depending on which part of its own page you read.
- *Complaints:* asks to read email. It shuts out those who most need help. *Independent:* none found.

**12. CheQ.** [cheq.one](https://cheq.one/) **[Read]**
- *How it works:* card bill payment with rewards. *Improves the score by:* paying on time. *Price:* free. *Users:* "5 million+".
- *Complaints:* a 2.4-star Play Store rating with reports of delayed payments, which could cause late marks **[Earlier]**. *Independent:* none found.

**13. FREED.** [freed.care](https://freed.care/) **[Read]**
- *How it works:* negotiates part payment for people who cannot repay. *Improves the score by:* it does not at first. FREED itself says settlement lowers a score **[Earlier]**.
- *Price:* fees given at sign-up **[Earlier]**. *Users:* 75,000+ customers and 32,645+ loans settled. *Independent:* none found.

**14. IDFC FIRST deposit-backed card.** [Cards against a fixed deposit](https://www.idfcfirst.bank.in/credit-card/credit-card-against-fixed-deposits) **[Read]**
- *How it works:* a card secured by your own deposit. *Improves the score by:* building history if paid on time. *Price:* depends on the card. *Users and complaints:* Not verified. *Independent:* none for this card.

### Elsewhere

**15. Equifax Optimal Path (US).** [Launch](https://investor.equifax.com/news-events/press-releases/detail/1393/equifax-delivers-optimal-path-directly-to-u-s-consumers), [developer page](https://developer.equifax.com/products/apiproducts/optimal-path) **[Read]**
- *How it works:* you choose a target and get steps over 3 to 12 months across nine behaviours. *Technology:* described in its [2019 paper](https://cer.business-school.ed.ac.uk/wp-content/uploads/sites/55/2019/07/Y90-Optimal-Path-Planning-For-Consumer-Credit-Score-Improvement-Jordan.pdf) **[Read]**.
- *Price:* free in myEquifax. *Users and complaints:* Not verified. *Marketing:* gains possible in "as few as 90 days". *Independent:* none found.

**16. Credit Sesame (US).** [Sesame+](https://www.creditsesame.com/landing-sesame-plus/) **[Read]**
- *How it works:* the paid plan compares your three US bureau reports, highlights inconsistencies and helps you dispute them. **This is the closest match found to the recommended direction.**
- *Price:* $19.99 a month. *Users and complaints:* Not verified. *Independent:* none for the product.

**17. Credit Karma (US, UK, Canada).** [creditkarma.com](https://www.creditkarma.com/about/howitworks) **[Earlier]**
- *How it works:* free scores, alerts and disputes, paid for by loan offers. *Users:* 140 million+.
- *Independent:* the US regulator [took action over false "pre-approved" offers](https://www.ftc.gov/legal-library/browse/cases-proceedings/2023138-credit-karma-llc) **[Earlier]**.

**18. myFICO (US).** [Plans](https://www.myfico.com/products/fico-score-plans) **[Read]**
- *How it works:* the real FICO score plus a simulator. *Improves the score by:* informing. *Price:* $19.95 to $39.95 a month. *Users:* Not verified. *Complaints:* cost **[Earlier]**. *Independent:* none on score gains.

**19. Experian Boost (US).** [Disclosure](https://www.experian.com/help/boost-disclosure/) **[Read]**
- *How it works:* adds on-time bills such as phone and rent to your Experian file. *Price:* free. *Users:* 12 million+ **[Earlier]**. *Complaints:* bank-login privacy **[Earlier]**.
- *Marketing:* average +14 points among those who gained. Its own small print says most mortgage lenders do not consider boosted scores. *Independent:* none found.

**20. Self (US).** [Credit-builder account](https://www.self.inc/build/credit-builder-account) **[Read]**
- *How it works:* you "repay" a loan whose money is held for you as savings, and payments are reported. *Price:* $25 to $150 a month **[Earlier]**. *Users:* 4 million **[Earlier]**.
- *Independent:* a randomised trial of this **type** of loan found [no average gain, because benefits and harms cancelled out](https://www.povertyactionlab.org/sites/default/files/research-paper/working-paper_802_Credit-Building-Loans_UnitedStates_Oct2020.pdf) **[Abstract]**.

**21. Kikoff (US).** [Pricing](https://kikoff.com/pricing) **[Read]**
- *How it works:* a small credit line that is reported. *Price:* $5, $20 or $35 a month. *Users:* "millions". *Complaints:* it cannot be spent freely **[Earlier]**.
- *Marketing:* +86 on some pages and +90 on another. *Independent:* none found.

**22. Loqbox (UK).** [How it works](https://www.loqbox.com/en-gb/how-it-works) **[Read]**
- *How it works:* membership fees go on a reported credit line. *Price:* from £2.99 a week. *Users:* 1 million+ **[Earlier]**. *Marketing:* +200 points in a year, on UK scales that are not comparable with India's. *Independent:* none found.

**23. CreditLadder (UK).** [Tenants](https://creditladder.co.uk/tenants) **[Read]**
- *How it works:* reports your rent. *Price:* free for one bureau; £5 or £8 a month for all three. *Users:* over £2bn in rent reported.
- *Independent:* for this **type** of service, a small US trial found [12 points more people had a score, but no clear rise in average scores](https://www.urban.org/sites/default/files/2025-06/Evaluating_Rent_Reporting_as_a_Pathway_to_Build_Credit_0.pdf) **[Read: summary]**.

**24. NFCC (US).** [nfcc.org](https://www.nfcc.org/) **[Read]**
- *How it works:* nonprofit counsellors and repayment plans. *Price:* first talk free **[Earlier]**. *Users:* 35 million served since 2006. *Complaints:* plans take years **[Earlier]**. *Independent:* none read for NFCC. A trial of a different coaching programme is in Part B, number 6.

### Discontinued

| Product | Country | Why it stopped |
|---|---|---|
| Tally, card debt payoff | US | Closed in August 2024 after failing to raise money **[Earlier]** ([source](https://www.bestroboadvisors.org/tally-advisor-review/)) |
| Mint, budgeting and score | US | Intuit closed it in March 2024 and moved users to Credit Karma **[Earlier]** ([source](https://www.cnbc.com/select/mint-budgeting-app-is-going-away-here-are-some-alternatives/)) |
| Uni Pay 1/3rd and the original Slice card | India | RBI barred loading prepaid cards from credit lines in June 2022 **[Earlier]** ([source](https://corporate.cyrilamarchandblogs.com/2022/06/fig-paper-no-13-rbi-guidance-on-loading-of-ppis-through-credit-lines/)) |
| Chime Credit Builder | US | Closed to new users and replaced by another Chime card ([Chime help](https://help.chime.com/what-is-credit-builder-603a5ae8)) **[Read]** |

### Open-source tools

[GAM Coach](https://github.com/poloclub/gam-coach), [DiCE](https://github.com/interpretml/DiCE), [CARLA](https://github.com/carla-recourse/CARLA), [actionable-recourse](https://github.com/ustunb/actionable-recourse) and [paycheck_optimization](https://github.com/gengsinong/paycheck_optimization) **[Earlier]**. All are research code.

No open-source reader for Indian credit reports was found.

## 2.4 Scores out of 5

These are judgements, not measurements. "Impact" is capped at 3 unless there is independent evidence for that kind of help.

| Product | Impact | Personal | Easy | Cost | Trust | Reason in short |
|---|:-:|:-:|:-:|:-:|:-:|---|
| CIBIL | 4 | 2 | 2 | 4 | 3 | Can change the record; its own data only; you do the work; free basics; fined by RBI |
| Experian India | 4 | 2 | 3 | 5 | 4 | Can change the record; generic; simple form; free; official |
| Equifax India | 4 | 2 | 3 | 5 | 3 | As above, with clear escalation steps; small fine |
| CRIF High Mark | 4 | 2 | 2 | 5 | 3 | As above; page could not be checked; small fine |
| OneScore | 2 | 3 | 4 | 4 | 2 | Informs only; some tips; clean; mostly free; loan-call complaints |
| GoodScore | 2 | 4 | 4 | 2 | 2 | Unproven; account by account; chat; subscription; auto-debit complaints |
| Paisabazaar | 3 | 4 | 4 | 3 | 1 | Dispute help; human expert; multilingual; paid for help; many sales-call complaints |
| SahiSujhav | 3 | 2 | 4 | 5 | 3 | Helps disputes; you type everything; quick; free; new and little known |
| GoCredit | 2 | 3 | 4 | 3 | 2 | Unproven; reads your report; chat; price unclear; sells loans |
| Google Pay | 2 | 2 | 5 | 5 | 3 | Informs only; general tips; in an app many have; free; large data holder |
| CRED | 2 | 2 | 5 | 5 | 3 | Prevents late payments; little advice; polished; free; asks for email access |
| CheQ | 1 | 2 | 2 | 5 | 2 | Late transfers could harm; little advice; low rating; free; settlement complaints |
| FREED | 1 | 4 | 3 | 2 | 3 | Settlement hurts the record; own counsellor; long process; unclear fees; open about harm |
| IDFC FIRST card | 3 | 1 | 3 | 4 | 4 | Builds history; no advice; needs a deposit; low fees; a regulated bank |
| Optimal Path | 3 | 5 | 4 | 5 | 4 | Unproven but specific; target-based; in an app; free; official bureau |
| Credit Sesame | 3 | 4 | 4 | 2 | 3 | Finds conflicts between bureaus; uses your data; dashboard; $20 a month; also sells offers |
| Credit Karma | 2 | 3 | 5 | 5 | 2 | Informs; some advice; easy; free; regulator action |
| myFICO | 2 | 4 | 4 | 1 | 5 | Informs; real score; clear; expensive; sells no loans |
| Experian Boost | 2 | 2 | 4 | 5 | 2 | One bureau only; automatic; quick; free; reads bank data |
| Self | 3 | 1 | 4 | 2 | 4 | Helps some and hurts others; same for all; simple; interest; clear terms |
| Kikoff | 2 | 2 | 5 | 3 | 3 | Unproven; same for all; simple; monthly fee; two different claims |
| Loqbox | 2 | 2 | 4 | 3 | 4 | Unproven; same for all; simple; weekly fee; good reviews |
| CreditLadder | 3 | 1 | 4 | 4 | 4 | Helps people without a score; same for all; simple; free option; clear pricing |
| NFCC | 3 | 5 | 3 | 4 | 5 | Counsellors; one to one; slow; low cost; nonprofit |

## 2.5 What no product found in India handles well

1. **Comparing bureaus.** No Indian product was found that sets one bureau's report against another to find contradictions. Credit Sesame does it in the US.
2. **Following up.** No product was found that counts the 30 days and works out the ₹100 a day.
3. **Closed loans shown as open.** In RBI's 2025-26 Ombudsman sample this was [35.8% of credit-reporting complaints](https://factly.in/loans-accounted-for-nearly-one-in-three-rbi-ombudsman-complaints/) **[Read; RBI's own report not opened]**.
4. **Getting past procedure.** [89% of complaints processed by the Ombudsman's centre were closed as not eligible](https://kotakinsights.substack.com/p/paid-off-loan-closure-noc-credit-report-rbi-ombudsman) **[Read, secondary]**. That covers all banking complaints, not only credit reports.
5. **Affordability.** Advice rarely starts from what is left after rent.
6. **Conflict of interest.** Most free apps earn from new loans, and new applications can lower a score.
7. **Privacy.** Getting help usually means handing your full report to a company.
8. **Proof.** No app was found with a published independent test of score gains.

---

# 3. Part B: research

Status: **Product** = already used in a real product. **Demo** = code or demo exists, but no product. **Paper** = not built, as far as could be found.

## 3.1 Papers that help the borrower

| # | Paper | Problem and method, simply | Data and result | Limits, code, status |
|---|---|---|---|---|
| 1 | [Optimal Path Planning for Consumer Credit Score Improvement](https://cer.business-school.ed.ac.uk/wp-content/uploads/sites/55/2019/07/Y90-Optimal-Path-Planning-For-Consumer-Credit-Score-Improvement-Jordan.pdf). Miller, Jordan, Turner, Joshua, Day, 2019 **[Read]** | How to reach a chosen score. Finds small steps that real consumers also make | Equifax's own US data. Shows example paths | No test of real gains. Code: no. **Product** (Optimal Path) |
| 2 | [Credit usage, payment behavior, and the accuracy of consumer credit files](https://openjournals.libs.uga.edu/fsr/article/download/3378/3003/9691). Smith, Staten, Eyssell, Karig, Feinstein, Johnson, 2018 **[Read: parts]** | How often do reports contain errors, and does disputing help? Researchers went through reports with people | US. A third of those who disputed gained 10 or more points on at least one score; 21% crossed a lending threshold. People with middling scores had most to gain | US, not India. No comparison group. Code: no. **Product** in the US in part (Credit Sesame); not found in India |
| 3 | [FTC report on credit report accuracy](https://ago.vermont.gov/sites/ago/files/wp-content/uploads/2018/02/2012-12-FTC-FACTA-report.pdf). US Federal Trade Commission, 2012 **[Read: summary]** | The same research programme, reported to Congress | 1,001 people. 129 had a score change; 62 reports rose by more than 25 points | As above. **Product** in part |
| 4 | [Does Knowing Your FICO Score Change Financial Behavior?](https://www.nber.org/papers/w26048) Homonoff, O'Brien, Sussman, 2019 **[Abstract]** | Does telling people their score help? Randomised trial | Over 400,000 US student-loan borrowers. Fewer late payments, higher scores | One group of borrowers. Code: not verified. **Product** (free score display) |
| 5 | [Credit builder loans trial](https://www.povertyactionlab.org/sites/default/files/research-paper/working-paper_802_Credit-Building-Loans_UnitedStates_Oct2020.pdf). Burke, Jamison, Karlan, Mihaly, Zinman, 2020, updated 2022 **[Abstract]**, with the [CFPB summary](https://www.consumerfinance.gov/data-research/research-reports/targeting-credit-builder-loans/) **[Read]** | Do these loans build credit? Randomised offer | US credit union. No average gain: it helped people without debt and hurt some who already had loans | One lender. Code: not verified. **Product** (Self) |
| 6 | [Boston Youth Credit Building Initiative](https://onlinelibrary.wiley.com/doi/abs/10.1111/joca.12265). Modestino, Sederberg, Tuller, 2019 **[Earlier]** | Does one-to-one coaching help? Randomised trial | Young US adults. +26 points after 18 months | One programme. Code: not verified. **Paper** as an app |
| 7 | [Evaluating Rent Reporting](https://www.urban.org/sites/default/files/2025-06/Evaluating_Rent_Reporting_as_a_Pathway_to_Build_Credit_0.pdf). Urban Institute, 2025 **[Read: summary]** | Does reporting rent help? Randomised trial | 269 US renters **[Earlier]**. More people had a score. No clear change in average scores | Small. Code: no. **Product** (CreditLadder, Esusu) |
| 8 | [GAM Coach](https://arxiv.org/abs/2302.14165). Wang, Vaughan, Caruana, Chau, 2023 **[Full text]** | People differ in what they can change. They set limits and the plan is recalculated using integer programming, a way to find the best whole-number choice | LendingClub loans, 41 paid volunteers. 33 of 41 chose a plan built from their own limits over a default one. Chosen plans changed about 2 things. 32 of 41 tried "what if" values without being asked | People pretended to be rejected applicants, and there was no control group. 7 of 41 met advice that made no sense. Code: yes. **Demo** |
| 9 | [ReVise](https://arxiv.org/abs/2508.00002). Bhattacharjee, Yuan, Dasgupta, 2025 **[Read: parts]** | People are shown the goal but not the steps. A visual tool shows the path | A credit-risk data set and 12 graduate students | Very small test of experts. Code: not verified. **Paper** |
| 10 | [Reinforcement Learning Paycheck Optimization](https://arxiv.org/abs/2403.06011). Alaluf, Crippa, Geng, Jing, Krishnan, Kulkarni and others, 2024 **[Full text]** | How to divide income between goals at once, instead of finishing them one by one. A program learns by trial and error, with fixed and with changing interest rates | Simulated finances only | Not about scores, no real users, no test against missed bills. [Code](https://github.com/gengsinong/paycheck_optimization) is linked in the paper. **Demo** |
| 11 | [Repayment policy for multiple loans](https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0175782). Rios-Solis, Saucedo-Espinosa, Caballero-Robledo, 2017 **[Abstract]** | Which loan to pay first. Finds the cheapest schedule | Simulated cases based on real data. Saves about 4% on average, up to 40% | Minimises cost, not score. Code: not verified. **Paper** |
| 12 | [Synthesizing Action Sequences for Modifying Model Decisions](https://arxiv.org/abs/1910.00057). Ramakrishnan, Lee, Albarghouthi, 2020 **[Full text]** | Some actions need others first. Searches for the cheapest ordered list of up to 4 steps | 300 rejected cases. Solved 100 of 100 (German credit), 90 of 100 (Adult) and 62 of 100 (Fannie Mae home loans) | Steps can be fragile: only half of the Adult answers survived a 3% slip in following them. No real users. **Demo** |
| 13 | [Algorithmic Recourse Over Time](https://arxiv.org/abs/2309.06969). Fonseca and others, 2023 **[Read: parts]** | Does advice stay good? Simulates many people following it | Simulation. Advice becomes less reliable as models and competition change | Simulation only. Code: not verified. **Paper** |
| 14 | [Actionable Recourse in Linear Classification](https://arxiv.org/abs/1809.06514). Ustun, Spangher, Liu, 2018 **[Abstract]** | Finds changes a person can really make, using integer programming | Credit-scoring examples | Simple models only. [Code](https://github.com/ustunb/actionable-recourse) **[Earlier]**. **Demo** |
| 15 | [From Counterfactual Explanations to Interventions](https://arxiv.org/abs/2002.06278). Karimi, Schölkopf, Valera, 2020 **[Abstract]** | Knowing where to be is not knowing how to get there. Uses cause and effect | Mostly theory | True causes are rarely known. Code: not verified. **Paper** |
| 16 | [Recourse under imperfect causal knowledge](https://arxiv.org/abs/2006.06831). Karimi, von Kügelgen, Schölkopf, Valera, 2020 **[Abstract]** | Proves success cannot be guaranteed without the true rules, so it picks actions likely to work | Data details not in the abstract | Still needs some knowledge of causes. Code: not verified. **Paper** |
| 17 | [ROAR](https://arxiv.org/abs/2102.13620). Upadhyay, Joshi, Lakkaraju, 2021 **[Abstract]** | Lenders change their models. Finds advice that survives the change | Data details not in the abstract | Safer advice costs more effort. Code: not verified. **Demo** via others' copies **[Earlier]** |
| 18 | [FACE](https://arxiv.org/abs/1909.09369). Poyiadzi, Sokol, Santos-Rodriguez, De Bie, Flach, 2019 **[Full text]** | Joins real people who are close to each other into a graph. Advice must follow the shortest path through well-populated areas | Small examples, not a study of real borrowers | Common is not the same as possible for you, and it has no clock. Included in CARLA **[Earlier]**. **Demo** |
| 19 | [How Do Individuals Repay Their Debt?](https://www.nber.org/papers/w24161) Gathergood, Mahoney, Stewart, Weber, 2018 **[Abstract]**, with a [US follow-up](https://www.nber.org/papers/w25557) **[Abstract]** | Watches how people split card payments | Real card data. People match payments to balances, not to interest | Describes, does not fix. Code: listed by the journal **[Earlier]**. **Paper** |
| 20 | [Side Effects of Nudging](https://ideas.repec.org/a/oup/rfinst/v34y2021i5p2580-2607..html). Medina, 2021 **[Abstract]** | Do reminders help? Field experiment in Brazil | Card late fees fell 14% but overdraft fees rose 9%. People with past overdrafts paid 5% more in total | Fees, not scores. Code: not verified. **Paper** as a finding |
| 21 | [Semblance of Success in Nudging Consumers](https://www.nber.org/papers/w31926). Guttman-Kenney, Adams, Hunt, Laibson, Stewart, Leary, 2023 **[Abstract]** | Stops people defaulting to the minimum payment. Field experiment | Fewer chose minimum autopay, but debt did not fall and missed payments rose | Tests one nudge. Code: not verified. **Paper** as a finding |
| 22 | [Financial education meta-analysis](https://ideas.repec.org/a/eee/jfinec/v145y2022i2p255-272.html). Kaiser, Lusardi, Menkhoff, Urban, 2022 **[Abstract]** | Combines 76 randomised trials | Over 160,000 people. Education improves knowledge and behaviour | Not about scores. Code: not verified. **Paper** |
| 23 | [ChatGPT, Help! I Am in Financial Trouble](https://www.mdpi.com/1911-8074/17/6/241). Schlosky, Karadas, Raskie, 2024 **[Abstract]** | Is AI money advice good? | Made-up cases. A fair starting point, but generic and weak on priorities | One older model. Code: no. **Paper** |

## 3.2 Papers for both sides, or mainly for lenders

| # | Paper | In short | Helps | Status |
|---|---|---|---|---|
| 24 | [Counterfactual explanations: a review](https://arxiv.org/abs/2010.10596). Verma and others, 2020 **[Abstract]** | Compares methods against one checklist. No new data. Code: no | Both | **Paper** |
| 25 | [A survey of algorithmic recourse](https://arxiv.org/abs/2010.04050). Karimi, Barthe, Schölkopf, Valera, 2020 **[Abstract]** | Agrees definitions and lists open problems. Code: no | Both | **Paper** |
| 26 | [DiCE](https://arxiv.org/abs/1905.07697). Mothilal, Sharma, Tan, 2019 **[Abstract]** | Offers several different options at once, tested on four data sets. Single step only. [Code](https://github.com/interpretml/DiCE) **[Earlier]** | Both | **Demo** |
| 27 | [CARLA](https://arxiv.org/abs/2108.00783). Pawelczyk and others, 2021 **[Abstract]** | Tests 11 methods the same way. [Code](https://github.com/carla-recourse/CARLA) **[Earlier]** | Both | **Demo** |
| 28 | [Preserving Causal Constraints](https://arxiv.org/abs/1912.03277). Mahajan, Tan, Sharma, 2019 **[Abstract]** | Keeps cause and effect intact in explanations. Code: not verified | Both | **Paper** |
| 29 | [Effort-Centric Fairness](https://arxiv.org/abs/2607.28847). 2026 **[Read: parts]** | Measures how much work different groups need to get approved, on mortgage data. Says data following borrowers over time is still missing | Both | **Paper** |
| 30 | [Credit scoring using digital footprints](https://www.nber.org/papers/w24551). Berg, Burg, Gombović, Puri, 2018 **[Abstract]** | Simple website data predicts default as well as a bureau score | Lender | **Product** **[Earlier]** |
| 31 | [Evaluation suite for financial language models](https://arxiv.org/abs/2602.19073). Lin and others, 2026 **[Abstract]** | Ways to test AI in finance | Lender | **Demo** |

## 3.3 Top five "demo" and "paper" ideas

Scored out of 5. "Student" means one student could build a small version with public data.

| Rank | Idea | Useful | Original | Evidence | Student | Total |
|---|---|:-:|:-:|:-:|:-:|:-:|
| 1 | GAM Coach | 4 | 5 | 3 | 5 | **17** |
| 2 | Action sequences | 4 | 4 | 2 | 5 | **15** |
| 3 | Recourse under imperfect knowledge | 4 | 4 | 2 | 4 | **14** |
| 4 | Paycheck optimisation | 5 | 3 | 2 | 4 | **14** |
| 5 | ReVise | 3 | 4 | 2 | 4 | **13** |

**1. GAM Coach.** You say what you cannot do, and get a new plan. *Missing:* it knows one loan decision, not a score that changes monthly; no Indian data; no follow-up. *Read first:* GAM Coach, then Ustun (14).

**2. Action sequences.** Clear the overdue bill first, then deal with the settled account. *Missing:* the list of real credit actions, their waiting times and their costs. *Read first:* Ramakrishnan (12), then Karimi (15).

**3. Recourse under imperfect knowledge.** Bureau formulas are secret, so choose actions that work under many possible formulas. *Missing:* a way to learn from each person's real scores. *Read first:* Karimi (16), then ROAR (17).

**4. Paycheck optimisation.** Treat each salary as a decision between goals. *Missing:* rent dates, Indian card interest, reporting days, and a guarantee never to risk the rent. *Read first:* Alaluf (10), then Medina (20) for what goes wrong.

**5. ReVise.** Show each stage, not only the end. *Missing:* a version for ordinary people, and proof that it changes behaviour. *Read first:* ReVise (9), then Fonseca (13).

---

# 4. Part C: conclusion

## 4.1 Best product against the five ideas

| | Optimal Path | GAM Coach | Action sequences | Imperfect knowledge | Paycheck | ReVise |
|---|---|---|---|---|---|---|
| Uses a real bureau score | **Yes** | No | No | No | No | No |
| You set limits | Partly | **Yes** | No | No | Partly | Partly |
| Knows your income | Not found | No | No | No | **Yes** | No |
| Steps in order | **Yes** | No | **Yes** | No | **Yes** | **Yes** |
| Honest about uncertainty | Not found | No | No | **Yes** | Partly | No |
| Finds report mistakes | Not found | No | No | No | No | No |
| Works in India | No | No | No | No | No | No |
| Ready to use | **Yes** | Demo | Code | Paper | Code | Paper |

## 4.2 Who is ahead

- **Research is ahead on** letting people set limits, ordering steps, planning under uncertainty, and testing with randomised trials.
- **Products are ahead on** real bureau data, reach, reminders, disputes, and everyday ease of use.
- **Both are behind on** the mistakes themselves. Recourse papers assume the report is correct and ask the person to change. The accuracy studies show that sometimes the report must change.

## 4.3 The one direction to pursue

**Find the mistakes on someone's reports by comparing bureaus, get them corrected within RBI's deadline, then plan what is left using money they can spare.**

Why:

1. **Best evidence for a direct effect on scores.** See papers 2 and 3.
2. **It is free and needs no spare money**, so it helps people in difficulty too.
3. **India has unusually strong rules** to lean on: a deadline and a daily payment.
4. **No Indian product was found that does it all.** Parts exist: CCAOI flags possible errors and writes letters for a monthly fee, SahiSujhav writes letters, Paisabazaar sells human help, GoCredit claims detection. In the US, at least one open-source tool already does much of it.
5. **It can be private.** Reading a report does not require sending it anywhere.

**The strongest argument against it:** it only helps people whose reports contain mistakes, and nobody publishes how common those are in India. In the US study most people saw no score change. The Ombudsman figure counts complaints, not all borrowers. Bureaus can also refuse or stall. That is why the payment plan must come with it, and why the first thing to measure is how many real Indian reports have an error that matters.

## 4.4 The research-only idea worth adding

**Age a person's file forward, then look up real people who already look like that.** It joins three papers that were not found combined in any product:

| Paper | What it adds |
|---|---|
| [FACE](https://arxiv.org/abs/1909.09369), 2019 **[Full text]** | Only suggest situations real people are in |
| [Time Can Invalidate Algorithmic Recourse](https://arxiv.org/abs/2410.08007). De Toni, Teso, Lepri, Passerini, 2024 **[Full text]** | Advice takes time, and even "robust" advice can fail if the world drifts. The authors say they could not test on real people, because data that follows the same borrowers is private. This app has the same gap |
| [Conformalized Quantile Regression](https://arxiv.org/abs/1905.03222). Romano, Patterson, Candès, 2019 **[Full text]** | Ranges whose success rate can be checked. Across 11 data sets, its 90% ranges held about 90% of cases and were shorter than older methods' |

- **Closest product:** Equifax Optimal Path (US) also learns from similar consumers. So "learning from similar people" is not new. The new parts are exact ageing, a checked range, choosing dates to apply, and Indian data.
- **Main weakness:** the public Indian data shows people at one moment. Only following the same people over time can prove a forecast.

## 4.5 Is each part new in India?

Checked again on 23 December 2026. "Not found" means it did not turn up in these searches, not that it cannot exist.

| Part of CreditManager | Already in India? | What was found |
|---|---|---|
| Ageing a credit file, then reading what real borrowers with that file score, with a checked range | **Not found** | The simulators read here do not say they use real borrowers' data |
| Best dates to apply for several loans or cards | **Not found** | Guides only give general advice, such as spacing applications out |
| Comparing two bureaus' reports to prove a mistake | **Not found as a tool** | Guides tell people to [compare them by hand](https://letsinvest.in/credit-score/compare) |
| Testing a payment plan against surprise bills | **Not found** | Planners read here assume that every month goes as expected |
| Working out how far above the target to aim, so that the score lasts | **Not found** | Simulators model one change at a time, such as [CIBIL's own](https://www.cibil.com/faq/score-simulator) |
| Joining a score forecast to banks' rates: apply now, wait or move | **Not found** | Loan sites compare today's rates only |
| Counting the ₹100 a day owed | **Not found as a tool** | [Guides explain the rule](https://letsinvest.in/credit-score/fix-credit-report) |
| Reading a report without uploading it | **Not found** | [CCAOI](https://ccaoi.org/credit-crm-software) describes itself as cloud-based |
| Plan towards a target score | Partly | OneScore has a [Score Planner](https://fintechbloom.com/how-to-check-boost-and-use-your-credit-score-for-loans-with-onescore-2/). Dated rupee amounts based on spare cash were not found |
| Finding possible mistakes on one report | **Yes** | [CCAOI](https://ccaoi.org/credit-crm-software), from ₹599 a month. GoCredit claims it too |
| Writing the dispute letter | **Yes** | CCAOI and [SahiSujhav](https://www.sahisujhav.com/cibil/dispute), which is free |
| "What if" score simulator | **Yes, common** | [GoCredit](https://gocredit.money/cibil-simulator), [sum.money](https://sum.money/in/credit-score-simulator-calculator/), [Webkarya](https://finance.webkarya.in/credit-score-simulator) |

**Outside India:** Equifax Optimal Path in the US also learns from similar consumers, and Credit Sesame compares bureaus.

**The algorithms are not new.** The Hungarian algorithm, dynamic programming, knapsack, beam search and gradient boosted trees are all well known. What is original is how they are combined for this problem.

### Three ideas added after a last search

Searched on 23 December 2026: GitHub, the web and recent papers. None of the three was found in an Indian app.

| Idea | What papers add | What the app does |
|---|---|---|
| **Shock test** | [Paycheck optimisation](https://arxiv.org/abs/2403.06011), 2024 **[Full text]**: split income over many goals together, including an emergency fund. Its simulated income always arrives and no surprise bill comes | Runs the plan through 1,000 futures and finds the smallest cushion that keeps every bill paid in 90 of 100 |
| **Room above the target** | [Durable recourse](https://arxiv.org/abs/2509.22102), 2025 **[Full text]**: advice that only just reaches today's cut-off often fails when the person comes back, so its method suggests higher targets. The paper is about people competing for limited places, tested in simulation | Puts two ordinary slips, one application and one expensive month, on top of the plan. Then finds how many points above the target survive both in 8 of 10 formulas |
| **Apply now, or wait?** | No paper found does this. It uses the same 300 formulas | Joins the forecast to banks' published rates and compares borrowing now, waiting, and moving the loan later |

**A warning from the same research.** [Beyond robust recourse](https://arxiv.org/abs/2611.32543), 2026 **[Full text]**, shows that very safe advice asks more of the person and pushes everyone towards what the majority does. It argues that lenders should share the burden by choosing models that keep their promises. That is why the app shows the extra room as a choice and does not raise the target by itself.

[RecourseBench](https://arxiv.org/abs/2606.16113), 2026 **[Full text]**, compares 27 methods on shared tests, including how much advice still works after the lender's model changes. It is a good place to look for the next idea.

**Public GitHub projects.** Search found 57 for "credit score improvement", 98 for "credit score simulator" and 169 for "debt payoff planner". The main scoring and planning code of the closest ones was read, but not their tests, styling or AI chat code. In that code, scores come from fixed weights that the authors chose, and plans assume that every month goes as expected. None had a shock test, room above the target or an apply-now-or-wait answer. Other projects may.

**Weakness of all three.** The surprises and slips are assumptions, and the loan answer assumes that today's rates stay the same.

### Bank rates used in "Compare banks"

Read from the banks' own pages. The first seven are read again automatically.

| Bank | What it publishes |
|---|---|
| [Union Bank of India](https://www.unionbankofindia.bank.in/pdf/retail_roi.pdf) | A rate for each score group |
| [Punjab National Bank](https://pnb.bank.in/Retail-Advances-interst-rate-on-advances-linked-to-mclr.html) | A rate for each score group. Home rates are a festival offer until 31 December 2026 |
| [UCO Bank](https://www.uco.bank.in/en/web/guest/repo) | A rate for each score group |
| [Punjab & Sind Bank](https://punjabandsind.bank.in/content/prlr) | A rate for each score group |
| [Indian Overseas Bank](https://www.iob.bank.in/en/lending-interest-rates) | A rate for each score group, from 680 up for home loans |
| [ICICI Bank](https://www.icicibank.com/personal-banking/loans/home-loan/interest-rates) | Home loan rates from 750 up, until 31 December 2026. Only a range below that |
| [State Bank of India](https://sbi.bank.in/web/interest-rates/interest-rates/loan-schemes-interest-rates/auto-loans) | A rate for each score group for car loans. Home loans: only a range, 8.00% to 9.30% |
| HDFC, Axis, Canara, Bank of Baroda, LIC Housing Finance, Central Bank of India, IDBI, Kotak Mahindra, Tamilnad Mercantile, Tata Capital | A range, a starting rate or an average |
| Telangana Grameena Bank | A table by score, but regional and from August, so it is not ranked |
| Bank of India, Bank of Maharashtra, Indian Bank, Federal, Yes, Karnataka, Karur Vysya, City Union, South Indian, CSB, J&K | Page would not open, so nothing is claimed |

Loan comparison sites are common in India, so comparing banks is not claimed as new.

## 4.6 How AI can help, and where it fails

Searched on 23 and 24 December 2026.

**Products.** AI chat about credit already exists in India: CRED's AI coach, Paisabazaar's assistant, GoCredit, Oolka and others. This comes from search results and product pages, not from using them. So the chat in CreditManager is not claimed as new.

**Papers**

| Paper | What it found | How much was read | What the app took from it |
|---|---|---|---|
| [CIFQA](https://arxiv.org/abs/2608.26114), 2026 | On 126 questions about fixed deposits, agents that never do the sums scored 90.87%. Three strong models working alone, given the formulas, scored 45.05%, 70.30% and 83.66% | Nearly all the main text | The AI chooses a tool. Code does the sum |
| [BankMathBench](https://arxiv.org/abs/2602.17072), 2026 | Models got about 67 to 71% of basic banking sums right, 10 to 14% of medium ones and 6 to 10% of hard ones. Tools added 57 to 75 points | Sections 1 to 3.1 | The same |
| [Right Reason, Wrong Advice](https://arxiv.org/abs/2611.21545), 2026 | In 37% of explanations that named every cause correctly, the person following the advice would still be refused | Sections 1 to 7, part of 8 | List every reason, not only the biggest |
| [People and AI money advice](https://arxiv.org/abs/2504.05862), SIGIR 2025 | In a study of 64 people, they could not tell good advice from bad, and liked a friendlier style that gave worse advice | Through the first result and the start of the second | A plain tone, and a "How we worked it out" on each answer |

**What the app's own test showed.** The instructions were improved on two practice sets. Then 15 new questions were asked once, with no changes afterwards: 15 of 15 understood, 10 of 12 with the right tool, 1 sentence removed by the checker. The two misses were "my salary could be late" and "what must I pay apart from usual bills". It is a small test about one sample person.

**Not read:** RBI's report on AI in finance (August 2025). Only search summaries were seen.

## 4.7 Reading list, in order

1. [FTC accuracy study](https://ago.vermont.gov/sites/ago/files/wp-content/uploads/2018/02/2012-12-FTC-FACTA-report.pdf) (summary): how often errors matter.
2. [RBI compensation circular](https://www.rbi.org.in/Scripts/NotificationUser.aspx?Id=12554): exactly who must fix what, and by when.
3. [Fixing a CIBIL Score Disaster](https://mrkaran.dev/posts/fixing-cibil-with-ai/): what a dispute feels like for a real person in India.
4. [Equifax Optimal Path paper](https://cer.business-school.ed.ac.uk/wp-content/uploads/sites/55/2019/07/Y90-Optimal-Path-Planning-For-Consumer-Credit-Score-Improvement-Jordan.pdf): how a score target becomes monthly steps.
5. [GAM Coach](https://arxiv.org/abs/2302.14165): why plans must bend to the person.
6. [Side Effects of Nudging](https://ideas.repec.org/a/oup/rfinst/v34y2021i5p2580-2607..html): how good advice can hurt people short of cash.
7. [Credit builder loan trial](https://www.povertyactionlab.org/sites/default/files/research-paper/working-paper_802_Credit-Building-Loans_UnitedStates_Oct2020.pdf): why averages hide who gains and who loses.

---

# 5. Sources

**Rules and official figures**

- RBI: [credit information reporting directions](https://www.rbi.org.in/Scripts/NotificationUser.aspx?Id=13154&Mode=0), [compensation circular](https://www.rbi.org.in/Scripts/NotificationUser.aspx?Id=12554), [CIBIL penalty](https://www.rbi.org.in/scripts/BS_PressReleaseDisplay.aspx?prid=63520)
- [Lenders' reporting format, version 3.73](https://www.experian.in/wp-content/uploads/sites/27/2025/05/Uniform-Credit-Reporting-Format-Consumer-Repository.pdf), hosted by Experian India
- Ombudsman 2025-26 figures through [Factly](https://factly.in/loans-accounted-for-nearly-one-in-three-rbi-ombudsman-complaints/) and [Kotak Insights](https://kotakinsights.substack.com/p/paid-off-loan-closure-noc-credit-report-rbi-ombudsman)
- US: [FTC accuracy report](https://ago.vermont.gov/sites/ago/files/wp-content/uploads/2018/02/2012-12-FTC-FACTA-report.pdf), [CFPB on credit-builder loans](https://www.consumerfinance.gov/data-research/research-reports/targeting-credit-builder-loans/), [FTC and Credit Karma](https://www.ftc.gov/legal-library/browse/cases-proceedings/2023138-credit-karma-llc)

**Products:** each is linked in section 2.3. **Papers:** each is linked in sections 3.1 and 3.2.

**First-person account:** [Fixing a CIBIL Score Disaster with AI](https://mrkaran.dev/posts/fixing-cibil-with-ai/), December 2025

# 6. What could not be found or verified

- **How common errors are on Indian credit reports.** No study was found. This is the biggest unknown.
- **RBI's Ombudsman report itself** was not opened. Its figures come from two articles about it.
- **CIBIL's and CRIF's own websites** refused automated reading, so their details come from earlier notes.
- **CIBIL's factor weights** are not published. Percentages on blogs are guesses.
- **Links that could not be checked automatically:** the FTC page on Credit Karma (it returned "not found" to an automated check), GitHub, Wiley, CNBC and the Cyril Amarchand article. They come from the earlier files, so open them yourself before quoting them.
- **User complaints** come mostly from the earlier files. They show that a complaint exists, not how common it is.
- **Fines on CRIF and Equifax** were seen only in secondary sources.
- **Equifax's patent** (US11900294B2 in the earlier files) could not be opened.
- **"No product found"** means none turned up in these searches. It is not proof that none exists. Paid and invite-only tools could easily be missed.
- **Where sources disagreed:** reporting dates (RBI's current text beats older articles) and user numbers (two figures from the same company, both shown).
