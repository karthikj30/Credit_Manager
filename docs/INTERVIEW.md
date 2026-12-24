# Interview guide

## The pitch, in 30 seconds

> Every credit app tells you your score. But sometimes the report itself is wrong: a loan you closed still shows as open, or a stranger's loan is in your file. CreditManager reads your report in the browser, compares bureaus to find the contradictions, writes the complaint, and tracks the ₹100 a day RBI says you are owed if they are late. Then it plans what you really owe, using only money you can spare.

## The new idea, in 30 seconds

> Bureaus keep their formula secret, so score simulators have to guess it. I tried ideas from research papers that I did not find in any Indian app: don't guess the formula. Age the person's credit file forward month by month, then look at what real people with exactly that kind of file score. I learned that from 44,990 Indian borrowers and checked the range on 9,128 others: it held 79.6% of them, and I had aimed for 80%.

**Do not say "nobody has ever done this".** Say: "I did not find it in any Indian app. The closest is Equifax Optimal Path in the US, which also learns from similar consumers. Mine adds exact ageing, a checked range and the best dates to apply."

## Four more ideas to lead with

**Shock test.** "A plan that spends every spare rupee looks best on paper, then one hospital bill makes you miss an EMI. So I put the plan through 1,000 possible futures. For the sample person, every bill gets paid in only 62 of 100. The app finds that keeping ₹31,000 aside raises it to 90." It builds on a paper about [spending a paycheck well](https://arxiv.org/abs/2403.06011), which leaves out surprise bills.

**Room above the target.** "Reaching 750 is not the same as having 750 on the day the bank checks. One more application and one expensive month, and the sample person's chance drops from 76% to 51%. So the app says: aim for about 785." It builds on a paper about [advice that lasts](https://arxiv.org/abs/2509.22102). That paper is about people competing for limited places, so I took the idea, not its method.

**Apply now, or wait?** "Everyone says raise your score first. But waiting costs rent. The app joins the score forecast to seven banks' live rate tables. For the sample person the answer is: borrow now, then move the loan in July." This is the part closest to what Sure does.

**A map of your futures.** "People ask: if I apply for two cards now, how bad is it? I read the answer from real borrowers. One application goes with about 13 fewer points for three months, then 6, then 2. So waiting matters more than how often you applied." It builds on a paper about [advice that follows real people](https://arxiv.org/abs/1909.09369).

I did not find any of the four in an Indian app. Say it that way.

**If they ask for the MVP and USP:** both are at the top of the README. In one line: "The MVP takes one person from a wrong report to a dated plan to a bank. The USP is that it learns from real borrowers and tests its own advice before giving it."

## A 4-minute demo

1. **On the landing page, press "Try the demo without an account"** and show the dashboard. Then open **Fix my report** and press **"Try it with two demo reports".** Say clearly that this is a made-up person, but the PDFs go through the real reader.
2. **Birth dates.** The two bureaus disagree. Press "Yes, it is wrong" on the CIBIL one. This check exists because [one writer's wrong birth date](https://mrkaran.dev/posts/fixing-cibil-with-ai/) pulled a stranger's loans into their file.
3. **The Sahyadri loan.** Experian says closed, CIBIL says open. Neither report shows the mistake alone. Press "Write the complaint" and show the proof and the rule. Then "I sent it, start the clock".
4. **Press "Skip ahead a month".** The next report shows it was fixed, and what is owed for being a day late. The score change here is invented for the demo, so say so.
5. **Press "Make my plan".** The balances come from the report. Press a few days on the calendar and show the balance staying above the money kept aside. Then open **Predictions** and show "Will 750 still hold when you apply?"
6. **Open "See ahead".** Drag the **time machine** and compare waiting with the plan. In the **map of futures**, press "Apply twice, 1 month" and then "Apply twice, 6 months". Then show the typical score for this file and its range. Move the "Main loan" slider and show how the dates to apply change. Compare the table rows: usual habits hurt either the main loan or the smaller ones.
7. **Open "What if"**, move the sliders and let the dial move. Then scroll to **"Is it worth moving your loan?"** Change the cost of moving to ₹5,00,000 and show that CreditManager says no. This is closest to what Sure does.

8. **Open "Compare banks".** Slide the score from 668 to 750 and let the cards change places. Say: "The same score is not worth the same at every bank, and after about 750 going higher saves little."

9. **Scroll to "Apply now, or wait?"** Set the rent to 0 and the answer changes to waiting. Then open the **Shock test** in the action plan and move the surprise bills.

10. **Finish on "Ask AI", the button in the corner.** Ask "I got ₹40,000. Which card first?" and open "How we worked it out". Say: "The AI chose the tool and wrote the sentence. My code did the sum." If the internet or the free limit fails, it still answers from code.

If you have your own report, try it at home first. Do not show a real person's report in an interview.

## The data structures and algorithms

**Ageing with a 12-bit number.** Each bit says "applied that month". Shifting the number by one ages every application at once.

**Dynamic programming plus binary search on the answer.** The question is when to apply for smaller things before a main loan. The state is the month, how many are left, and the 12-bit history. First find the best possible main-loan score. Then binary search the highest bar every smaller application can clear while the main loan stays within 1 point of that. Binary search works because raising the bar only removes choices. The tests compare it with trying every schedule.

**Row and column rebuilding.** A PDF is only text at positions. We sort the pieces into rows, join the ones that touch, then find labels such as "Current Balance" and take the value beside or below. That is why one reader handles different layouts.

**Edit distance.** "HDFC BANK LTD" and "Hdfc Bank" are the same lender. We clean the names, then count the letter changes between them, keeping only two rows of the table.

**Hungarian algorithm.** Each account at one bureau must pair with at most one at the other. Taking the best match one at a time can steal a partner another account needed. This finds the best pairing overall in O(n³). The tests compare it with trying every pairing.

**Suffix minimum and binary search.** "How much can I spend today?" is the lowest balance on any later day, minus the cushion. One backward pass answers it for every day. That list never goes down, so the first safe day is found by halving.

**Topological sort.** Some steps need others first. It gives a valid order and catches loops.

**Knapsack with Pareto pruning.** Five cards with seven payment sizes give 16,807 combinations a month. We add one card at a time and drop any split that another beats on cost, score and interest.

**Layered graph with beam search.** Each month is a layer. We merge similar states and keep the best 40 on each of four rankings.

**Sweep line.** Each bank's rate is a staircase over the score. Put every step of every bank in one sorted list and walk it once. Whenever the cheapest rate drops, that is a score worth aiming for. The tests compare it with asking every bank at every score from 300 to 900.

**Monte Carlo with a binary search.** Draw 1,000 futures once and use the same ones for every cushion. The rule is: pay extra only from money above the cushion. With that rule, a bigger cushion can never leave you with less money on any day, so it can never cause a missed bill. That is why binary search finds the smallest safe cushion. The tests check it against trying many cushions.

**Checking the AI's numbers.** Pull every number out of a sentence, including "2.5 lakh" and Hindi digits, and look it up in the set of numbers our tools produced. If one is missing, the sentence is dropped.

**Weighted quantile.** For each of the 300 formulas, work out how many points two ordinary slips would cost. Sort those losses and walk up until formulas holding 80% of the weight are covered. That loss is the room to keep above the target. The tests check that one point less is not enough.

**Shapley values with a bitmask.** Five reasons change together, so who gets the credit? Put them in every possible order, and give each reason the average of what it adds. Five bits say which reasons have already changed, so there are only 32 cases to work out. The parts always add up to the whole gain, and a test checks that for every route.

**Bayesian update.** Formulas that predicted your real score well gain weight.

## Hard questions

**"Did you read the papers you mention?"**
The notes in `docs/RESEARCH.md` say which ones were read in full and which only as an abstract. Read the main ones yourself before the interview. Start with FACE, Time Can Invalidate Algorithmic Recourse and Durable Recourse, and be ready to explain one in your own words.

**"Did you train the AI?"**
No, and be clear about this. Groq runs open models, and it does not train them. My own trained model is the score model, on 44,990 borrowers. The Groq model reads the question, picks a tool and writes the answer in simple words. I tested it on fixed questions and improved its instructions, which is not training.

**"What are the sub-agents?"**
A lead and four specialists: score, payments, loans and report. Each has its own small set of tools and sees only its own facts. In a full check-up they work at the same time, then the lead says what matters first. A last step in plain code checks the numbers.

**"How do you stop it making things up?"**
It is not allowed to do sums. Every number must come from my tools, and a sentence with any other number is dropped. It can still say something unhelpful in words, so I show how each answer was worked out. On 15 new questions it understood all 15, and picked the right tool for 10 of 12.

**"Why not let the AI do everything?"**
Research says not to. In one [test of banking sums](https://arxiv.org/abs/2602.17072), models got only 6 to 10% of the hardest ones right alone. In [another](https://arxiv.org/abs/2608.26114), agents that left the sums to code scored 90.87%, against 45 to 84% for models working alone with the formulas.

**"Is an AI chat about credit new?"**
No. CRED, Paisabazaar and others in India have one. I do not claim the chat is new. The part I care about is that code checks its numbers.

**"What if the AI service is down?"**
My own code answers in plainer words. The rest of the app does not need the AI at all.

**"Is this just synthetic data?"**
The tool works on your own report, not on sample data. The rules come from RBI and the lenders' reporting format. The starting weights come from 51,336 real borrowers. The demo person and the error test are made up, and I say so.

**"Does See ahead prove my score will rise?"**
No. The data shows different people at one moment, not one person over time. It shows what usually goes with a file like yours. To prove it, I would follow real users for six months and compare.

**"What surprised you in the data?"**
People last late 2 to 3 years ago score lower than people late in the last 3 months: 664 against 678. A simple model would tell you that waiting hurts. It is really about who is left in the data, so I never let the app give points for old late payments. Also, 28% of the textbook "copy the nearest better person" advice was impossible within a year.

**"Where did you get the training data?"**
From Kaggle: "Leading Indian Bank & CIBIL Real-World Dataset", 51,336 borrowers with their scores. It is in the `data/` folder with a page on how I use it. I trained on 60%, used 20% to set the range and tested on the last 20%. The uploader says it came from a leading Indian bank but does not name it, and I could not confirm that. There are no names or phone numbers in it.

**"Is the bank's group on See ahead a real approval rule?"**
It is one unnamed bank's grouping, found in the dataset. The lines at 659, 669 and 701 fit 98.9% of people. It is a guide, not a promise: other banks draw other lines, and even at the top 9% were put in the third group.

**"Is there bias in the model?"**
I left gender, marital status and education out on purpose. That does not prove it is fair: 88% of the people in the data are men, so it may fit women less well. I would test that next.

**"What do you know about Sure, and how does this fit?"**
Your site says "Never Pay More on your Home Loans". You show people their score, help them get their own bank to cut the rate, or help them switch. CreditManager covers the step before that: fix the report and raise the score, so the offer is better. "See ahead" picks when to apply, and "Is it worth moving your loan?" shows the saving after fees. I would test this first with users who track a home loan but have a low score.

**"Have you tested it on real reports?"**
On a published CIBIL sample layout, which it reads exactly, and on demos I made. Not on many current reports. That is the first thing I would do next, with people's consent.

**"Where do the bank rates come from? Are they live?"**
Yes. A small server function reads seven banks' own pages and PDFs: Union, PNB, UCO, ICICI, Punjab & Sind, Indian Overseas and SBI (car loans only). It keeps a shared copy for up to 6 hours, so the banks are not asked on every visit. Each new table must pass a check: scores go up and rates do not. If a bank changes its page or blocks the reader, the app shows my saved copy from 23 December 2026 and says so. That is the weak point of reading web pages. A real product would need a feed or a partnership.

**"Why not every bank?"**
Because most do not publish a rate for each score. SBI's home loan card gives 8.00% to 9.30% "based on CIBIL score" without the groups, and HDFC gives only a range. I list 12 such lenders with what they do say, and name 11 more whose pages would not open. I do not guess.

**"Are the shocks in the shock test real data?"**
No. They are assumptions the user sets: how many surprise bills a year and how big. The test is about the plan, not a prediction of anyone's life.

**"Why does my score differ from bank to bank?"**
There are four bureaus with four formulas, and a bank chooses which one to check. Then each bank sets its own cut-offs. At 690, a home loan falls in a 680 to 699 group at Union Bank and a 600 to 699 group at Punjab National Bank.

**"What if it reads something wrong?"**
Everything it read is on the page and can be corrected. It never sends anything itself; you check the letter and send it.

**"Doesn't this already exist?"**
Parts do, and I checked. In India, CCAOI flags possible errors and writes letters from ₹599 a month, SahiSujhav writes letters free if you type in the details, and score simulators are common. I did not find an Indian tool that compares two bureaus' reports, reads them without an upload, counts the ₹100 a day, forecasts from real borrowers' files, or picks the dates to apply. In the US, Equifax Optimal Path learns from similar people and Credit Sesame compares bureaus. The full table is in `docs/RESEARCH.md`, section 4.5.

**"Did you invent these algorithms?"**
No. They are well-known algorithms, and I chose each one for a reason. What is original is how they fit together: age the file exactly, read what real people with that file score, then use dynamic programming to choose the dates.

**"How do you know they are correct?"**
The date picker, the card split and the account matching are tested against trying every possibility on small cases, and they match. The planner uses beam search, which is approximate, so I check that it stays within 2 points of the best path.

**"Why not just paste the report into ChatGPT?"**
People do, and it can help. But it means giving your full report to another company, it can invent details, and it does not track deadlines. My checks give the same answer every time and can be tested. The AI here never sees the report file, and it is not allowed to do the sums.

**"How do I know my report isn't uploaded?"**
Open the network tab, then open a report and look: no file goes out. A browser rule, `connect-src`, lets the page talk only to its own site and the sign-in service. Two things do leave: your sign-in, which goes to Clerk, and AI questions with the few numbers they need, which go to Groq after you agree. Lender names, PAN and phone numbers are hidden first.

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
