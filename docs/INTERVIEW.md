# Interview guide

## The pitch, in 30 seconds

> Credit apps tell you your score. They don't tell you what to do with the ₹30,000 you have left this month. Raasta works like Google Maps for your score: you give it your cards, bills and target, and it gives you a route with amounts and dates you can afford. The bureau's formula is secret, so it doesn't pretend to know it. It plans with 300 possible formulas, shows a range, and learns from your real score every month.

## A 4-minute demo

Plans start from the day you open the app, so dates and step counts will differ a little. Run through it once on the day.

1. **Ananya.** Read the headline, then the road. The grey line is paying only minimums.
2. **What to do.** Show the first payment: the amount, the date it is safe to pay, and the bureau snapshot it will be in. Point at the balance line staying above the cushion.
3. **Press "Too much for me".** The route is recalculated. Press Undo.
4. **Switch routes.** Compare fastest with fewest steps: about half the steps for a slightly later date.
5. **Meera.** One card, always paid, still 68% full in the bureau's eyes. Paying the same money *before* the snapshot is what moves the score.
6. **Check in.** Go back to Ananya and enter 712. The range narrows. Then enter 560: Raasta says something new may be on the report.
7. **"Is it better than a simple rule?"** Show it yourself, before they ask.

## The data structures and algorithms

**Suffix minimum.** "How much can I spend today?" is the lowest balance on any later day, minus the cushion. One pass from the end gives every day's answer.

**Binary search.** That array never goes down as days pass, so the first day a payment is safe can be found by halving.

**Topological sort.** Some steps need others first: clear the overdue bill, then deal with the settled loan. Kahn's algorithm gives a valid order and catches circular dependencies.

**Knapsack with Pareto pruning.** Each card has about 7 useful payment sizes, so 5 cards give 7^5 = 16,807 combinations every month. We add one card at a time and drop any split that costs as much as another and is no better on score or interest.

**Layered graph with beam search.** Each month is a layer, each financial state a node, each decision an edge. Similar states are merged with a hash map. We keep the best 40 on each of four rankings, so a state that looks poor now but has low debt survives.

**Bayesian update.** Every formula predicted a score. When the real one arrives, formulas that were close gain weight.

## Hard questions

**"You don't know CIBIL's formula. Isn't this made up?"**
The weights are assumptions, and the app says so. That is why it shows a range and learns. The advice itself (clear overdue bills, lower card use, avoid new applications) follows factors CIBIL names publicly.

**"Is your algorithm really better than paying the smallest card first?"**
Only slightly: about 4 points at the end on average, in our own simulation. The bigger value is that it is affordable, dated and adjusts. I measured this rather than assume it.

**"Did 300 formulas give better plans than one?"**
No. I tested it and the difference was zero on average. They give an honest range and make learning possible.

**"Why not Dijkstra or full dynamic programming?"**
Balances and cash are continuous and there are several goals, so the number of states explodes. Beam search gives up a guarantee for speed. Against brute force on small cases it matched 24 of 25.

**"Why no AI chatbot?"**
A wrong number here costs someone money. This planner is repeatable and testable. A language model could later explain the plan, but should not choose the amounts.

**"How would it make money?"**
Not from loan commissions, because more applications can hurt the user's score. Options: a small subscription, employers offering it as a benefit, or banks paying to help existing customers recover.

**"What would you build next?"**
Fetch reports with the user's consent, then run a trial with real users: does the forecast range contain the real score as often as it claims?

## Things to know before you present

- "Points" for each step are the loss if you skip only that step. They do not add up to the total.
- The learning test uses hidden formulas from the same family as ours. A real bureau's formula may be outside it. The "almost no formula explains that" warning exists for that case.
- Until July 2026, reporting was every 15 days. Many websites still say so.
