import { dayDiff } from '../engine/dates.ts'
import { enough, ladder, offers, type Kind, type Loan } from '../engine/banks.ts'
import { minimumDue } from '../engine/cashflow.ts'
import { durable } from '../engine/durable.ts'
import { chanceOf, type Formulas } from '../engine/formulas.ts'
import { later, planApplications, toCredit, typical } from '../engine/future.ts'
import type { Plan, PlannedRoute } from '../engine/plan.ts'
import { visibleOn, type Step } from '../engine/schedule.ts'
import { shockTest } from '../engine/shock.ts'
import { simulate, type Idea } from '../engine/simulate.ts'
import { emi, holdingBack, switchLoan, vitals, waysToPay } from '../engine/whatif.ts'
import { applyWhen } from '../engine/when.ts'
import type { Case } from '../report/audit.ts'
import { clock, type Claim } from '../report/claims.ts'
import type { Report } from '../report/types.ts'
import { percent, rupees, shortDate } from '../ui/format.ts'
import { describe } from '../ui/words.ts'
import { figures } from './numbers.ts'

export interface Inputs {
  pay: number | null; months: number | null; limit: number | null; applications: number | null; missed: boolean | null
  loan_kind: Kind | null; loan_amount: number | null; loan_years: number | null; rate_now: number | null; rate_offer: number | null; score: number | null
}
export const NO_INPUTS: Inputs = { pay: null, months: null, limit: null, applications: null, missed: null, loan_kind: null, loan_amount: null, loan_years: null, rate_now: null, rate_offer: null, score: null }

/** Everything the helper may look at. It stays on the device; only the facts a tool returns are sent. */
export interface World {
  plan: Plan; current: PlannedRoute; formulas: Formulas; today: Date
  reports: Report[]; cases: Case[]; isWrong: (c: Case) => boolean; claims: Claim[]
}
export type Go = 'home' | 'plan' | 'report' | 'whatif' | 'ahead' | 'banks'
export interface Fact { text: string; url?: string }
export interface Action { id: string; title: string; points: number; go: Go }
export interface Found { facts: Fact[]; go: Go; /** Set for a prediction, so the screen can draw it. */ shift?: { from: number; to: number; low: number; high: number } }

const n0 = (x: number) => Math.round(x)
const RBI = 'https://www.rbi.org.in/Scripts/NotificationUser.aspx?Id='
const RULES: Fact[] = [
  { text: 'No Indian bureau publishes its score formula. Paying on time, how full cards are, age of credit and new applications all matter.' },
  { text: 'There are 4 bureaus: CIBIL, Experian, Equifax and CRIF High Mark. Each keeps its own file and its own score, so scores differ.' },
  { text: 'Each bureau gives you 1 free full report a year.', url: 'https://www.cibil.com/freecibilscore' },
  { text: 'Checking your own score or report does not lower it. Applying for a loan or card can.' },
  { text: 'Lenders report balances as of the 9th, 16th, 23rd and the last day of each month.', url: `${RBI}13180&Mode=0` },
  { text: 'You can dispute a wrong entry for free. The lender and the bureau together have 30 days. After that they owe you ₹100 for each extra day.', url: `${RBI}12554` },
  { text: 'If a complaint is refused or ignored for 30 days, you can go to the RBI Ombudsman for free at cms.rbi.org.in.' },
  { text: '“Settled” means the lender took less than you owed. It hurts more than “Closed”. Paying the rest and getting it marked “Closed” in writing is better.' },
  { text: 'Paying only the minimum keeps you from being marked late, but interest runs on everything left.' },
  { text: 'Nobody can remove a correct entry from a report. An agency that promises this, or asks for an advance fee to raise your score, should be avoided.' },
  { text: 'A common guide is to keep each card at 30% of its limit or less.' },
  { text: 'Someone with no credit history can start with a card against a fixed deposit, used for one small bill and paid in full.' },
]

const homeLoan = (i: Inputs, amount = 3_500_000, years = 20): Loan => {
  const kind = i.loan_kind ?? 'home'
  const usual = { home: [amount, years], car: [800_000, 5], personal: [300_000, 3] }[kind]
  return { kind, salaried: true, amount: i.loan_amount ?? usual[0], months: n0((i.loan_years ?? usual[1]) * 12) }
}
const loanText = (l: Loan, i: Inputs) => `${i.loan_amount || i.loan_years ? 'For' : 'For an example'} ${l.kind} loan of ${rupees(l.amount)} over ${l.months / 12} years`

export const RUN: Record<string, (w: World, i: Inputs) => Found> = {
  score_now({ plan, current, formulas }) {
    const { score, target } = plan.ctx.profile
    return { go: 'plan', facts: [
      { text: `Your score today is ${score}. Your target is ${target}, ${Math.max(0, target - score)} points away.` },
      ...current.route.months.map((m) => ({ text: `If you follow the plan, by ${shortDate(visibleOn(m))} the score is likely about ${n0(m.forecast.mean)} (from ${n0(m.forecast.low)} to ${n0(m.forecast.high)}). Chance of ${target}: ${percent(chanceOf(formulas, m.forecast, target))}.` })),
      { text: `Paying only minimums would leave the score at about ${n0(plan.rules[0].route.months.at(-1)!.forecast.mean)} by the end.` },
    ] }
  },
  holding_back({ plan }) {
    const rows = holdingBack(plan.ctx).filter((r) => r.cost >= 1)
    return { go: 'home', facts: rows.length ? [
      { text: `${rows.length === 1 ? 'One thing holds' : `These ${rows.length} things hold`} the score back. Fixing one does not fix the others.` },
      ...rows.map((r) => ({ text: `${r.name}: costs about ${n0(r.cost)} points. ${r.why}` })),
    ] : [{ text: 'Nothing on the file holds the score back by a point or more.' }] }
  },
  what_if({ plan }, i) {
    const idea: Idea = { pay: i.pay ?? 0, months: i.months ?? 0, lift: i.limit ?? 0, apply: i.applications ?? 0, miss: !!i.missed }
    const said = [idea.pay > 0 && `paying ${rupees(idea.pay)}`, idea.lift > 0 && `a ${rupees(idea.lift)} higher card limit`, idea.apply > 0 && `${idea.apply} new application${idea.apply === 1 ? '' : 's'}`, idea.months > 0 && `${idea.months} month${idea.months === 1 ? '' : 's'} of paying on time`, idea.miss && 'missing one payment'].filter(Boolean)
    const { score } = plan.ctx.profile
    if (!said.length) return { go: 'whatif', facts: [{ text: 'To predict a change, say what changes: an amount to pay, months to wait, a higher limit, a new application or a missed payment.' }, { text: `The score today is ${score}.` }] }
    const r = simulate(plan.ctx, idea), change = n0(r.forecast.mean) - score
    return { go: 'whatif', shift: { from: score, to: n0(r.forecast.mean), low: n0(r.forecast.low), high: n0(r.forecast.high) }, facts: [
      { text: `With ${said.join(' and ')}, the score would go from ${score} to about ${n0(r.forecast.mean)}, a change of ${change > 0 ? '+' : ''}${change} points. 8 in 10 of our formulas say ${n0(r.forecast.low)} to ${n0(r.forecast.high)}.` },
      ...r.factors.filter((f) => Math.abs(f.then - f.now) >= 1).map((f) => ({ text: `Taken together, “${f.name}” would hold the score back by about ${n0(f.then)} points, against ${n0(f.now)} today.` })),
      ...(idea.pay > 0 ? r.cards.filter((c) => Math.abs(c.from - c.to) > 0.005).map((c) => ({ text: `${c.name} would go from ${percent(c.from)} full to ${percent(c.to)}.` })) : []),
      ...(idea.pay > 0 && r.interest >= 1 ? [{ text: `It would also save about ${rupees(r.interest)} of card interest a month.` }] : []),
    ] }
  },
  keep_target({ plan, current }) {
    const { target } = plan.ctx.profile
    const d = durable(plan.ctx, current.route, target), end = d.months.at(-1)!
    return { go: 'plan', facts: [
      { text: `Chance of having ${target} at the end of the plan: ${percent(end.clean)} if nothing goes wrong, ${percent(end.slipped)} after one new application and one expensive month.` },
      { text: `Aim for about ${Math.ceil(d.aim / 5) * 5} so that ${target} still holds after both slips.` },
      ...d.drops.map((x) => ({ text: `${x.name}: costs about ${n0(x.drop)} points.` })),
    ] }
  },
  when_to_apply({ plan, today }, i) {
    const file = toCredit(plan.ctx.profile), loanIn = Math.min(24, Math.max(4, i.months ?? 9))
    const at = planApplications(file, Math.min(4, i.applications ?? 1), loanIn)
    const day = (m: number) => shortDate(new Date(today.getFullYear(), today.getMonth() + m, today.getDate()))
    const now = typical(file).mid
    return { go: 'ahead', facts: [
      { text: `Real people with a file like yours typically score ${n0(now)}. With no new applications, people with your file ${loanIn} months from now typically score ${n0(typical(later(file, loanIn)).mid)}.` },
      { text: `One application today would put that about ${n0(typical(later(file, 1)).mid - typical(later(file, 1, [0])).mid)} points lower next month.` },
      ...at.at.map((m, k) => ({ text: `A good date for ${at.at.length === 1 ? 'a smaller application' : `smaller application ${k + 1}`} is ${day(m)}, before a main loan around ${day(loanIn)}.` })),
    ] }
  },
  next_steps({ plan, current }) {
    const month = current.steps.filter((s) => s.month === 0), p = plan.ctx.profile
    return { go: 'plan', facts: month.length ? month.map((s) => { const d = describe(s, p); return { text: `Still to do, on ${shortDate(s.date)}: ${d.title}. ${d.why}` } }) : [{ text: 'Nothing extra to do this month. Pay the usual bills on time.' }] }
  },
  my_cards({ plan }) {
    const { cards, loans } = plan.ctx.profile, v = vitals(plan.ctx)
    return { go: 'plan', facts: [
      ...cards.map((c) => ({ text: `${c.name}: ${rupees(c.balance)} of ${rupees(c.limit)} used (${percent(c.limit > 0 ? c.balance / c.limit : 1)}), due on day ${c.dueDay}, minimum ${rupees(minimumDue(c.balance))}, interest ${+(c.rate * 100).toFixed(2)}% a month${c.overdue > 0 ? `, ${rupees(c.overdue)} late` : ''}.` })),
      ...loans.map((l) => ({ text: `${l.name}: EMI ${rupees(l.emi)} on day ${l.dueDay}, ${l.monthsLeft} months left${l.overdue > 0 ? `, ${rupees(l.overdue)} late` : ''}.` })),
      ...(v.use === null ? [] : [{ text: `All cards together: ${rupees(v.balance)} of ${rupees(v.limit)}, ${percent(v.use)} used, about ${rupees(v.interest)} of interest a month if carried.` }]),
      ...(v.load === null ? [] : [{ text: `EMIs and card minimums take ${percent(v.load)} of take-home pay.` }]),
    ] }
  },
  spare_money({ plan }, i) {
    const amount = i.pay ?? 25_000
    const [best, rate] = waysToPay(plan.ctx, amount), { score } = plan.ctx.profile
    return { go: 'whatif', shift: { from: score, to: n0(best.forecast.mean), low: n0(best.forecast.low), high: n0(best.forecast.high) }, facts: [
      { text: `Best split of ${i.pay ? '' : 'an example '}${rupees(amount)} for the score: ${best.pay.map((x) => `${rupees(x.amount)} to ${x.name}`).join(', ') || 'nothing to pay'}. The score would be about ${n0(best.forecast.mean)}, up ${n0(best.forecast.mean) - score} points, with ${rupees(best.interest)} less interest a month.` },
      ...(rate.pay.length ? [{ text: rate.interest > best.interest + 1 ? `Paying the dearest card first instead saves more interest, ${rupees(rate.interest)} a month, but gives a lower score, about ${n0(rate.forecast.mean)}.` : 'No other split we tried saves more interest.' }] : []),
      ...(best.left >= 1 ? [{ text: `${rupees(best.left)} would be left over.` }] : []),
    ] }
  },
  surprises({ plan, current }) {
    // The same surprises the shock test page starts with.
    const p = plan.ctx.profile, size = Math.max(2_000, n0((p.salary * 0.15) / 1000) * 1000)
    const t = shockTest(p, current, { perYear: 2, size, lateSalary: 0 }, 0.9, 1000)
    return { go: 'plan', facts: [
      { text: `In 1,000 made-up futures with about 2 surprise bills a year of ${rupees(size)} each, every bill still got paid in ${Math.min(99, n0(t.safe * 100))} of 100. That is with ${rupees(p.buffer)} kept aside.` },
      ...(t.cushion !== null && t.cushion > p.buffer ? [{ text: `Keeping ${rupees(t.cushion)} aside would raise that to 90 of 100.` }] : []),
      { text: 'The surprise bills are assumptions, not real data.' },
    ] }
  },
  bank_rates({ plan }, i) {
    const loan = homeLoan(i), score = i.score ?? plan.ctx.profile.score
    const list = offers(score, loan).filter((o) => o.rate !== null), rungs = ladder(loan)
    if (!rungs.length) return { go: 'banks', facts: [{ text: 'No published rates for this kind of loan.' }] }
    const goal = enough(rungs), best = list[0]
    return { go: 'banks', facts: [
      ...(best ? list.slice(0, 4).map((o) => ({ text: `${loanText(loan, i)} at a score of ${score}, ${o.bank.name} publishes ${o.rate!.toFixed(2)}%, about ${rupees(o.emi)} a month.`, url: o.bank.url })) : [{ text: `No bank we compare publishes a ${loan.kind} loan rate at ${score}. The first one starts at ${rungs[0].from}.` }]),
      ...(goal.from > score ? [{ text: `A score of ${goal.from} earns nearly all of the saving: ${goal.rate.toFixed(2)}%${best ? `, about ${rupees(best.emi - emi(loan.amount, loan.months, goal.rate))} less a month` : ''}. Going higher adds little.` }] : [{ text: `${score} already gets nearly the lowest rate. Going higher adds little.` }]),
      { text: 'These are published rates, not offers. A bank also checks income and past payments.' },
    ] }
  },
  now_or_wait({ plan, current, formulas, today }, i) {
    const loan = homeLoan({ ...i, loan_kind: i.loan_kind ?? 'home' }), { score, bills } = plan.ctx.profile
    const points = current.route.months.map((m) => ({ wait: dayDiff(today, visibleOn(m)) / 30.4, forecast: m.forecast }))
    const rent = loan.kind === 'home' ? bills.find((b) => /rent/i.test(b.name))?.amount ?? 0 : 0
    const all = applyWhen(score, points, formulas, ladder(loan), { amount: loan.amount, months: loan.months, waiting: rent, moving: 20_000 })
    if (!all.length) return { go: 'banks', facts: [{ text: `No bank we compare publishes a rate at ${score}, so raise the score first.` }] }
    const best = all[0], now = all.find((c) => c.kind === 'now')!, wait = all.find((c) => c.kind === 'wait')
    const day = (at: number) => shortDate(visibleOn(current.route.months[points.findIndex((p) => p.wait === at)]))
    return { go: 'banks', facts: [
      { text: `${loanText(loan, i)}: ${best.kind === 'now' ? 'applying today costs least.' : best.kind === 'wait' ? `waiting until ${day(best.at)} costs least.` : `borrowing now and moving the loan to a lower rate around ${day(best.at)} costs least.`}` },
      ...(best.kind !== 'now' ? [{ text: `Expected saving against applying today and staying: ${rupees(best.gain)} over the whole loan. The EMI goes from ${rupees(now.emi)} to about ${rupees(best.then)}.` }] : []),
      ...(wait && wait !== best && wait.gain < best.gain ? [{ text: `Waiting instead would ${wait.gain >= 0 ? 'save only' : 'cost'} ${rupees(Math.abs(wait.gain))}${rent ? `, because rent of ${rupees(rent)} a month goes on` : ''}.` }] : []),
      { text: `This assumes today’s rates stay the same and moving a loan costs ${rupees(20_000)}.` },
    ] }
  },
  move_loan(_, i) {
    if (!i.loan_amount || !i.loan_years || !i.rate_now || !i.rate_offer) return { go: 'whatif', facts: [{ text: 'To compare, four numbers are needed: what is still owed, years left, the rate now and the rate offered.' }, { text: 'Ask your own lender to match the lower rate first. That needs no new application.' }] }
    const r = switchLoan(i.loan_amount, n0(i.loan_years * 12), i.rate_now, i.rate_offer, 20_000)
    return { go: 'whatif', facts: [
      { text: r.monthly <= 0 ? 'The offered rate is not lower, so moving saves nothing.' : `Moving ${rupees(i.loan_amount)} from ${i.rate_now}% to ${i.rate_offer}% changes the EMI from ${rupees(r.before)} to ${rupees(r.after)}, which is ${rupees(r.monthly)} less a month. After an assumed ${rupees(20_000)} of moving costs, the total saving over ${i.loan_years} years is ${rupees(r.net)}.` },
      ...(r.monthly > 0 && Number.isFinite(r.payback) ? [{ text: `The cost of moving is earned back after ${r.payback} months.` }] : []),
      { text: 'Ask your own lender to match the lower rate first. Moving counts as a new application.' },
    ] }
  },
  report_mistakes({ reports, cases, isWrong, claims, today }) {
    if (!reports.length) return { go: 'report', facts: [{ text: 'No credit report is open yet. Open the PDF from a bureau in “Fix my report” and it will be checked on this device.' }] }
    const wrong = cases.filter(isWrong), ask = cases.length - wrong.length
    return { go: 'report', facts: [
      { text: `${reports.length} report${reports.length === 1 ? '' : 's'} open: ${reports.map((r) => r.bureau).join(' and ')}. ${wrong.length} ${wrong.length === 1 ? 'entry looks' : 'entries look'} wrong and ${ask} need your own check.` },
      ...wrong.slice(0, 5).map((c) => ({ text: `${c.findings[0].bureau}: ${c.findings[0].title}. ${c.findings[0].why} Ask for: ${c.findings[0].fix}` })),
      ...claims.map((c) => { const t = clock(c, today); return { text: `Complaint about “${c.findings[0].title}”: ${c.status === 'open' ? `day ${t.day} of 30${t.owed ? `, ${rupees(t.owed)} owed to you for the delay` : ''}` : c.status}.` } }),
    ] }
  },
  rules: () => ({ go: 'report', facts: RULES }),
}

/** The steps an answer may suggest. All come from the plan, where the planner has already tried them. */
export function actionsFor({ plan, current }: World): Action[] {
  const p = plan.ctx.profile
  return current.steps.filter((s) => s.month === 0).slice(0, 5).map((s: Step, k) => ({ id: `S${k + 1}`, title: `${describe(s, p).title}, on ${shortDate(s.date)}`, points: s.points, go: s.kind === 'dispute' ? 'report' : 'plan' }))
}

/** Keeps an amount only if the person really said it. A model may not invent an input either. */
export function trusted(i: Partial<Inputs>, question: string): Inputs {
  const said = figures(question).map((f) => f.value)
  const words = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve']
  const number = (v: unknown, top: number, small = false) => {
    if (typeof v !== 'number' || !Number.isFinite(v) || v < 0 || v > top) return null
    if (said.some((x) => Math.abs(x - v) < 1e-6)) return v
    // "half a year", "a new card", "teen mahine": small counts may be written as words.
    return small && v <= 24 && (v <= 1 || words.some((w, k) => k === v && new RegExp(`\\b${w}\\b`, 'i').test(question)) || /\b(?:half|year|couple|few|ek|do|teen|char|chaar|paanch|chhe|saal|mahin[ae])\b|साल|महीन|दो|तीन|चार/i.test(question)) ? v : null
  }
  const kind = i.loan_kind
  return {
    pay: number(i.pay, 1e8), months: number(i.months, 60, true), limit: number(i.limit, 1e8), applications: number(i.applications, 10, true), missed: i.missed === true || null,
    loan_kind: kind === 'home' || kind === 'car' || kind === 'personal' ? kind : null,
    loan_amount: number(i.loan_amount, 1e9), loan_years: number(i.loan_years, 40, true) || null, rate_now: number(i.rate_now, 60), rate_offer: number(i.rate_offer, 60),
    score: ((s) => (s && s >= 300 && s <= 900 ? s : null))(number(i.score, 900)),
  }
}
