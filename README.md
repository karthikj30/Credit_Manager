# Raasta

**Find the mistakes on your credit report, get them fixed, then plan the rest.** *Raasta* means "path" in Hindi.

Open the PDF report from CIBIL, Experian, Equifax or CRIF High Mark. Raasta checks it against the rules lenders must follow, compares bureaus with each other, writes the complaint, and tracks the ₹100 a day you are owed when a fix is late. For what you really owe, it plans which bill to pay, how much and on which day, using only money you can spare.

The report is read inside your browser. The published page is locked so that it cannot send data anywhere.

**Live app:** https://raasta-credit.vercel.app

No report at hand? Press **Try it with two demo reports**. They are PDFs about a made-up person and go through the same reader as a real file.

## Why this problem

- [35.8% of credit-report complaints](https://factly.in/loans-accounted-for-nearly-one-in-three-rbi-ombudsman-complaints/) in RBI's 2025-26 Ombudsman sample were about closed loans or cards still shown as open.
- In a [US government study](https://ago.vermont.gov/sites/ago/files/wp-content/uploads/2018/02/2012-12-FTC-FACTA-report.pdf), 129 of 1,001 people saw their score change after disputing mistakes.
- [RBI's rules](https://www.rbi.org.in/Scripts/NotificationUser.aspx?Id=12554) give a 30-day deadline and ₹100 a day after it. In August 2026 it [fined CIBIL ₹26.8 lakh](https://www.rbi.org.in/scripts/BS_PressReleaseDisplay.aspx?prid=63520) for paying that late.

The research behind the choice, covering 24 products and 31 papers, is in [docs/RESEARCH.md](docs/RESEARCH.md).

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
  F --> J[Payment plan from<br/>your real balances]
  J --> K[Enter your new score<br/>and the plan adjusts]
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
| Learn from real scores | Bayesian update over 300 possible formulas | `src/engine/formulas.ts` |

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
- **A wrong balance is missed**, because bureaus update on different days and honest balances differ. Raasta shows every number so you can check it.

### Real data

The starting weights use a [public data set of 51,336 Indian borrowers](https://www.kaggle.com/datasets/saurabhbadole/leading-indian-bank-and-cibil-real-world-dataset) with their scores. With five facts, a simple model misses a real score by 7 points on average, against 14.9 for guessing the average. It compares different people at one moment, so it cannot prove what an action will do. The bank is not named and the origin could not be checked. `scripts/fit_real_data.py` reproduces it.

### Planning payments

`npm run bench` plans for 200 random borrowers. Scores come from our own formulas, so this tests the planner, **not** real-world gains.

| Strategy | Score after 2 months | Final score | Interest |
|---|---|---|---|
| **Raasta, fastest** | **689.9** | **730.6** | ₹16,884 |
| **Raasta, cheapest** | 684.6 | 723.6 | **₹15,762** |
| Smallest balance first | 688.2 | 727.9 | ₹16,862 |
| Split by balance | 687.4 | 727.5 | ₹16,783 |
| Highest interest first | 686.6 | 726.9 | ₹16,137 |
| Pay only the minimums | 646.0 | 657.2 | ₹40,246 |

It ends about 73 points above paying minimums, but only about 3 above a good simple rule. The value is a steady plan that never touches the rent.

## Limits

- **Not yet tried on many real reports.** It reads a published CIBIL sample layout and our own demos in two layouts. Current reports from all four bureaus may differ, so everything it reads is shown for you to correct.
- Scans and photos cannot be read, only original PDFs.
- It cannot know whether an account is yours. It asks.
- A letter does not guarantee a correction, and a correction does not guarantee a higher score.
- Score forecasts are estimates, not CIBIL, Experian, Equifax or CRIF scores. No bureau publishes its formula.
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
- Planning ideas: [Equifax Optimal Path](https://developer.equifax.com/products/apiproducts/optimal-path), [GAM Coach](https://arxiv.org/abs/2302.14165), [Synthesizing Action Sequences](https://arxiv.org/abs/1910.00057)
