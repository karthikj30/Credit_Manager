# CreditManager: submission summary

**Task:** Create a solution that helps users improve their credit score.

**Live app:** https://creditmanager.vercel.app
**Code:** https://github.com/karthikj30/Credit_Manager

![CreditManager's payment plan: score dial, three routes and the road to 750](images/plan.png)

## In short

Most credit apps show a score and general tips. CreditManager gives a person their next step:

1. **Fix my report.** Reads a CIBIL, Experian, Equifax or CRIF report inside the browser, finds entries that break reporting rules or disagree between bureaus, writes the complaint and tracks RBI's 30-day deadline.
2. **Plan my payments.** Shows what is holding the score back, then which bill to pay, how much and on which day, using only money the person can spare.
3. **See ahead.** Moves the credit file forward month by month, shows what real people with that file score, and picks the best dates to apply for a loan. It also checks whether moving a loan saves money after fees.
4. **Compare banks.** Shows how one score gets a different published rate at four banks, what a better score would save each month, and the score after which going higher adds little.

## How it works

React and TypeScript, with no server. Nothing the user enters leaves the browser. The score model is gradient boosted trees, trained in Python on a [public dataset](../data/README.md) of Indian borrowers and shipped as a small table. The planning uses dynamic programming, beam search, the Hungarian algorithm, a knapsack with Pareto pruning, a sweep line and binary search.

## What was measured

- The score range held 79.6% of 9,128 people the model had never seen. The aim was 80%.
- With two bureaus' reports, it caught 96 to 100% of eight kinds of planted mistake, with no false alarms. Those reports were computer-made.

## What it cannot claim yet

- Every score shown is an estimate. Bureaus do not publish their formulas.
- No borrower has used it over time, so there is no proof yet that it raises a score.
- Bank rates were copied by hand on 23 December 2026 and are not live.
- The dataset's origin could not be confirmed.

**Next step:** a small pilot with real users, comparing the forecast with their real score each month.

Built with help from an AI coding assistant.
