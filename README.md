# CreditManager

**Find the mistakes on your credit report, get them fixed, then plan the rest.**

Open the PDF report from CIBIL, Experian, Equifax or CRIF High Mark. CreditManager checks it against the rules lenders must follow, compares bureaus with each other, writes the complaint, and tracks the ₹100 a day you are owed when a fix is late. For what you really owe, it plans which bill to pay, how much and on which day, using only money you can spare.

The report is read inside your browser. The published page is locked so that it cannot send data anywhere. The one request it makes is for the banks' public rates, and that carries nothing about you.

**Live app:** https://creditmanager.vercel.app

[![CreditManager's home page: open a credit report, with two cards showing how bureaus can disagree about one loan](docs/images/fix-my-report.png)](https://creditmanager.vercel.app)

The newest part, **See ahead**, turns research ideas into something you can use: it ages your credit file month by month and reads what real Indian borrowers with that file score. Then it picks the best dates to apply for things.

No report at hand? Press **Try it with two demo reports**. They are PDFs about a made-up person and go through the same reader as a real file.

## A quick tour

Everyone in these pictures is made up.

### 1. Fix my report

CreditManager lists what looks wrong, with the proof from each bureau and the rule it breaks.

![Three wrong entries. In the first, Experian says a loan is closed and CIBIL says it is open with ₹18,250 owed](docs/images/mistakes.png)

One press writes the complaint. Sending it starts the 30-day clock.

![A complaint letter to CIBIL, filled in with the report number, the lender and the evidence](docs/images/complaint.png)

### 2. Plan my payments

Pick the fastest, cheapest or simplest route to the target score.

![A score dial at 668, three routes to choose from, and a forecast reaching 777 in July, drawn as milestones on a road](docs/images/plan.png)

Your own cards show how full they are now and after this month's steps. Press one to turn it over.

![Three credit cards. One is turned over, showing its due date, least payment and interest](docs/images/cards.png)

Each step says what to pay, on which day, and when the bureau will see it.

![The steps for one month, under a chart of the bank balance that stays above the ₹10,000 cushion](docs/images/steps.png)

**Predictions** shows the chance of reaching the target by each date, how fast the card debt falls, and what the new score could do for a home loan.

![Bars showing the chance of reaching 750 growing to 76% by July, card debt falling to zero, and a home loan rate going from 9.60% to 8.00%](docs/images/predictions.png)

**Calendar** puts every bill, step and bureau snapshot on one page, with the bank balance for the day you press.

![January 2027 as a calendar with coloured dots for money in, bills, plan steps and bureau snapshots](docs/images/calendar.png)

**Shock test** asks what happens if life goes wrong. It lives through 1,000 made-up futures with surprise bills and finds how much to keep aside.

![62 of 100 futures pay every bill. Keeping ₹31,000 aside raises that to 90 in 100](docs/images/shock-test.png)

**Download as a PDF** gives the whole plan on paper: chart, steps to tick, due dates and bank rates. It is made in the browser.

![Three printed pages of the sample plan](docs/images/pdf.png)

### 3. See ahead

What real people with the same file score, how that changes month by month, and when to apply.

![People with this file typically score 678. A chart shows the next 12 months with two good dates to apply](docs/images/see-ahead.png)

### 4. Compare banks

The same score gets a different rate at each bank. Slide the score and the bank cards change places. The chart shows where a better score saves money, and where it stops mattering.

![At 668 the cheapest published home loan is 9.60%. Six bank cards are stacked from cheapest to dearest, above a chart of rate by score](docs/images/banks.png)

**Rates are live.** A small function reads the tables from seven banks' own pages and shares one copy for up to 6 hours. If a page cannot be read, or its numbers make no sense, the app uses the copy saved on 23 December 2026 and says so. These are published rates, not offers.

**Apply now, or wait?** joins the score forecast to the banks' tables. It compares borrowing today, waiting, and borrowing today then moving the loan, and counts what waiting costs in rent.

![Borrow now, then move to a lower rate around 5 July, with bars comparing waiting and moving for each month](docs/images/apply-or-wait.png)

### On a phone, and in the dark

![Three phone screens: two bureau reports as cards, the score dial, and six banks as a stack of cards](docs/images/phone.png)

![Two opened reports, shown as cards in a wallet, in dark mode](docs/images/dark.png)

## Why this problem

- [35.8% of credit-report complaints](https://factly.in/loans-accounted-for-nearly-one-in-three-rbi-ombudsman-complaints/) in RBI's 2025-26 Ombudsman sample were about closed loans or cards still shown as open.
- In a [US government study](https://ago.vermont.gov/sites/ago/files/wp-content/uploads/2018/02/2012-12-FTC-FACTA-report.pdf), 129 of 1,001 people saw their score change after disputing mistakes.
- [RBI's rules](https://www.rbi.org.in/Scripts/NotificationUser.aspx?Id=12554) give a 30-day deadline and ₹100 a day after it. In August 2026 it [fined CIBIL ₹26.8 lakh](https://www.rbi.org.in/scripts/BS_PressReleaseDisplay.aspx?prid=63520) for paying that late.

For a short summary, see [docs/SUBMISSION.md](docs/SUBMISSION.md), or the 14 slides in [docs/CreditManager-presentation.pdf](docs/CreditManager-presentation.pdf). The research behind the choice, covering 24 products and 31 papers, is in [docs/RESEARCH.md](docs/RESEARCH.md).

## How it works

```mermaid
flowchart LR
  A[Report PDFs] --> B[Read them<br/>in the browser]
  B --> C[Check each entry<br/>against lenders' rules]
  B --> D[Match accounts<br/>across bureaus]
  D --> E[Find contradictions]
  C --> F[You confirm<br/>what is wrong]
  E --> F
  F --> G[Complaint letter]
  G --> H[30-day clock<br/>₹100 a day after]
  H --> I[Next report shows<br/>if it was fixed]
  I --> B
  B --> L[See ahead: age the file,<br/>read real people's scores]
  L --> M[Best dates to apply]
  F --> J[Payment plan from<br/>your real balances]
  J --> K[Enter your new score<br/>and the plan adjusts]
  J --> N[Shock test: 1,000 futures,<br/>smallest safe cushion]
  O[Banks' own rate pages] --> P[Rate reader<br/>one small function]
  P --> Q[Apply now, wait,<br/>or move later?]
  J --> Q
```

| Step | Idea | Code |
|---|---|---|
| Read any bureau's layout | Rebuild rows and columns from text positions, then look for labels instead of fixed places | `src/report/parse.ts` |
| Same lender, different spelling | Edit distance with two rolling rows | `src/report/match.ts` |
| Pair up accounts across bureaus | Hungarian algorithm, O(n³): the best overall pairing, not the first good match | `src/report/match.ts` |
| Find mistakes | 23 checks, each with its proof and its rule | `src/report/audit.ts` |
| Letters, clock and reminders | RBI's 21 and 30 days, ₹100 a day | `src/report/claims.ts` |
| Safe to spend each day | Suffix minimum, then binary search | `src/engine/cashflow.ts` |
| Order one-off tasks | Topological sort | `src/engine/tasks.ts` |
| Split money over cards | Knapsack with Pareto pruning | `src/engine/split.ts` |
| Plan several months | Layered graph with beam search | `src/engine/planner.ts` |
| Age a file and read real scores | Exact ageing rules, then a table learned from 44,990 people | `src/engine/future.ts` |
| Pick dates to apply | Dynamic programming over a 12-bit history, with a binary search on the answer | `src/engine/future.ts` |
| Cheapest bank at every score | Sweep line over the banks' score cut-offs, and binary search in one bank's table | `src/engine/banks.ts` |
| Survive bad months | Monte Carlo over 1,000 futures that all cushions share, then binary search for the smallest safe one | `src/engine/shock.ts` |
| Apply now, wait or move | Expected cost over 300 formulas, with binary search on the rate ladder | `src/engine/when.ts` |
| Live bank rates | One reader per bank, and a check that scores rise and rates do not | `api/rates.js` |
| Plan as a PDF | A small PDF writer, no library | `src/pdf/writer.ts` |
| Learn from real scores | Bayesian update over 300 possible formulas | `src/engine/formulas.ts` |

These are well-known algorithms, each chosen for a reason. The date picker, the card split, the account matching, the cushion search and the bank comparison are tested against trying every possibility on small cases. The planner's beam search is approximate, so a test checks that it stays within 2 points of the best path.

## What is new here

Checked on 23 December 2026. "Not found" means it did not turn up in a search, not that it cannot exist.

| Part | Already in India? |
|---|---|
| Ageing a credit file and reading what real borrowers with it score, with a checked range | **Not found** |
| Best dates to apply for several loans or cards | **Not found** |
| Comparing two bureaus' reports to prove a mistake | **Not found as a tool** |
| Testing a payment plan against surprise bills, and finding the cushion that keeps it safe | **Not found** |
| Joining a score forecast to banks' rates to say apply now, wait, or move later | **Not found** |
| Counting the ₹100 a day you are owed | **Not found as a tool** |
| Reading the report without uploading it | **Not found** |
| Finding mistakes on one report, and writing the letter | Yes |
| "What if" score simulator | Yes, common |

In the US, Equifax Optimal Path also learns from similar people and Credit Sesame compares bureaus. The sources are in [docs/RESEARCH.md](docs/RESEARCH.md), section 4.5.

## Data

The training data is in [`data/`](data/README.md): 51,336 real Indian borrowers and their scores, from a [public Kaggle dataset](https://www.kaggle.com/datasets/saurabhbadole/leading-indian-bank-and-cibil-real-world-dataset). That page explains the columns used, the licence, and what could not be checked. Running the two training scripts on it gives exactly the tables in the app.

## Also in the app

| Tool | What it does |
|---|---|
| What is holding your score back | Five reasons, in points, averaged over 300 possible formulas |
| What if? | Combines changes, such as paying cards down or missing a payment, and shows a range |
| Got extra money? | Splits a bonus over overdue bills and cards for the most points |
| Is it worth moving your loan? | Savings after fees, and a letter asking your own lender to match the rate |
| Before you pay | Checklist and letter to turn a Settled loan into Closed |
| Calendar | Every plan step, card minimum and EMI, and a free report from a different bureau every 3 months |
| Backup | Saves everything to one file and opens it again |

There is no AI chat, on purpose. It would send financial details to another company, and CreditManager's promise is that nothing leaves the browser.

## Does it work?

### Finding mistakes

`npm run bench:audit` makes 1,000 pairs of clean reports, plants one mistake in each, and counts what is caught.

| Mistake planted | One report | Two bureaus |
|---|:-:|:-:|
| Paid-off loan still open, with a balance | 0% | **96%** |
| Paid-off loan still open, zero balance | 100% | 100% |
| One false late mark | 3% | **99%** |
| A stranger's unpaid loan | 0% | **100%** |
| Marked "Settled" though fully paid | 100% | 100% |
| Card limit too low | 0% | **100%** |
| Same loan listed twice | 100% | 100% |
| Not updated for three months | 100% | 100% |
| Balance 20% too high | 0% | 0% |

- **Two reports are far better than one.** Several of the worst mistakes are invisible until you compare bureaus.
- **No false alarms** on 11,068 clean accounts. These reports are generated, so real ones will be messier.
- **A wrong balance is missed**, because bureaus update on different days and honest balances differ. CreditManager shows every number so you can check it.

### Seeing ahead

This joins three research ideas: [advice that follows real people](https://arxiv.org/abs/1909.09369), [advice that respects time](https://arxiv.org/abs/2410.08007) and [ranges with a checked success rate](https://arxiv.org/abs/1905.03222). We found no app in India that does this. The closest product is Equifax Optimal Path in the US, which also learns from similar consumers.

`scripts/fit_future.py` learns from 44,990 real borrowers. On 9,128 people it had never seen:

| Check | Result |
|---|---|
| Real scores inside the 8-in-10 range | **79.6%** |
| Average miss | **8.5 points**, against 15.3 for giving everyone the same number |
| Fewer recent applications, all else the same | +19.9 points; still +18.7 among people of similar age, income, job tenure and number of accounts |
| Textbook "copy the nearest better person" advice that is impossible within a year | **28%** |

`npm run bench:future` plans 1 to 4 smaller applications before a main loan for 1,000 files. Typical score when applying:

| Plan | Main loan | Weakest smaller application |
|---|---|---|
| **CreditManager** | **690.3** | **681.2** |
| One a month from today | 690.4 | 672.9 |
| One every 3 months | 688.3 | 677.9 |
| All just before the main loan | 676.6 | 680.5 |

Scores come from our own table, so this tests the timing, not real-world gains.

**A trap in the data:** people last late 2 to 3 years ago score lower (664) than people late in the last 3 months (678). Copying that pattern would give backwards advice, so the app never promises points for an old late payment fading.

### Real data

The starting weights use a [public data set of 51,336 Indian borrowers](https://www.kaggle.com/datasets/saurabhbadole/leading-indian-bank-and-cibil-real-world-dataset) with their scores. With five facts, a simple model misses a real score by 7 points on average, against 14.9 for guessing the average. It compares different people at one moment, so it cannot prove what an action will do. The bank is not named and the origin could not be checked. See [`data/`](data/README.md).

### Surviving bad months

`npm run bench:shock` puts sample people through 1,000 futures with two surprise bills a year, each around 15% of salary. The share where every bill, EMI and minimum still gets paid:

| Person | Every step, no matter what | Pausing extras when money is tight | With the suggested cushion |
|---|:-:|:-:|:-:|
| Karthik, three nearly full cards | 52% | 62% | **90%**, by keeping ₹31,000 aside |
| Someone with a late payment | 58% | 61% | **90%**, by keeping ₹21,500 aside |
| Someone new to credit | 99% | 99% | no extra cushion needed |

The surprises are assumptions that the user can change, not data about real people.

### Planning payments

`npm run bench` plans for 200 random borrowers. Scores come from our own formulas, so this tests the planner, **not** real-world gains.

| Strategy | Score after 2 months | Final score | Interest |
|---|---|---|---|
| **CreditManager, fastest** | **690.6** | **731.3** | ₹16,889 |
| **CreditManager, cheapest** | 685.3 | 724.3 | **₹15,762** |
| Smallest balance first | 688.9 | 728.5 | ₹16,862 |
| Split by balance | 688.1 | 728.1 | ₹16,783 |
| Highest interest first | 687.3 | 727.6 | ₹16,137 |
| Pay only the minimums | 646.8 | 657.9 | ₹40,246 |

It ends about 73 points above paying minimums, but only about 3 above a good simple rule. The value is a steady plan that never touches the rent.

## Limits

- **Not yet tried on many real reports.** It reads a published CIBIL sample layout and our own demos in two layouts. Current reports from all four bureaus may differ, so everything it reads is shown for you to correct.
- Scans and photos cannot be read, only original PDFs.
- It cannot know whether an account is yours. It asks.
- A letter does not guarantee a correction, and a correction does not guarantee a higher score.
- See ahead compares many people at one moment, not the same people over time. Only following real users can prove a forecast.
- Score forecasts are estimates, not CIBIL, Experian, Equifax or CRIF scores. No bureau publishes its formula.
- Compare banks covers the seven banks found whose published tables tie a rate to a score. SBI does this only for car loans. HDFC, Axis and others give only a range, and 11 banks' pages would not open. A bank also looks at income, job and property.
- Apply now or wait assumes today's rates stay the same. Rates move, and a bank can refuse.
- This is not legal advice.

## Run it

```bash
npm install
```

```bash
npm run dev
```

`npm test` runs the tests. `npm run build:single` writes the whole app to one file, `dist-single/index.html`, which opens with a double-click.

## Sources

- [RBI: credit reporting directions](https://www.rbi.org.in/Scripts/NotificationUser.aspx?Id=13154&Mode=0) and [compensation for late corrections](https://www.rbi.org.in/Scripts/NotificationUser.aspx?Id=12554)
- [Lenders' reporting format, version 3.73](https://www.experian.in/wp-content/uploads/sites/27/2025/05/Uniform-Credit-Reporting-Format-Consumer-Repository.pdf)
- [One person's CIBIL mix-up](https://mrkaran.dev/posts/fixing-cibil-with-ai/), the reason for the birth-date check
- Bank rates: [Union Bank of India](https://www.unionbankofindia.bank.in/pdf/retail_roi.pdf), [Punjab National Bank](https://pnb.bank.in/Retail-Advances-interst-rate-on-advances-linked-to-mclr.html), [UCO Bank](https://www.uco.bank.in/en/web/guest/repo), [ICICI Bank](https://www.icicibank.com/personal-banking/loans/home-loan/interest-rates), [Punjab & Sind Bank](https://punjabandsind.bank.in/content/prlr), [Indian Overseas Bank](https://www.iob.bank.in/en/lending-interest-rates), [State Bank of India](https://sbi.bank.in/web/interest-rates/interest-rates/loan-schemes-interest-rates/auto-loans)
- Shock test ideas: [durable recourse](https://arxiv.org/abs/2509.22102), [paycheck optimisation](https://arxiv.org/abs/2403.06011)
- Planning ideas: [Equifax Optimal Path](https://developer.equifax.com/products/apiproducts/optimal-path), [GAM Coach](https://arxiv.org/abs/2302.14165), [Synthesizing Action Sequences](https://arxiv.org/abs/1910.00057)
