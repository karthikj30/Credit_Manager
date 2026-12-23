# Interview guide

## The pitch, in 30 seconds

> Every credit app tells you your score. But sometimes the report itself is wrong: a loan you closed still shows as open, or a stranger's loan is in your file. Raasta reads your report in the browser, compares bureaus to find the contradictions, writes the complaint, and tracks the ₹100 a day RBI says you are owed if they are late. Then it plans what you really owe, using only money you can spare.

## A 4-minute demo

1. **Press "Try it with two demo reports".** Say clearly that this is a made-up person, but the PDFs go through the real reader.
2. **Birth dates.** The two bureaus disagree. Press "Yes, it is wrong" on the CIBIL one. This check exists because [one writer's wrong birth date](https://mrkaran.dev/posts/fixing-cibil-with-ai/) pulled a stranger's loans into their file.
3. **The Sahyadri loan.** Experian says closed, CIBIL says open. Neither report shows the mistake alone. Press "Write the complaint" and show the proof and the rule. Then "I sent it, start the clock".
4. **Press "Skip ahead a month".** The next report shows it was fixed, and what is owed for being a day late. The score change here is invented for the demo, so say so.
5. **Press "Make my plan".** The balances come from the report. Show the balance line staying above the cushion.
6. **"What real borrowers show".** Patterns from 51,336 real Indian borrowers.

If you have your own report, try it at home first. Do not show a real person's report in an interview.

## The data structures and algorithms

**Row and column rebuilding.** A PDF is only text at positions. We sort the pieces into rows, join the ones that touch, then find labels such as "Current Balance" and take the value beside or below. That is why one reader handles different layouts.

**Edit distance.** "HDFC BANK LTD" and "Hdfc Bank" are the same lender. We clean the names, then count the letter changes between them, keeping only two rows of the table.

**Hungarian algorithm.** Each account at one bureau must pair with at most one at the other. Taking the best match one at a time can steal a partner another account needed. This finds the best pairing overall in O(n³). The tests compare it with trying every pairing.

**Suffix minimum and binary search.** "How much can I spend today?" is the lowest balance on any later day, minus the cushion. One backward pass answers it for every day. That list never goes down, so the first safe day is found by halving.

**Topological sort.** Some steps need others first. It gives a valid order and catches loops.

**Knapsack with Pareto pruning.** Five cards with seven payment sizes give 16,807 combinations a month. We add one card at a time and drop any split that another beats on cost, score and interest.

**Layered graph with beam search.** Each month is a layer. We merge similar states and keep the best 40 on each of four rankings.

**Bayesian update.** Formulas that predicted your real score well gain weight.

## Hard questions

**"Is this just synthetic data?"**
The tool works on your own report, not on sample data. The rules come from RBI and the lenders' reporting format. The starting weights come from 51,336 real borrowers. The demo person and the error test are made up, and I say so.

**"Have you tested it on real reports?"**
On a published CIBIL sample layout, which it reads exactly, and on demos I made. Not on many current reports. That is the first thing I would do next, with people's consent.

**"What if it reads something wrong?"**
Everything it read is on the page and can be corrected. It never sends anything itself; you check the letter and send it.

**"Doesn't this already exist?"**
Parts do. Credit Sesame compares bureaus in the US. SahiSujhav writes letters in India if you type in the details. GoCredit claims error detection. I found no Indian product that compares bureaus, writes the complaint and follows the deadline.

**"Why not just paste the report into ChatGPT?"**
People do, and it can help. But it means giving your full financial history to another company, it can invent details, and it does not track deadlines. These checks give the same answer every time and can be tested.

**"How do I know my report isn't uploaded?"**
The page carries a browser rule, `connect-src 'none'`, that blocks all outgoing data requests. Open the network tab and look. Only the page itself and its fonts are downloaded.

**"What did your own testing find?"**
A real bug. CIBIL prints "NOT DISCLOSED" instead of some account numbers, and my matcher treated the last letters as digits. It caused 2,754 false alarms in 11,068 accounts. Now there are none.

**"Is the planner better than paying the smallest card first?"**
Slightly: about 3 points at the end, in my own simulation. The bigger value is that it is affordable and dated.

**"The real data says card use barely matters. Why do you still use it?"**
CIBIL says it matters, and only 7% of those people had card data. I lowered its weight and show the disagreement in the app.

**"How would it make money?"**
Not from loans, because new applications can hurt the user. A small subscription, employers, or banks that want cleaner data.

**"Did you use AI to build it?"**
Answer honestly. Then explain a part in your own words, such as why comparing two reports beats checking one.

## Know the limits

- It helps most when a report has mistakes. How common they are in India is not published.
- A wrong balance is not detected.
- A correction does not promise a higher score.
- "Points" for each step are the loss if you skip only that step. They do not add up.
