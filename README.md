<div align="center">

# 💳 CreditManager

**Fix your credit report. Plan every rupee. Know when to borrow.**

[![Live app](https://img.shields.io/badge/Live_app-creditmanager.vercel.app-1F5EEA?style=for-the-badge)](https://creditmanager.vercel.app)
[![Slides](https://img.shields.io/badge/Slides-21_pages-8A3FD1?style=for-the-badge)](docs/CreditManager-presentation.pdf)
[![Research](https://img.shields.io/badge/Research-24_products,_40_papers-0E8FB3?style=for-the-badge)](docs/RESEARCH.md)

![React](https://img.shields.io/badge/React_19-0D2578?logo=react&logoColor=white) ![TypeScript](https://img.shields.io/badge/TypeScript-0D2578?logo=typescript&logoColor=white) ![Vite](https://img.shields.io/badge/Vite-0D2578?logo=vite&logoColor=white) ![Python](https://img.shields.io/badge/Model_trained_in_Python-0D2578?logo=python&logoColor=white) ![Tests](https://img.shields.io/badge/tests-205_passing-1F5EEA) ![Private](https://img.shields.io/badge/your_report-never_leaves_the_browser-FFC531)

[![CreditManager's landing page: a score dial at 668 with 777 likely by 5 July, three credit cards being paid down, and six tools](docs/images/landing.png)](https://creditmanager.vercel.app)

</div>

Most credit apps show a score and general tips. CreditManager gives you the next step:

- **Is my report right?** It reads the PDF from CIBIL, Experian, Equifax or CRIF High Mark, finds the mistakes, writes the complaint and tracks the ₹100 a day you are owed when a fix is late.
- **What do I pay, and when?** It plans which bill to pay, how much and on which day, using only money you can spare.
- **When should I borrow, and from whom?** It looks at what real people with a file like yours score, then joins that to banks' live rates.
- **Can someone just explain it?** Ask in English, Hindi or Hinglish. The AI explains, but our own code does every sum.

The site opens on a landing page, then a dashboard with every tool in the bar at the top. Sign in, or look around with a sample person, Karthik, without an account. The sun and moon at the top switch between light and dark, and **Ask AI** waits in the corner of every page. No report at hand? In **Fix my report**, press **Try it with two demo reports**. They are PDFs about a made-up person and go through the same reader as a real file.

**On this page:** [Presentation](#presentation) · [MVP](#mvp) · [USP](#usp) · [Architecture](#architecture) · [Tour](#a-quick-tour) · [AI](#ask-ai) · [Algorithms](#algorithms) · [Results](#does-it-work) · [Limits](#limits) · [Run it](#run-it)

## Presentation

*The whole project in 21 slides: problem, solutions, USPs, data, algorithms, architecture, workflow and comparison.*

**[▶ View the slides here on GitHub (PDF)](docs/CreditManager-presentation.pdf)** · **[⬇ Download the PowerPoint](https://github.com/karthikj30/Credit_Manager/raw/main/docs/CreditManager-presentation.pptx)**

<table>
<tr><td width="50%"><a href="docs/images/slides/slide-01.jpg"><img src="docs/images/slides/slide-01.jpg" alt="Slide 1. Cover: CreditManager, the live app and repo links, and contact details" width="100%"></a></td><td width="50%"><a href="docs/images/slides/slide-02.jpg"><img src="docs/images/slides/slide-02.jpg" alt="Slide 2. Problem Statement: the core problem, why it is urgent, and the cost in numbers" width="100%"></a></td></tr>
<tr><td width="50%"><a href="docs/images/slides/slide-18.jpg"><img src="docs/images/slides/slide-18.jpg" alt="Slide 18. Architecture diagram and tech stack" width="100%"></a></td><td width="50%"><a href="docs/images/slides/slide-19.jpg"><img src="docs/images/slides/slide-19.jpg" alt="Slide 19. Workflow diagram" width="100%"></a></td></tr>
</table>

<details>
<summary><b>See the other 17 slides</b></summary>

<table>
<tr><td width="50%"><a href="docs/images/slides/slide-03.jpg"><img src="docs/images/slides/slide-03.jpg" alt="Slide 3. Solutions: four steps from a wrong report to the right loan" width="100%"></a></td><td width="50%"><a href="docs/images/slides/slide-04.jpg"><img src="docs/images/slides/slide-04.jpg" alt="Slide 4. Solutions: Fix my report" width="100%"></a></td></tr>
<tr><td width="50%"><a href="docs/images/slides/slide-05.jpg"><img src="docs/images/slides/slide-05.jpg" alt="Slide 5. Solutions: the action plan calendar" width="100%"></a></td><td width="50%"><a href="docs/images/slides/slide-06.jpg"><img src="docs/images/slides/slide-06.jpg" alt="Slide 6. Solutions: where every point comes from" width="100%"></a></td></tr>
<tr><td width="50%"><a href="docs/images/slides/slide-07.jpg"><img src="docs/images/slides/slide-07.jpg" alt="Slide 7. Solutions: the dashboard and What if" width="100%"></a></td><td width="50%"><a href="docs/images/slides/slide-08.jpg"><img src="docs/images/slides/slide-08.jpg" alt="Slide 8. MVP and USPs: what works today and what is different" width="100%"></a></td></tr>
<tr><td width="50%"><a href="docs/images/slides/slide-09.jpg"><img src="docs/images/slides/slide-09.jpg" alt="Slide 9. USP 1: shock test" width="100%"></a></td><td width="50%"><a href="docs/images/slides/slide-10.jpg"><img src="docs/images/slides/slide-10.jpg" alt="Slide 10. USP 2: room above the target" width="100%"></a></td></tr>
<tr><td width="50%"><a href="docs/images/slides/slide-11.jpg"><img src="docs/images/slides/slide-11.jpg" alt="Slide 11. USP 3: apply now, or wait" width="100%"></a></td><td width="50%"><a href="docs/images/slides/slide-12.jpg"><img src="docs/images/slides/slide-12.jpg" alt="Slide 12. USP 4: a map of your futures" width="100%"></a></td></tr>
<tr><td width="50%"><a href="docs/images/slides/slide-13.jpg"><img src="docs/images/slides/slide-13.jpg" alt="Slide 13. USP 5: an AI helper that does not do the sums" width="100%"></a></td><td width="50%"><a href="docs/images/slides/slide-14.jpg"><img src="docs/images/slides/slide-14.jpg" alt="Slide 14. What I did not find in any Indian app" width="100%"></a></td></tr>
<tr><td width="50%"><a href="docs/images/slides/slide-15.jpg"><img src="docs/images/slides/slide-15.jpg" alt="Slide 15. Data: how the model learns" width="100%"></a></td><td width="50%"><a href="docs/images/slides/slide-16.jpg"><img src="docs/images/slides/slide-16.jpg" alt="Slide 16. Data: the dataset and the results" width="100%"></a></td></tr>
<tr><td width="50%"><a href="docs/images/slides/slide-17.jpg"><img src="docs/images/slides/slide-17.jpg" alt="Slide 17. Algorithms used, and where" width="100%"></a></td><td width="50%"><a href="docs/images/slides/slide-20.jpg"><img src="docs/images/slides/slide-20.jpg" alt="Slide 20. Comparison with existing apps" width="100%"></a></td></tr>
<tr><td width="50%"><a href="docs/images/slides/slide-21.jpg"><img src="docs/images/slides/slide-21.jpg" alt="Slide 21. References and contact" width="100%"></a></td></tr>
</table>

</details>

## MVP

*The smallest version that solves the whole problem for one person.*

> **Who it is for:** someone in India with a low score who wants a home loan or a cheaper one.
> **The job:** go from "my score is 668" to "do this, on this day, then apply here".

| | In the MVP, and working | Left for later |
|---|---|---|
| 📄 **Fix my report** | Read the PDF, find mistakes, compare two bureaus, write the letter, run the 30-day clock | Sending the complaint for you |
| 🗓️ **Action plan** | A dated plan, calendar, score forecast, where each point comes from, shock test, PDF with charts | Reading your bank balance by itself |
| 🔭 **See ahead** | Score range from real borrowers, a time machine, a map of futures, best dates to apply | Following the same people over time |
| 🎚️ **What if** | Sliders for paying, waiting, a higher limit, a new card or a missed payment | Changes to loans |
| 🏦 **Compare banks** | Live rates for seven banks, and apply now or wait | Every bank, through a rate feed or partnership |
| 💬 **Ask AI** | A chatbot in the corner with four specialists, a full check-up, a plan filled in by typing, and help with bureau replies | Voice, and more Indian languages |

**How I would know it works:** in a six-month pilot, count the mistakes fixed, the bills paid on time, the points gained against the forecast, and the rate saved.

## USP

*What I did not find in any Indian app when I searched on 23 December 2026. That is not proof that none exists.*

| | What makes it different | In numbers |
|---|---|---|
| 🧬 **It asks real people, not a guessed formula** | Bureaus keep their formula secret. CreditManager ages your file month by month and reads what real borrowers with that file score | Learned from **44,990** people. The range held **79.6%** of **9,128** unseen people, against an aim of 80% |
| 🗺️ **It maps your possible futures** | Pick how often you apply and how long you wait, and see where real people with that file stand | One application goes with **13** fewer points for 3 months, then **6**, then **2** |
| 🌩️ **It tests your plan against bad luck** | It lives through 1,000 futures with surprise bills and finds how much to keep aside | For the sample person, **62** of 100 futures pay every bill. Keeping ₹31,000 aside makes it **90** |
| 🛟 **It asks if the score will last** | Just touching 750 is fragile. It works out how far above to aim so that one application and one expensive month do not undo it | **76%** chance of 750 drops to **51%** after both slips, so aim for about **785** |
| ⚖️ **It says apply now, wait, or move later** | It joins the score forecast to live bank rates and counts what waiting costs in rent | About **₹7.6 lakh** less over 20 years for the sample person |
| 🔍 **Two reports prove what one hides** | It matches accounts between bureaus and shows the contradiction | False late marks caught: **3%** with one report, **99%** with two |
| 🧾 **The AI is not allowed to do sums** | Chatbots get money sums wrong. Here our own code works out every number on your device, and a checker drops any sentence with a number it does not know | On 15 new questions it understood all **15**, and picked the right tool for **10** of 12 |
| 🔒 **Your report stays with you** | The PDF is read in the browser and never uploaded. The AI is optional and never sees the report file | **0** report files sent |

Results for the sample person use our own estimates and assumptions, explained under [Does it work?](#does-it-work).

## Architecture

![Architecture: five coloured lanes. Reports, income, training data, bank rates and an AI model come in on the left. Everything personal is worked out in the browser. Letters, a dated plan, dates to apply, the best bank and checked answers come out on the right](docs/images/architecture.svg)

**In plain words**

1. **Blue: fix the record.** The PDF is only text at positions, so the app rebuilds its rows, pairs up accounts across bureaus and runs 23 checks.
2. **Purple: plan the money.** Your real balances go into a planner. It first works out what is safe to spend each day, then searches for the best split over the coming months.
3. **Teal: learn from people.** A model trained once in Python becomes a small table inside the app. The app ages your file and looks up what people like that score.
4. **Orange: choose the bank.** One small function reads the banks' public rate pages. The forecast and the rates together say when to apply.
5. **Navy: explain it.** The AI decides which specialist should answer. The specialist's tools run on your device. The AI then puts the results in words, and a checker reads them before you do.
6. **Pink: safety checks.** The shock test and the room above your target stop a plan that only works on paper.

How a person moves through it:

```mermaid
flowchart LR
  A([Open report PDFs]):::blue --> B[Find mistakes<br/>with proof]:::blue --> C[Send the letter<br/>30-day clock]:::blue
  B --> D[Plan payments<br/>from real balances]:::purple --> E{Survives a<br/>bad month?}:::pink
  E -- no --> F[Keep more aside]:::pink --> D
  E -- yes --> G[Follow the calendar]:::purple --> H[Enter new score<br/>plan adjusts]:::purple --> D
  G --> I[See ahead:<br/>best dates]:::teal --> J{Now, wait<br/>or move?}:::gold
  K([Banks' live rates]):::gold --> J --> L([Apply at the<br/>right bank]):::gold
  classDef blue fill:#1F5EEA,stroke:#0D2578,color:#fff
  classDef purple fill:#8A3FD1,stroke:#55208A,color:#fff
  classDef teal fill:#0B7F9F,stroke:#07546A,color:#fff
  classDef gold fill:#FFC531,stroke:#B86E00,color:#1C1A10
  classDef pink fill:#C42F67,stroke:#7E1840,color:#fff
```

## A quick tour

Everyone in these pictures is made up.

### The dashboard

The first page after the landing page. Pressing the logo always brings you back here.

![Dashboard: score dial, four key numbers, what a better score saves on a home loan, the road to 750, what holds the score back, cards by month and the best steps](docs/images/dashboard.png)

### Your own details

The app starts with a sample person. Press **Type my details** and five short pages ask about you, your money, your cards, your loans and your history. The panel on the right fills up as you type. At the end every page and chart changes to match you.

![Page 3 of 5, Your credit cards. Two cards are typed in, and a panel shows them at 54% of their limits with ₹23,950 left each month](docs/images/your-details.png)

After the first sign-in, a one-minute tour shows what each page does and where your numbers go. It can be replayed from the dashboard.

![The tour lights up the calendar, with a note that explains it](docs/images/tour.png)

### 1. Fix my report

![Two demo reports opened. Three entries look wrong and six need a check](docs/images/fix-my-report.png)

CreditManager lists what looks wrong, with the proof from each bureau and the rule it breaks.

![Three wrong entries. In the first, Experian says a loan is closed and CIBIL says it is open with ₹18,250 owed](docs/images/mistakes.png)

One press writes the complaint. Sending it starts the 30-day clock.

![A complaint letter to CIBIL, filled in with the report number, the lender and the evidence](docs/images/complaint.png)

### 2. Action plan

Your score, your month and your numbers on one screen.

![The plan: a score dial at 668, a calendar beside the daily bank balance, four key numbers and three routes to choose from](docs/images/plan.png)

**Your month at a glance.** Every salary, bill, plan step and bureau snapshot has its own mark. Press a day to see what happens and how much money is left that night. The dashed line is the money the plan never touches.

![January 2027 as a calendar, next to a chart of the bank balance for each day](docs/images/calendar.png)

**Your road to 750**, with the range that 8 in 10 possible formulas agree on, and where the month's money goes.

![A line rising from 668 to 777 by July, against 689 for paying only the minimums. A ring splits the month's spending into five parts](docs/images/score-and-money.png)

**How full each card gets**, month by month, and what holds the score back.

![A grid of cards by month, dark blue when full and pale when paid. Beside it, five reasons for the score in points](docs/images/cards-over-time.png)

**Each step** says what to pay, on which day, and when the bureau will see it. Tick it when it is done.

![The steps for one month, each with a date, an amount and a Done box](docs/images/steps.png)

**Where your points come from, and what the bureau sees.** The first chart splits the whole gain fairly over five reasons. The second shows how full your cards look on every date that banks report them.

![Of 109 points, 71 come from fuller cards being paid down, 35 from older applications and 3 from credit age. Beside it, card use falls below 30% from 9 March](docs/images/points-and-bureau.png)

Your own cards turn over when pressed.

![Three credit cards. One is turned over, showing its due date, least payment and interest](docs/images/cards.png)

**Will 750 still hold when you apply?**

![The chance of having 750 grows to 76% by July, or 51% after two ordinary slips, with the advice to aim for 785](docs/images/room.png)

**Shock test:** 1,000 made-up futures with surprise bills, and how much to keep aside.

![62 of 100 futures pay every bill. Keeping ₹31,000 aside raises that to 90 in 100](docs/images/shock-test.png)

### 3. What if

Move a slider and the score, the reasons and the cards all move. Keep ideas side by side.

![Paying ₹50,000 and three months on time takes the sample score from 668 to 703. Charts show which reason moved and how full each card gets](docs/images/what-if.png)

**Got extra money?** Compare three ways to split it.

![₹25,000 split for the most points, on the dearest card first, or on the smallest card first, with bars for each card](docs/images/three-ways.png)

**Download as a PDF**, on the action plan, gives the whole plan on paper. It has a score dial, eight charts, a mini calendar, steps to tick, due dates, and a table to write in your real score. It is made in the browser.

![Three of the five printed pages of the sample plan, with the dial, forecast, spending ring, bank balance, card grid and bank rates](docs/images/pdf.png)

### 4. See ahead

What real people with the same file score, how that changes month by month, and when to apply.

**The time machine** moves to any month in the next two years. It shows your score if you only wait and with your plan, the cheapest published loan rate, and the group a bank might put you in.

![People with this file typically score 678. In June 2027 the sample person would be at 686 by waiting or 774 with the plan](docs/images/see-ahead.png)

**A map of your futures** answers "what if I apply for two cards now?" from real people, not a formula. Beside it is what one application costs over time, measured straight from the data.

![A grid of points by number of applications and months of waiting. After 3 months every row is the same. Beside it, bars fall from 13 to 6 to 2 points](docs/images/futures-map.png)

### 5. Compare banks

The front page already shows today's rates: the rate at each score, what the loan costs in interest at each score, and the banks in order.

![At 690 the cheapest home loan is 8.75%. A second chart shows ₹39.2 lakh of interest at 690 against ₹35.3 lakh from 750. Six bank cards are in order below](docs/images/live-rates.png)

The same score gets a different rate at each bank. Slide the score and the bank cards change places.

![At 668 the cheapest published home loan is 9.60%. Six bank cards are stacked from cheapest to dearest, above a chart of rate by score](docs/images/banks.png)

**Rates are live.** A small function reads the tables from seven banks' own pages and shares one copy for up to 6 hours. If a page cannot be read, or its numbers make no sense, the app uses the copy saved on 23 December 2026 and says so. These are published rates, not offers.

**Apply now, or wait?** compares borrowing today, waiting, and borrowing today then moving the loan. It counts what waiting costs in rent.

![Borrow now, then move to a lower rate around 5 July, with bars comparing waiting and moving for each month](docs/images/apply-or-wait.png)

### On a phone, and in the dark

![Three phone screens: the landing page, the dashboard and What if](docs/images/phone.png)

![The dashboard in dark mode](docs/images/dark.png)

## Ask AI

A chatbot in the corner of every page. It stays open while you move around the app.

![The chat open over the dashboard. It splits ₹40,000 over three cards and shows the score going from 668 to 693](docs/images/ask-ai.png)

| Part | What it does |
|---|---|
| **Ask** | A lead picks one of four specialists: score, payments, loans or report. Answers come in English, Hindi or Hinglish |
| **Check-up** | All four look at the file at the same time, each seeing only its own part. The lead then says what matters first |
| **Fill my plan** | "Salary 62,000, rent 16,000, HDFC card 48,000 of 1 lakh" becomes a plan. A number you did not type is thrown away |
| **Read a reply** | Paste an email from a bureau, a bank or a "score repair" company. It says what they mean and what to do next |

![Three views of the chat: an answer in Hinglish, the check-up, and a bureau's refusal explained](docs/images/check-up.png)

**The guardrails**

1. **The AI never does the sums.** It can only choose from 14 tools. They are the same functions as the rest of the app, and they run on your device.
2. **Every sentence is checked.** One with a number our code did not work out, or with a promise such as "guaranteed", is dropped, and you are told.
3. **Private words are hidden first.** Lender names, phone numbers, email addresses, PAN and account numbers are swapped out before anything is sent.
4. **Some questions get a fixed answer.** Faking documents, other topics and signs of distress never reach the writing step. Distress gets a helpline number.
5. **Messages that try to trick the AI are blocked** by a separate small model.
6. **There is an off switch.** With the AI off or out of its free limit, our own code answers in plainer words.

**Which model?** Open models run by Groq: `gpt-oss-120b`, with two others ready if it is busy. **It is not trained on our data**, because Groq runs models and does not train them. The trained score model is still our own. The AI only chooses and explains.

**How well does it work?** `npm run eval:ai` asks the real model fixed questions and marks it with code. On a last set of 15 new questions, asked once:

| Check | Result |
|---|---|
| Knew what kind of question it was | **15 of 15** |
| Picked the right tool | **10 of 12** |
| Sentences removed for an unknown number | 1 |
| Middle time to answer | 0.8 seconds |

That is a small test. The checker catches wrong numbers, not every wrong sentence. The design follows research which found that models doing their own banking sums are often wrong, and that they do much better with a calculator ([BankMathBench](https://arxiv.org/abs/2602.17072), [CIFQA](https://arxiv.org/abs/2608.26114)). Details are in [docs/RESEARCH.md](docs/RESEARCH.md), section 4.6.

## Why this problem

- [35.8% of credit-report complaints](https://factly.in/loans-accounted-for-nearly-one-in-three-rbi-ombudsman-complaints/) in RBI's 2025-26 Ombudsman sample were about closed loans or cards still shown as open.
- In a [US government study](https://ago.vermont.gov/sites/ago/files/wp-content/uploads/2018/02/2012-12-FTC-FACTA-report.pdf), 129 of 1,001 people saw their score change after disputing mistakes.
- [RBI's rules](https://www.rbi.org.in/Scripts/NotificationUser.aspx?Id=12554) give a 30-day deadline and ₹100 a day after it. In August 2026 it [fined CIBIL ₹26.8 lakh](https://www.rbi.org.in/scripts/BS_PressReleaseDisplay.aspx?prid=63520) for paying that late.

For a short summary, see [docs/SUBMISSION.md](docs/SUBMISSION.md), or the 21 slides in [docs/CreditManager-presentation.pdf](docs/CreditManager-presentation.pdf). The research behind the choice, covering 24 products and 40 papers, is in [docs/RESEARCH.md](docs/RESEARCH.md).

## Algorithms

| Step | Idea | Code |
|---|---|---|
| Read any bureau's layout | Rebuild rows and columns from text positions, then look for labels instead of fixed places | `src/report/parse.ts` |
| Same lender, different spelling | Edit distance with two rolling rows | `src/report/match.ts` |
| Pair up accounts across bureaus | Hungarian algorithm, O(n³): the best overall pairing, not the first good match | `src/report/match.ts` |
| Find mistakes | 23 checks, each with its proof and its rule | `src/report/audit.ts` |
| Letters, clock and reminders | RBI's 21 and 30 days, ₹100 a day | `src/report/claims.ts` |
| Safe to spend each day | Suffix minimum, then binary search | `src/engine/cashflow.ts` |
| Order one-off tasks | Topological sort | `src/engine/tasks.ts` |
| Split money over cards | Knapsack with Pareto pruning, compared with dearest first and smallest first | `src/engine/split.ts` |
| Plan several months | Layered graph with beam search | `src/engine/planner.ts` |
| Age a file and read real scores | Exact ageing rules, then a table learned from 44,990 people | `src/engine/future.ts` |
| Pick dates to apply | Dynamic programming over a 12-bit history, with a binary search on the answer | `src/engine/future.ts` |
| Cheapest bank at every score | Sweep line over the banks' score cut-offs, and binary search in one bank's table | `src/engine/banks.ts` |
| Where the points come from | Shapley values over five reasons: every order counted with a 5-bit set, so the parts add up exactly | `src/engine/explain.ts` |
| What the bureau sees | A running balance for each day, read on every reporting date | `src/engine/explain.ts` |
| Survive bad months | Monte Carlo over 1,000 futures that all cushions share, then binary search for the smallest safe one | `src/engine/shock.ts` |
| Room above the target | Small slips put on top of the plan, then a weighted quantile over 300 formulas | `src/engine/durable.ts` |
| Apply now, wait or move | Expected cost over 300 formulas, with binary search on the rate ladder | `src/engine/when.ts` |
| Live bank rates | One reader per bank, and a check that scores rise and rates do not | `api/rates.js` |
| Check what the AI says | Pull every number out of each sentence and look it up in the set our code produced | `src/ai/numbers.ts` |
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
| A map of futures: how often you apply against how long you wait, read from real borrowers | **Not found**, checked on 24 December 2026 |
| Testing a payment plan against surprise bills, and finding the cushion that keeps it safe | **Not found** |
| Working out how far above the target to aim so that the score lasts | **Not found** |
| Joining a score forecast to banks' rates to say apply now, wait, or move later | **Not found** |
| Counting the ₹100 a day you are owed | **Not found as a tool** |
| Reading the report without uploading it | **Not found** |
| AI chat about your score | Yes, common. Not claimed as new. I did not see another one say that code checks its numbers |
| Finding mistakes on one report, and writing the letter | Yes |
| "What if" score simulator | Yes, common |

In the US, Equifax Optimal Path also learns from similar people and Credit Sesame compares bureaus. The sources are in [docs/RESEARCH.md](docs/RESEARCH.md), section 4.5.

## Data

The training data is in [`data/`](data/README.md): 51,336 real Indian borrowers and their scores, from a [public Kaggle dataset](https://www.kaggle.com/datasets/saurabhbadole/leading-indian-bank-and-cibil-real-world-dataset). That page explains the columns used, the licence, and what could not be checked. Running the two training scripts on it gives exactly the tables in the app.

## Also in the app

| Tool | What it does |
|---|---|
| What is holding your score back | Five reasons, in points, averaged over 300 possible formulas |
| Accounts | Optional sign-in through Clerk. Each account has its own plan in the browser, and the dashboard greets you by name |
| Light and dark | A switch at the top. Until you use it, the app follows your device |
| Got extra money? | Clears overdue bills, then compares most points, dearest card first and smallest card first |
| Is it worth moving your loan? | Savings after fees, the interest paid year by year, and a letter asking your own lender to match the rate |
| Before you pay | Checklist and letter to turn a Settled loan into Closed |
| Phone calendar | Exports every plan step, card minimum and EMI, and a free report from a different bureau every 3 months |
| Backup | Saves everything to one file and opens it again |

**What leaves the browser:** your sign-in, which Clerk handles, and AI questions with the few numbers they need, which go to Groq after you agree. The report file, the plan and the calendar stay on your device, so they do not follow you to another device. Use **Save a backup** for that.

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

**How long an application shows.** Points below people of the same credit age who applied for nothing that year, from 16,368 applicants:

| Applied | Last 3 months | 4 to 6 months ago | 7 to 12 months ago |
|---|:-:|:-:|:-:|
| Once | 12.6 | 6.0 | 2.3 |
| Twice | 18.8 | 6.0 | 2.6 |
| 3 times | 24.2 | 7.0 | 3.5 |

These are different people, not the same people followed over time.

**One bank's cut-offs.** The data also says which of four groups the bank put each person in. The lines sit at 659, 669 and 701, and they explain 98.9% of the 51,336 people. The exception is at the top: 9% of people at 701 or more were still put in the third group. Other banks draw other lines.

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
- The room above the target covers two ordinary slips that we chose. Asking for more room is safer but asks more of the person.
- Apply now or wait assumes today's rates stay the same. Rates move, and a bank can refuse.
- The AI can still choose the wrong tool or word something badly. Its free plan allows about 100 questions a day per model, for all visitors together.
- Accounts keep people's plans apart in one browser. They do not sync between devices.
- This is not legal or financial advice.

## Run it

```bash
npm install
```

```bash
npm run dev
```

Two optional keys go in `.env.local`, or in the Vercel project settings:

| Key | What it turns on | Without it |
|---|---|---|
| `GROQ_API_KEY` | Ask AI. Used only by `api/ask.js` on the server, never sent to the browser | Our own code answers |
| `VITE_CLERK_PUBLISHABLE_KEY` | Sign-in. This one is made to be public | The dashboard opens without an account |

`npm test` runs the tests. `npm run build:single` writes the whole app to one file, `dist-single/index.html`, which opens with a double-click.

## Sources

- [RBI: credit reporting directions](https://www.rbi.org.in/Scripts/NotificationUser.aspx?Id=13154&Mode=0) and [compensation for late corrections](https://www.rbi.org.in/Scripts/NotificationUser.aspx?Id=12554)
- [Lenders' reporting format, version 3.73](https://www.experian.in/wp-content/uploads/sites/27/2025/05/Uniform-Credit-Reporting-Format-Consumer-Repository.pdf)
- [One person's CIBIL mix-up](https://mrkaran.dev/posts/fixing-cibil-with-ai/), the reason for the birth-date check
- Bank rates: [Union Bank of India](https://www.unionbankofindia.bank.in/pdf/retail_roi.pdf), [Punjab National Bank](https://pnb.bank.in/Retail-Advances-interst-rate-on-advances-linked-to-mclr.html), [UCO Bank](https://www.uco.bank.in/en/web/guest/repo), [ICICI Bank](https://www.icicibank.com/personal-banking/loans/home-loan/interest-rates), [Punjab & Sind Bank](https://punjabandsind.bank.in/content/prlr), [Indian Overseas Bank](https://www.iob.bank.in/en/lending-interest-rates), [State Bank of India](https://sbi.bank.in/web/interest-rates/interest-rates/loan-schemes-interest-rates/auto-loans)
- Shock test and room above the target: [durable recourse](https://arxiv.org/abs/2509.22102), [paycheck optimisation](https://arxiv.org/abs/2403.06011)
- AI helper: [CIFQA](https://arxiv.org/abs/2608.26114), [BankMathBench](https://arxiv.org/abs/2602.17072), [Right Reason, Wrong Advice](https://arxiv.org/abs/2611.21545), [people and AI money advice](https://arxiv.org/abs/2504.05862)
- Planning ideas: [Equifax Optimal Path](https://developer.equifax.com/products/apiproducts/optimal-path), [GAM Coach](https://arxiv.org/abs/2302.14165), [Synthesizing Action Sequences](https://arxiv.org/abs/1910.00057)
