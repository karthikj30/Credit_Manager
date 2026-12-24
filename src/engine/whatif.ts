import { averageUseCurve, FACTORS, forecast, type Facts, type Forecast } from './formulas.ts'
import { factsOf, monthView, startState, type Context } from './planner.ts'
import { bestSplits, pourLeftover } from './split.ts'

export type ChangeId = 'clear' | 'cards30' | 'cards10' | 'raise' | 'miss' | 'apply' | 'settle' | 'close'
export interface Change { id: ChangeId; name: string; good: boolean; /** Money it takes today. */ cost: number }

/** How much a lender might lift a limit by. An example, not an offer. */
const RAISE = 1.25
/** The card a person is most likely to close: the least used one. */
const emptiest = (ctx: Context) => ctx.profile.cards.reduce((best, c, i, all) => (c.balance / c.limit < all[best].balance / all[best].limit ? i : best), 0)
const fullest = (ctx: Context) => ctx.profile.cards.reduce((best, c, i, all) => (c.balance / c.limit > all[best].balance / all[best].limit ? i : best), 0)

/** The changes that make sense for this person. */
export function changesFor(ctx: Context): Change[] {
  const { cards, loans } = ctx.profile
  const overdue = [...cards, ...loans].reduce((sum, a) => sum + a.overdue, 0)
  const down = (share: number) => cards.reduce((sum, c) => sum + Math.max(0, c.balance - c.limit * share), 0)
  const top = cards[fullest(ctx)]
  const idle = cards[emptiest(ctx)]
  const all: (Change | false)[] = [
    overdue > 0 && { id: 'clear', name: 'Clear everything overdue', good: true, cost: overdue },
    down(0.3) > 0 && { id: 'cards30', name: 'Bring every card down to 30% of its limit', good: true, cost: down(0.3) },
    down(0.1) > 0 && { id: 'cards10', name: 'Bring every card down to 10% of its limit', good: true, cost: down(0.1) },
    // Lenders rarely lift a limit while something is overdue.
    overdue <= 0 && !!top && top.balance > top.limit * 0.3 && { id: 'raise', name: `Get a 25% higher limit on your ${top.name}, and spend the same`, good: true, cost: 0 },
    { id: 'apply', name: 'Apply for one more loan or card', good: false, cost: 0 },
    overdue <= 0 && { id: 'miss', name: 'Miss one payment', good: false, cost: 0 },
    cards.length > 1 && { id: 'close', name: `Pay off your ${idle.name} and close it`, good: false, cost: idle.balance },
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
    // Its limit goes too, so the same spending on the other cards fills more of what is left.
    case 'close': {
      const at = emptiest(ctx), was = total()
      const left = Math.max(0, x.totalUse * was - x.cardUse[at] * limits[at])
      limits[at] = 0
      return { ...x, cardUse: x.cardUse.filter((_, i) => i !== at), totalUse: left / Math.max(1, total()) }
    }
    case 'miss': return { ...x, overdue: true, lateCount: x.lateCount + 1, monthsSinceLate: 0 }
    case 'apply': return { ...x, inquiries: [...x.inquiries, 0] }
    case 'settle': return { ...x, marks: x.marks + 1 }
  }
}

export const factsNow = (ctx: Context) => factsOf(ctx, startState(ctx.profile, ctx.tasks))

/** Where the score would be if all of these had happened and the bureau had just shown them. */
export function whatIf(ctx: Context, ids: ChangeId[]): Forecast {
  const limits = ctx.profile.cards.map((c) => c.limit)
  // The limit goes up first, so paying down is measured against the new one. A card is closed last, once its place in the list no longer matters.
  const rank = (id: ChangeId) => (id === 'raise' ? 0 : id === 'close' ? 2 : 1)
  const order = [...ids].sort((a, b) => rank(a) - rank(b))
  const facts = order.reduce((x, id) => applyTo(x, id, limits, ctx), factsNow(ctx))
  return forecast(ctx.formulas, facts, ctx.anchor)
}

export interface Payment { id: string; name: string; amount: number; /** Part of it that clears a late bill. */ late: number; /** Share of the limit in use before and after. Cards only. */ from?: number; to?: number }
export interface Extra { pay: Payment[]; left: number; forecast: Forecast; /** Interest avoided each month. */ interest: number }
export type WayId = 'score' | 'rate' | 'small'
export interface Way extends Extra { id: WayId; /** Every card's share of its limit, before and after. */ cards: { name: string; from: number; to: number }[] }

/**
 * Where should a bonus or gift go? Overdue bills first, smallest first so that as many as possible are cleared.
 * The rest goes over the cards in three ways: for the most points, dearest card first, or smallest balance first.
 * For the most points, the knapsack lists every split nobody beats, and the formulas pick one.
 */
export function waysToPay(ctx: Context, amount: number): Way[] {
  const { cards, loans } = ctx.profile
  let left = Math.max(0, Math.floor(amount))
  const late = new Map<string, number>()
  for (const a of [...cards, ...loans].filter((x) => x.overdue > 0).sort((a, b) => a.overdue - b.overdue)) {
    const pay = Math.min(left, a.overdue)
    if (pay > 0) late.set(a.id, pay)
    left -= pay
  }
  const cleared = [...cards, ...loans].every((a) => a.overdue <= (late.get(a.id) ?? 0))
  const owed = cards.map((c) => Math.max(0, c.balance - (late.get(c.id) ?? 0)))
  const limits = cards.map((c) => c.limit)
  const base = factsNow(ctx)
  const start = cleared && base.overdue ? applyTo(base, 'clear', limits, ctx) : base
  const none = cards.map(() => 0)
  const weigh = (extra: number[]) => {
    const now = owed.map((b, i) => b - extra[i])
    return {
      extra, interest: extra.reduce((sum, x, i) => sum + x * cards[i].rate, 0),
      forecast: forecast(ctx.formulas, { ...start, cardUse: now.map((b, i) => (limits[i] > 0 ? b / limits[i] : 1)), totalUse: now.reduce((a, b) => a + b, 0) / Math.max(1, limits.reduce((a, b) => a + b, 0)) }, ctx.anchor),
    }
  }
  const inOrder = (before: (a: number, b: number) => number) => {
    const extra = [...none]
    let money = left
    for (const i of cards.map((_, i) => i).sort(before)) { extra[i] = Math.min(owed[i], money); money -= extra[i] }
    return weigh(extra)
  }
  const rate = inOrder((a, b) => cards[b].rate - cards[a].rate || owed[a] - owed[b])
  const small = inOrder((a, b) => owed[a] - owed[b])
  // Paid today, so next month's spending and interest do not come into it.
  const today = cards.map((c) => ({ ...c, spend: 0, rate: 0 }))
  let best = weigh(none)
  const better = (x: typeof best) => {
    // Whole points are all we show, so between equals the one that saves more interest wins.
    const gain = Math.round(x.forecast.mean - ctx.profile.score) - Math.round(best.forecast.mean - ctx.profile.score)
    if (gain > 0 || (gain === 0 && x.interest > best.interest)) best = x
  }
  for (const split of bestSplits(today, owed, none, left, averageUseCurve(ctx.formulas))) better(weigh(pourLeftover(cards, owed, none, split.extra, left - split.cost)))
  better(rate); better(small)
  const share = (balance: number, i: number) => (limits[i] > 0 ? balance / limits[i] : 1)
  const finish = (id: WayId, x: typeof best): Way => ({
    id, forecast: x.forecast,
    pay: [
      ...cards.map((c, i): Payment => ({ id: c.id, name: c.name, late: late.get(c.id) ?? 0, amount: (late.get(c.id) ?? 0) + x.extra[i], from: share(c.balance, i), to: share(owed[i] - x.extra[i], i) })),
      ...loans.map((l): Payment => ({ id: l.id, name: l.name, late: late.get(l.id) ?? 0, amount: late.get(l.id) ?? 0 })),
    ].filter((y) => y.amount > 0),
    left: left - x.extra.reduce((a, b) => a + b, 0),
    interest: cards.reduce((sum, c, i) => sum + c.rate * ((late.get(c.id) ?? 0) + x.extra[i]), 0),
    cards: cards.map((c, i) => ({ name: c.name, from: share(c.balance, i), to: share(owed[i] - x.extra[i], i) })),
  })
  return [finish('score', best), finish('rate', rate), finish('small', small)]
}
/** The way that adds the most points. */
export const extraMoney = (ctx: Context, amount: number): Extra => waysToPay(ctx, amount)[0]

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

/** Interest paid by the end of each year of a loan, plus anything paid up front. The first entry is today. */
export function interestByYear(owed: number, months: number, rate: number, upFront = 0): number[] {
  const each = emi(owed, months, rate), r = rate / 1200
  const out = [upFront]
  let left = owed, paid = upFront
  for (let m = 1; m <= months; m++) {
    const interest = left * r
    paid += interest
    left -= each - interest
    if (m % 12 === 0 || m === months) out.push(paid)
  }
  return out
}

/** Four numbers that sum up a money situation. Shares are of 1. */
export function vitals(ctx: Context) {
  const { cards, loans, salary } = ctx.profile
  const { minimums } = monthView(ctx, startState(ctx.profile, ctx.tasks))
  const balance = cards.reduce((a, c) => a + c.balance, 0), limit = cards.reduce((a, c) => a + c.limit, 0)
  const fixed = loans.reduce((a, l) => a + (l.monthsLeft > 0 ? l.emi : 0), 0) + minimums.reduce((a, b) => a + b, 0)
  return { balance, limit, use: limit > 0 ? balance / limit : null, interest: cards.reduce((a, c) => a + c.balance * c.rate, 0), fixed, load: salary > 0 ? fixed / salary : null }
}
