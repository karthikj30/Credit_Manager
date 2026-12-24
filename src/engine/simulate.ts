import { FACTORS, forecast, type Facts, type Forecast } from './formulas.ts'
import type { Context } from './planner.ts'
import { factsNow, waysToPay } from './whatif.ts'

/** One imagined future. Every part can be combined with the others. */
export interface Idea {
  /** Rupees put towards cards and late bills, split for the most points. */
  pay: number
  /** Months that pass with every bill paid on time. */
  months: number
  /** Rupees added to the limit of the fullest card. */
  lift: number
  /** New loans or cards applied for today. */
  apply: number
  /** One payment missed at the end. */
  miss: boolean
}
export const NOTHING: Idea = { pay: 0, months: 0, lift: 0, apply: 0, miss: false }
export interface Shift { name: string; /** Points this factor costs before and after. */ now: number; then: number }
export interface Simulation { forecast: Forecast; factors: Shift[]; cards: { name: string; from: number; to: number }[]; /** Money that was not needed. */ left: number; /** Card interest avoided each month. */ interest: number }

/** Points each factor costs with these facts: how far the score would move if that one thing were perfect. */
export function costs(ctx: Context, x: Facts): number[] {
  const perfect: Partial<Facts>[] = [
    { overdue: false, lateCount: 0, onTime: Math.max(24, x.onTime) },
    x.cardUse.length ? { cardUse: x.cardUse.map(() => 0), totalUse: 0 } : {},
    { oldestMonths: Math.max(120, x.oldestMonths) }, { inquiries: [] }, { marks: 0 },
  ]
  const base = forecast(ctx.formulas, x, ctx.anchor).mean
  return perfect.map((p) => Math.max(0, forecast(ctx.formulas, { ...x, ...p }, ctx.anchor).mean - base))
}

/** Runs one idea through all the formulas. Balances are held still while months pass. */
export function simulate(ctx: Context, idea: Idea): Simulation {
  const { cards, loans } = ctx.profile
  const start = factsNow(ctx)
  let x: Facts = { ...start, inquiries: [...start.inquiries] }
  const best = waysToPay(ctx, Math.max(0, idea.pay || 0))[0]
  const limits = cards.map((c) => c.limit)
  const owed = cards.map((c, i) => best.cards[i].to * c.limit)
  if (x.overdue && [...cards, ...loans].every((a) => a.overdue <= (best.pay.find((p) => p.id === a.id)?.late ?? 0)))
    x = { ...x, overdue: false, lateCount: Math.max(1, x.lateCount), monthsSinceLate: 0 }
  if (cards.length) {
    const full = cards.reduce((b, c, i) => (c.balance / Math.max(1, c.limit) > cards[b].balance / Math.max(1, cards[b].limit) ? i : b), 0)
    limits[full] += Math.max(0, idea.lift || 0)
    x = { ...x, cardUse: owed.map((o, i) => (limits[i] > 0 ? o / limits[i] : 1)), totalUse: owed.reduce((a, b) => a + b, 0) / Math.max(1, limits.reduce((a, b) => a + b, 0)) }
  }
  x = { ...x, inquiries: [...x.inquiries, ...Array<number>(Math.max(0, Math.round(idea.apply || 0))).fill(0)] }
  const m = Math.max(0, Math.round(idea.months || 0))
  // A bill that is still unpaid keeps the late mark fresh, however long you wait.
  x = { ...x, oldestMonths: x.oldestMonths + m, inquiries: x.inquiries.map((a) => a + m), onTime: x.onTime + m * (x.overdue ? 0 : cards.length + loans.length), monthsSinceLate: x.overdue ? x.monthsSinceLate : x.monthsSinceLate + m }
  if (idea.miss) x = { ...x, overdue: true, lateCount: x.lateCount + 1, monthsSinceLate: 0 }
  const before = costs(ctx, start), after = costs(ctx, x)
  return {
    forecast: forecast(ctx.formulas, x, ctx.anchor),
    factors: FACTORS.map((name, k) => ({ name, now: before[k], then: after[k] })),
    cards: cards.map((c, i) => ({ name: c.name, from: c.limit > 0 ? c.balance / c.limit : 1, to: limits[i] > 0 ? owed[i] / limits[i] : 1 })),
    left: best.left, interest: best.interest,
  }
}
