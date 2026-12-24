# CreditManager: submission summary

**Task:** Create a solution that helps users improve their credit score.

**Live app:** https://creditmanager.vercel.app
**Code:** https://github.com/karthikj30/Credit_Manager
**Slides:** [CreditManager-presentation.pdf](CreditManager-presentation.pdf)

![CreditManager's dashboard: score dial, key numbers, the road to 750 and the best steps this month](images/dashboard.png)

## In short

Most credit apps show a score and general tips. CreditManager gives a person their next step:

1. **Fix my report.** Reads a CIBIL, Experian, Equifax or CRIF report inside the browser, finds entries that break reporting rules or disagree between bureaus, writes the complaint and tracks RBI's 30-day deadline.
2. **Action plan.** Shows what is holding the score back, then which bill to pay, how much and on which day, using only money the person can spare. It shows where each point comes from, and prints as a PDF with charts.
3. **See ahead.** Moves the credit file forward month by month, shows what real people with that file score, and picks the best dates to apply for a loan. A time machine and a map of futures show what waiting or applying would do. It also checks whether moving a loan saves money after fees.
4. **Compare banks.** Reads live rates from seven banks' own pages, shows how one score gets a different rate at each, and says whether to apply now, wait, or borrow now and move the loan later.
5. **Room above the target.** Works out how far above 750 to aim, so that one application or one expensive month does not undo the work.
6. **Shock test.** Puts the payment plan through 1,000 possible futures with surprise bills and finds how much to keep aside so that no payment is missed.
7. **What if.** Sliders show how paying, waiting or applying would move the score, and why.
8. **Ask AI.** A chatbot in the corner of every page. Four specialist agents answer in English, Hindi or Hinglish. The app's own code does every sum, and a checker drops any sentence with a number it does not know.

## How it works

![Architecture in five coloured lanes](images/architecture.svg)

React and TypeScript, running in the browser. The report file never leaves it. One small server function reads the banks' public rate pages and receives no user data. Another passes AI questions to an open model at Groq, after the user agrees and with private words hidden. Sign-in uses Clerk and is optional. A short form asks for the person's own details, and a tour shows them around. The score model is gradient boosted trees, trained in Python on a [public dataset](../data/README.md) of Indian borrowers and shipped as a small table. The planning uses dynamic programming, beam search, the Hungarian algorithm, a knapsack with Pareto pruning, a sweep line, Shapley values, Monte Carlo simulation and binary search.

## What was measured

- The score range held 79.6% of 9,128 people the model had never seen. The aim was 80%.
- With two bureaus' reports, it caught 96 to 100% of eight kinds of planted mistake, with no false alarms. Those reports were computer-made.
- On 15 new questions, the AI helper understood the kind of question 15 times out of 15, and picked the right tool 10 times out of 12.

## What it cannot claim yet

- Every score shown is an estimate. Bureaus do not publish their formulas.
- No borrower has used it over time, so there is no proof yet that it raises a score.
- Only seven banks were found that publish a rate for each score. The rest give a range or could not be read.
- The surprise bills in the shock test are assumptions, not data about real people.
- The dataset's origin could not be confirmed.
- The AI test is small. The checker catches wrong numbers, not every wrong sentence.

**Next step:** a small pilot with real users, comparing the forecast with their real score each month.

Built with help from an AI coding assistant.
