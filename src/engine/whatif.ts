import { FACTORS, forecast, type Facts, type Forecast } from './formulas.ts'
import { factsOf, startState, type Context } from './planner.ts'

export type ChangeId = 'clear' | 'cards30' | 'cards10' | 'raise' | 'miss' | 'apply' | 'settle'
export interface Change { id: ChangeId; name: string; good: boolean; /** Money it takes today. */ cost: number }

/** How much a lender might lift a limit by. An example, not an offer. */
const RAISE = 1.25
const fullest = (ctx: Context) => ctx.profile.cards.reduce((best, c, i, all) => (c.balance / c.limit > all[best].balance / all[best].limit ? i : best), 0)

/** The changes that make sense for this person. */
export function changesFor(ctx: Context): Change[] {
  const { cards, loans } = ctx.profile
  const overdue = [...cards, ...loans].reduce((sum, a) => sum + a.overdue, 0)
  const down = (share: number) => cards.reduce((sum, c) => sum + Math.max(0, c.balance - c.limit * share), 0)
  const top = cards[fullest(ctx)]
  const all: (Change | false)[] = [
    overdue > 0 && { id: 'clear', name: 'Clear everything overdue', good: true, cost: overdue },
    down(0.3) > 0 && { id: 'cards30', name: 'Bring every card down to 30% of its limit', good: true, cost: down(0.3) },
    down(0.1) > 0 && { id: 'cards10', name: 'Bring every card down to 10% of its limit', good: true, cost: down(0.1) },
    // Lenders rarely lift a limit while something is overdue.
    overdue <= 0 && !!top && top.balance > top.limit * 0.3 && { id: 'raise', name: `Get a 25% higher limit on your ${top.name}, and spend the same`, good: true, cost: 0 },
    { id: 'apply', name: 'Apply for one more loan or card', good: false, cost: 0 },
    overdue <= 0 && { id: 'miss', name: 'Miss one payment', good: false, cost: 0 },
    { id: 'settle', name: 'Settle a loan for less than you owe', good: false, cost: 0 },
  ]
  return all.filter((c): c is Change => !!c)
}

/** `limits` is carried along, because a raised limit changes what 30% of it means. */
function applyTo(x: Facts, id: ChangeId, limits: number[], ctx: Context): Facts {
  const total = () => limits.reduce((a, b) => a + b, 0)
  switch (id) {
    // The late mark stays on the report, but nothing is unpaid any more.
    case 'clear': return { ...x, overdue: false, lateCount: Math.max(1, x.lateCount), monthsSinceLate: 0 }
    case 'cards30': case 'cards10': {
      const share = id === 'cards30' ? 0.3 : 0.1
      const cardUse = x.cardUse.map((u) => Math.min(u, share))
      return { ...x, cardUse, totalUse: Math.min(x.totalUse, cardUse.reduce((sum, u, i) => sum + u * limits[i], 0) / Math.max(1, total())) }
    }
    case 'raise': {
      const at = fullest(ctx), was = total()
      limits[at] *= RAISE
      return { ...x, cardUse: x.cardUse.map((u, i) => (i === at ? u / RAISE : u)), totalUse: (x.totalUse * was) / total() }
    }
    case 'miss': return { ...x, overdue: true, lateCount: x.lateCount + 1, monthsSinceLate: 0 }
    case 'apply': return { ...x, inquiries: [...x.inquiries, 0] }
    case 'settle': return { ...x, marks: x.marks + 1 }
  }
}

const factsNow = (ctx: Context) => factsOf(ctx, startState(ctx.profile, ctx.tasks))

/** Where the score would be if all of these had happened and the bureau had just shown them. */
export function whatIf(ctx: Context, ids: ChangeId[]): Forecast {
  const limits = ctx.profile.cards.map((c) => c.limit)
  // The limit goes up first, so paying down is measured against the new one.
  const order = [...ids].sort((a, b) => +(b === 'raise') - +(a === 'raise'))
  const facts = order.reduce((x, id) => applyTo(x, id, limits, ctx), factsNow(ctx))
  return forecast(ctx.formulas, facts, ctx.anchor)
}

export interface Reason { name: string; /** Points this costs today, on average over the formulas. */ cost: number; why: string }

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`
const span = (m: number) => (m < 12 ? plural(m, 'month') : plural(Math.floor(m / 12), 'year') + (m % 12 ? ` ${plural(m % 12, 'month')}` : ''))

/** What holds the score back: how much it would move if one factor alone were as good as it can be. */
export function holdingBack(ctx: Context): Reason[] {
  const { profile: p } = ctx
  const x = factsNow(ctx)
  const wrong = (kind: 'late' | 'inquiry' | 'account', one = 'One looks', many = 'look') => {
    const n = p.errors.filter((e) => e.kind === kind).length
    return n ? ` ${n === 1 ? one : `${n} ${many}`} wrong, so dispute ${n === 1 ? 'it' : 'them'}.` : ''
  }
  const late = [...p.cards, ...p.loans].filter((a) => a.overdue > 0).map((a) => a.name)
  const full = p.cards[fullest(ctx)]
  const share = (u: number) => `${Math.round(u * 100)}%`
  const recent = x.inquiries.filter((m) => m < 12).length
  const best: [Partial<Facts>, string][] = [
    [{ overdue: false, lateCount: 0, onTime: Math.max(24, x.onTime) },
      x.overdue ? `${late.join(' and ')} ${late.length > 1 ? 'are' : 'is'} overdue. Clear this first, and the rest comes back with time.${wrong('late', 'One late mark looks', 'late marks look')}`
        : x.lateCount > 0 ? `${plural(x.lateCount, 'late payment')} on your report. They matter less as they get older.${wrong('late', 'One late mark looks', 'late marks look')}`
        : x.onTime < 24 ? `No late payments, but only ${plural(x.onTime, 'payment')} on record. Every month on time adds more.` : 'No late payments. Keep it that way.'],
    [x.cardUse.length ? { cardUse: x.cardUse.map(() => 0), totalUse: 0 } : {},
      !full ? 'No card on your report, so there is nothing to bring down.'
        : `You use ${share(x.totalUse)} of your limits${p.cards.length > 1 ? `. ${full.name} is the fullest, at ${share(full.balance / full.limit)}` : ''}. ${x.totalUse > 0.3 ? 'This is the fastest one to change.' : 'That is a healthy level.'}`],
    [{ oldestMonths: Math.max(120, x.oldestMonths) }, `Your oldest account is ${span(x.oldestMonths)} old. Only time helps, so keep it open.`],
    [{ inquiries: [] }, recent ? `${plural(recent, 'application')} in the last 12 months. Each fades within about a year.${wrong('inquiry')}` : 'No applications in the last 12 months.'],
    [{ marks: 0 }, x.marks > 0 ? `${[p.settled.length ? plural(p.settled.length, 'settled account') : '', wrong('account') ? plural(p.errors.filter((e) => e.kind === 'account').length, 'account that looks wrong', 'accounts that look wrong') : ''].filter(Boolean).join(' and ')}.` : 'None on your report.'],
  ]
  return best.map(([change, why], k) => ({ name: FACTORS[k], why, cost: Math.max(0, forecast(ctx.formulas, { ...x, ...change }, ctx.anchor).mean - p.score) }))
    .sort((a, b) => b.cost - a.cost)
}

/** Moving a loan to a cheaper lender, with the cost of moving counted. */
export function switchLoan(owed: number, months: number, now: number, offer: number, fees: number) {
  const before = emi(owed, months, now), after = emi(owed, months, offer)
  const monthly = before - after
  return { before, after, monthly, net: monthly * months - fees, payback: monthly > 0 ? Math.ceil(fees / monthly - 1e-9) : Infinity }
}

/** Monthly instalment of a loan at a yearly rate in percent. */
export function emi(amount: number, months: number, rate: number): number {
  const r = rate / 1200
  return r > 0 ? (amount * r) / (1 - (1 + r) ** -months) : amount / months
}
