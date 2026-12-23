# Raasta

**A route planner for your credit score.** *Raasta* means "path" in Hindi.

Most credit apps in India show you a score and say "use less of your limit". Raasta tells you which bill to pay, how much, and on which day, using only money you can spare. It then compares its forecast with your real score each month and adjusts.

Everything runs in the browser. There is no server, no login, and no loan offers.

**Live app:** https://raasta-credit.vercel.app

## Try it

```bash
npm install
npm run dev
```

`npm run build` writes the whole app to one file, `dist/index.html`, which opens with a double-click.

## What is different about it

| Common problem | What Raasta does |
|---|---|
| "Pay ₹45,000 to cut utilisation" ignores rent and salary day | Finds what you can safely spend on each day, looking ahead to the end of the plan |
| Advice ignores when lenders report | Dates each payment around the reporting days RBI set from July 2026: the 9th, 16th, 23rd and month end |
| Apps show one exact number, though the bureau's formula is secret | Plans with 300 plausible formulas, shows a range, and learns from each real score |
| Advice you cannot follow | Press "I can't do this" or "Too much for me" and the route is recalculated |
| Apps earn by selling loans | Suggests one product only, a deposit-backed card, and never to someone with a loan or overdue bill |

## How it works

```mermaid
flowchart LR
  A[Your cards, loans,<br/>bills and income] --> B[Safe to spend<br/>suffix minimum]
  A --> C[Order the one-off tasks<br/>topological sort]
  B --> D[Split money over cards<br/>Pareto knapsack]
  C --> E
  D --> E[Search month by month<br/>layered graph, beam search]
  F[300 plausible formulas] --> E
  E --> G[Three routes:<br/>fastest, cheapest, fewest steps]
  G --> H[Pick the dates<br/>binary search]
  H --> I[You follow the plan]
  I --> J[Enter your real score]
  J --> K[Update belief in each formula<br/>Bayes' rule]
  K --> F
```

| Step | Idea | Cost | Code |
|---|---|---|---|
| Safe to spend | Suffix minimum over daily cash | O(days) | `src/engine/cashflow.ts` |
| First day a payment is safe | Binary search, since that array never decreases | O(log days) | `src/engine/cashflow.ts` |
| Task order | Kahn's topological sort, with cycle detection | O(tasks + links) | `src/engine/tasks.ts` |
| Split over cards | Multiple-choice knapsack, solved with Nemhauser-Ullmann Pareto pruning | up to 40 splits kept per card | `src/engine/split.ts` |
| Plan across months | Best path in a layered graph; hash map merges similar states, beam search keeps the leaders | up to 160 states a month | `src/engine/planner.ts` |
| Learn from real scores | Bayesian update over the formulas | O(formulas) | `src/engine/formulas.ts` |

## Does it work?

`npm run bench` plans for 200 random borrowers and compares the result with common rules. Scores come from our own formulas, so this tests the planner, **not** real-world score gains.

| Strategy | Score after 2 months | Final score | Interest |
|---|---|---|---|
| **Raasta, fastest** | **697.6** | **737.5** | ₹16,876 |
| **Raasta, cheapest** | 692.1 | 730.2 | **₹15,763** |
| Smallest balance first | 695.3 | 733.9 | ₹16,856 |
| Split by balance | 694.2 | 733.4 | ₹16,777 |
| Highest interest first | 693.2 | 732.7 | ₹16,131 |
| Pay only the minimums | 640.3 | 643.8 | ₹40,246 |

- **The big win is having any steady plan.** It ends about 94 points above paying minimums. The clever split adds about 4 points over a good simple rule.
- **The search is close to perfect.** On 25 small cases it matched brute force 24 times.
- **Using 300 formulas did not make better plans** than trusting one (0.0 points on average). Its value is an honest range and the ability to learn.
- **Speed:** about 0.14 seconds for a typical plan, and under a second for nearly all.

`npm test` runs 60 tests. One set walks through every day of every route for 33 people and checks that cash never falls below the cushion.

## Limits

- This is not a CIBIL, Experian, Equifax or CRIF score. No bureau publishes its formula, so the factor weights are our assumptions.
- It has not been tested on real borrowers.
- You type in your details. A real product would fetch the report with consent.
- The minimum payment is assumed to be 5% of the balance. GST and late fees are not included.

## Sources

- RBI: [reporting dates for banks from 1 July 2026](https://www.rbi.org.in/Scripts/NotificationUser.aspx?Id=13180&Mode=0), including that repayments count in mid-month files
- RBI: [₹100 a day when a correction takes over 30 days](https://www.rbi.org.in/Scripts/NotificationUser.aspx?Id=12554)
- CIBIL: [free yearly report and what affects a score](https://www.cibil.com/freecibilscore)
- CFPB: [credit-builder loans helped people without debt, not those with it](https://www.consumerfinance.gov/data-research/research-reports/targeting-credit-builder-loans/)
- Ideas built on: [Equifax Optimal Path](https://developer.equifax.com/products/apiproducts/optimal-path) (monthly paths), [GAM Coach](https://arxiv.org/abs/2302.14165) (user-set limits), [Synthesizing Action Sequences](https://cdn.aaai.org/ojs/5996/5996-13-9221-1-10-20200513.pdf) (steps with prerequisites)
