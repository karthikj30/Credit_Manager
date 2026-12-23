import type { Rung } from './banks.ts'
import type { Forecast, Formulas } from './formulas.ts'
import { emi } from './whatif.ts'

/** The score forecast at one point in time. `wait` is in months from today. */
export interface Point { wait: number; forecast: Forecast }
export interface Costs { amount: number; months: number; /** What each month of waiting costs you, such as rent. */ waiting: number; /** One-off cost of moving a loan or changing its rate later. */ moving: number }
export interface Choice {
  kind: 'now' | 'wait' | 'move'
  /** Months from today when you apply, or when you move the loan. */
  at: number
  /** Expected first EMI, and the EMI after moving. */
  emi: number
  then: number
  /** Everything you expect to pay: EMIs, waiting and moving. */
  total: number
  /** How much less than applying today. */
  gain: number
  /** Share of the formulas in which this beats applying today. */
  sure: number
}

/** Cheapest published rate at a score, by binary search over the ladder. Null below its first rung. */
export function rungAt(rungs: Rung[], score: number): number | null {
  let lo = 0, hi = rungs.length
  while (lo < hi) { const mid = (lo + hi) >> 1; if (rungs[mid].from <= score) lo = mid + 1; else hi = mid }
  return lo ? rungs[lo - 1].rate : null
}

/** What is still owed after `paid` equal instalments. */
export function owedAfter(amount: number, months: number, rate: number, paid: number): number {
  const r = rate / 1200
  if (r === 0) return amount * (1 - paid / months)
  return amount * ((1 + r) ** months - (1 + r) ** paid) / ((1 + r) ** months - 1)
}

/**
 * Compares applying today, waiting until each later date, and applying today then moving to a better rate.
 * It works the cost out separately for every formula, so the answer carries the doubt in the score forecast.
 * Rates are assumed to stay as published. Returns the best first, or [] if no bank here lends at today's score.
 */
export function applyWhen(score: number, later: Point[], f: Formulas, rungs: Rung[], c: Costs): Choice[] {
  const today = rungAt(rungs, score)
  if (today === null || !(c.amount > 0) || !(c.months > 0)) return []
  const first = emi(c.amount, c.months, today)
  const base = first * c.months
  const out: Choice[] = [{ kind: 'now', at: 0, emi: first, then: first, total: base, gain: 0, sure: 1 }]
  const weigh = (kind: Choice['kind'], p: Point, one: (rate: number) => { emi: number; then: number; total: number } | null) => {
    let e = 0, t = 0, total = 0, sure = 0
    for (let i = 0; i < f.size; i++) {
      // If a formula has the score fall below every table, count it at the dearest published rate.
      const x = one(rungAt(rungs, p.forecast.each[i]) ?? rungs[0].rate)!
      e += f.belief[i] * x.emi; t += f.belief[i] * x.then; total += f.belief[i] * x.total
      if (x.total < base - 1) sure += f.belief[i]
    }
    out.push({ kind, at: p.wait, emi: e, then: t, total, gain: base - total, sure })
  }
  for (const p of later) {
    weigh('wait', p, (rate) => { const e = emi(c.amount, c.months, rate); return { emi: e, then: e, total: e * c.months + p.wait * c.waiting } })
    const paid = Math.round(p.wait), left = c.months - paid
    if (left < 1) continue
    const owed = owedAfter(c.amount, c.months, today, paid)
    weigh('move', p, (rate) => {
      const e = emi(owed, left, rate)
      // Nobody has to move, so a formula where it would not pay simply keeps the first loan.
      const total = first * paid + e * left + c.moving
      return total < base ? { emi: first, then: e, total } : { emi: first, then: first, total: base }
    })
  }
  return out.sort((a, b) => a.total - b.total)
}
